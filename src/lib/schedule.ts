import { ALERT_PRAYERS, PRAYERS, RAWATIB, TONES } from '../constants';
import type { AlertPrayerKey, Boost, Settings, ToneId, Wird } from '../types';
import { formatClock } from './format';
import { addDays, computeDayTimes, startOfDay } from './prayerTimes';
import { followUpCount, localDayKey, wakeAppliesTo, wakeDoneKey } from './wake';

export type AlertCategory = 'prayer' | 'rawatib' | 'wird' | 'test' | 'wake';

export type PlannedAlert = {
  key: string;
  category: AlertCategory;
  title: string;
  body: string;
  date: Date;
  tone: ToneId;
  boost: Boost;
  channelId: string;
  /** تنبيهات الصحيان بتحمل الصلاة واليوم عشان نلغيها لما التحدي يتحل. */
  wake?: { prayer: AlertPrayerKey; dayKey: string };
};

export type ChannelSpec = { id: string; name: string; soundFile: string };

const CATEGORY_NAMES: Record<AlertCategory, string> = {
  prayer: 'تنبيه الصلوات',
  rawatib: 'تنبيه السنن الرواتب',
  wird: 'تنبيه الأوراد',
  test: 'تنبيه تجريبي',
  wake: 'تنبيه الصحيان',
};

export function soundFileName(tone: ToneId, boost: Boost): string {
  // «default» = صوت التنبيهات الافتراضي في الموبايل، والمستخدم بيغيّره من إعدادات القناة.
  if (tone === 'custom') return 'default';
  return `${tone}_${boost}.${tone === 'adhan' ? 'mp3' : 'wav'}`;
}

export function channelIdFor(category: AlertCategory, tone: ToneId, boost: Boost): string {
  return tone === 'custom' ? `${category}_custom` : `${category}_${tone}_${boost}`;
}

export function channelSpecFor(category: AlertCategory, tone: ToneId, boost: Boost): ChannelSpec {
  const toneName = TONES.find((t) => t.id === tone)?.name ?? tone;
  return {
    id: channelIdFor(category, tone, boost),
    name: tone === 'custom' ? `${CATEGORY_NAMES[category]} — نغمة من الموبايل` : `${CATEGORY_NAMES[category]} — ${toneName} ${boost}%`,
    soundFile: soundFileName(tone, boost),
  };
}

function prayerName(key: AlertPrayerKey): string {
  return PRAYERS.find((p) => p.key === key)?.name ?? key;
}

export function prayerAlertTitle(key: AlertPrayerKey): string {
  return `صلاة ${prayerName(key)}`;
}

/**
 * يبني خطة كل التنبيهات من الآن وحتى عدد الأيام المطلوب.
 * دالة نقية بلا أي اعتماد على React أو على مكتبات الجهاز، حتى تُختبر بسهولة.
 */
