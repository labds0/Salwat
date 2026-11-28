import { ALERT_PRAYERS } from '../constants';
import type { AlertPrayerKey, Settings } from '../types';
import { addDays, computeDayTimes, startOfDay } from './prayerTimes';

/** مفتاح اليوم بالتوقيت المحلي، مثل «2026-11-29». */
export function localDayKey(day: Date): string {
  const month = String(day.getMonth() + 1).padStart(2, '0');
  const date = String(day.getDate()).padStart(2, '0');
  return `${day.getFullYear()}-${month}-${date}`;
}

export function wakeDoneKey(prayer: AlertPrayerKey, dayKey: string): string {
  return `${prayer}:${dayKey}`;
}

export function wakeAppliesTo(settings: Settings, prayer: AlertPrayerKey): boolean {
  if (!settings.wake.enabled) return false;
  if (!settings.prayerAlerts[prayer]) return false;
  return settings.wake.scope === 'all' || prayer === 'fajr';
}

/** عدد مرات تكرار التنبيه: بيغطّي نص ساعة تقريبًا. */
export function followUpCount(settings: Settings): number {
  return Math.floor(30 / settings.wake.repeatMinutes);
}

export type PendingWake = {
  prayer: AlertPrayerKey;
  dayKey: string;
  doneKey: string;
};

const WINDOW_MINUTES = 45;

/**
 * هل فيه تحدي صحيان مستني دلوقتي؟
 * بيبدأ من وقت تنبيه الصلاة، وبينتهي بعد ٤٥ دقيقة (وفي الفجر مش بعد الشروق).
 */
export function findPendingWake(args: {
  settings: Settings;
  place: { lat: number; lon: number };
  wakeDone: string[];
  now: Date;
}): PendingWake | null {
  const { settings, place, wakeDone, now } = args;
  if (!settings.wake.enabled) return null;
  const calc = { lat: place.lat, lon: place.lon, method: settings.method, asrMadhab: settings.asrMadhab };
  let best: { pending: PendingWake; start: number } | null = null;

  for (const offset of [0, -1]) {
    const day = addDays(startOfDay(now), offset);
    const times = computeDayTimes(calc, day);
    const dayKey = localDayKey(day);
    for (const prayer of ALERT_PRAYERS) {
      if (!wakeAppliesTo(settings, prayer)) continue;
      const start = times[prayer].getTime() - settings.leadMinutes * 60000;
      let end = start + WINDOW_MINUTES * 60000;
      if (prayer === 'fajr') end = Math.min(end, times.sunrise.getTime());
      const t = now.getTime();
      if (t < start || t >= end) continue;
      const doneKey = wakeDoneKey(prayer, dayKey);
      if (wakeDone.includes(doneKey)) continue;
      if (!best || start > best.start) best = { pending: { prayer, dayKey, doneKey }, start };
    }
  }
  return best ? best.pending : null;
}

/** تطبيع النص العربي قبل المقارنة: يشيل التشكيل والتطويل ويوحّد الألف والياء والتاء المربوطة. */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

/** يحوّل الأرقام العربية-الهندية للاتينية عشان Number() يفهمها. */
export function toLatinDigits(text: string): string {
  return text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}