export function buildPlan(args: {
  settings: Settings;
  place: { lat: number; lon: number };
  awrad: Wird[];
  from: Date;
  days: number;
  wakeDone?: string[];
}): PlannedAlert[] {
  const { settings, place, awrad, from, days, wakeDone = [] } = args;
  const plan: PlannedAlert[] = [];
  const now = from.getTime();
  const firstDay = startOfDay(from);

  for (let dayIndex = 0; dayIndex < days; dayIndex += 1) {
    const day = addDays(firstDay, dayIndex);
    const times = computeDayTimes(
      { lat: place.lat, lon: place.lon, method: settings.method, asrMadhab: settings.asrMadhab },
      day,
    );

    for (const prayer of ALERT_PRAYERS) {
      if (!settings.prayerAlerts[prayer]) continue;
      const at = new Date(times[prayer].getTime() - settings.leadMinutes * 60000);
      const clock = formatClock(times[prayer]);
      const dayKey = localDayKey(day);
      const hasWake = wakeAppliesTo(settings, prayer);
      const wakeMeta = hasWake ? { prayer, dayKey } : undefined;
      if (at.getTime() > now) {
        plan.push({
          key: `prayer:${prayer}:${day.toISOString().slice(0, 10)}`,
          category: 'prayer',
          title: prayerAlertTitle(prayer),
          body:
            settings.leadMinutes > 0
              ? `باقي ${settings.leadMinutes} دقيقة على أذان ${prayerName(prayer)} — ${clock}`
              : `حان وقت صلاة ${prayerName(prayer)} — ${clock}`,
          date: at,
          tone: settings.prayerTone,
          boost: settings.boost,
          channelId: channelIdFor('prayer', settings.prayerTone, settings.boost),
          wake: wakeMeta,
        });
      }

      // تنبيهات الصحيان: بتتكرر بعد التنبيه الأصلي لحد ما التحدي يتحل.
      if (hasWake && !wakeDone.includes(wakeDoneKey(prayer, dayKey))) {
        const count = followUpCount(settings);
        for (let step = 1; step <= count; step += 1) {
          const repeatAt = new Date(at.getTime() + step * settings.wake.repeatMinutes * 60000);
          if (repeatAt.getTime() <= now) continue;
          plan.push({
            key: `wake:${prayer}:${dayKey}:${step}`,
            category: 'wake',
            title: `اصحى لصلاة ${prayerName(prayer)}`,
            body: 'افتح التطبيق وحل التحدي عشان التنبيه يقف.',
            date: repeatAt,
            tone: settings.prayerTone,
            boost: settings.boost,
            channelId: channelIdFor('prayer', settings.prayerTone, settings.boost),
            wake: { prayer, dayKey },
          });
        }
      }
    }

    for (const rawatib of RAWATIB) {
      if (!settings.rawatibAlerts[rawatib.id]) continue;
      const at = new Date(times[rawatib.prayer].getTime() + rawatib.offsetMinutes * 60000);
      if (at.getTime() <= now) continue;
      const relation = rawatib.offsetMinutes < 0 ? 'قبل' : 'بعد';
      const gap = Math.abs(rawatib.offsetMinutes);
      plan.push({
        key: `rawatib:${rawatib.id}:${day.toISOString().slice(0, 10)}`,
        category: 'rawatib',
        title: rawatib.title,
        body: `${rawatib.detail} — ${relation} ${prayerName(rawatib.prayer)} بـ ${gap} دقيقة`,
        date: at,
        tone: settings.rawatibTone,
        boost: settings.boost,
        channelId: channelIdFor('rawatib', settings.rawatibTone, settings.boost),
      });
    }

    for (const wird of awrad) {
      if (!wird.enabled) continue;
      const [hoursRaw, minutesRaw] = wird.time.split(':');
      const hours = Number(hoursRaw);
      const minutes = Number(minutesRaw);
      if (Number.isNaN(hours) || Number.isNaN(minutes)) continue;
      if (wird.days.length > 0 && !wird.days.includes(day.getDay())) continue;
      const at = new Date(day.getTime());
      at.setHours(hours, minutes, 0, 0);
      if (at.getTime() <= now) continue;
      plan.push({
        key: `wird:${wird.id}:${day.toISOString().slice(0, 10)}`,
        category: 'wird',
        title: wird.title,
        body: wird.note ? wird.note : 'موعد الورد',
        date: at,
        tone: wird.tone,
        boost: settings.boost,
        channelId: channelIdFor('wird', wird.tone, settings.boost),
      });
    }
  }

  return plan.sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function channelsForPlan(plan: PlannedAlert[]): ChannelSpec[] {
  const map = new Map<string, ChannelSpec>();
  for (const alert of plan) {
    if (!map.has(alert.channelId)) {
      const category = alert.category === 'wake' ? 'prayer' : alert.category;
      map.set(alert.channelId, channelSpecFor(category, alert.tone, alert.boost));
    }
  }
  return Array.from(map.values());
}

/**
 * قنوات التنبيه الجاهزة اللي ممكن نمسحها لما تبطّل مستخدمة.
 * قنوات «نغمة الموبايل» والقناة التجريبية عمرنا ما بنمسحها،
 * عشان اختيار المستخدم للنغمة ميضيعش.
 */
export function isOwnChannelId(id: string): boolean {
  return /^(prayer|rawatib|wird|wake)_(adhan|bell|chime|beep|naghma)_(100|200|300)$/.test(id);
}
