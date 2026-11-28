import { useMemo } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { METHODS, PRAYERS, RAWATIB, TONES } from '../constants';
import { formatClock, formatDateAr } from '../lib/format';
import type { PermissionState } from '../lib/notifications';
import { computeFlow } from '../lib/phase';
import { addDays, computeDayTimes } from '../lib/prayerTimes';
import type { AlertPrayerKey, DayTimes, RawatibId, Settings } from '../types';
import { colors, fonts, gold, radius, spacing } from '../theme';
import { Button, Card, Muted, Row, SectionTitle } from '../components/ui';
import { NextPrayerHero } from '../components/NextPrayerHero';
import { Khatam } from '../components/ornaments';

type Props = {
  settings: Settings;
  place: { lat: number; lon: number; name: string };
  now: Date;
  permission: PermissionState;
  scheduledCount: number;
  testMessage: string | null;
  onTogglePrayer: (key: AlertPrayerKey) => void;
  onToggleRawatib: (id: RawatibId) => void;
  onTest: () => void;
  onPreview: () => void;
  onRequestPermission: () => void;
  onOpenAwrad: () => void;
};

export function TodayScreen({
  settings,
  place,
  now,
  permission,
  scheduledCount,
  testMessage,
  onTogglePrayer,
  onToggleRawatib,
  onTest,
  onPreview,
  onRequestPermission,
  onOpenAwrad,
}: Props) {
  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;

  const { times, yesterdayIsha, tomorrowFajr } = useMemo(() => {
    const calc = { lat: place.lat, lon: place.lon, method: settings.method, asrMadhab: settings.asrMadhab };
    const today: DayTimes = computeDayTimes(calc, now);
    const yesterday = computeDayTimes(calc, addDays(now, -1));
    const tomorrow = computeDayTimes(calc, addDays(now, 1));
    return { times: today, yesterdayIsha: yesterday.isha, tomorrowFajr: tomorrow.fajr };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.lat, place.lon, settings.method, settings.asrMadhab, dayKey]);

  const flow = computeFlow(times, yesterdayIsha, tomorrowFajr, now);
  const methodName = METHODS.find((method) => method.id === settings.method)?.name ?? '';
  const kicker = flow.nextName === 'الشروق' ? 'الشروق بعد' : 'الصلاة القادمة';

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <NextPrayerHero
        phaseId={flow.phase}
        kicker={kicker}
        nextName={flow.nextName}
        nextAt={flow.nextAt}
        startAt={flow.startAt}
        placeName={place.name}
        methodName={methodName}
      />

      {permission !== 'granted' ? (
        <Card tone="accent">
          <SectionTitle title="التنبيهات موقوفة" hint="لازم تسمح للتطبيق بالإشعارات والمنبهات الدقيقة." />
          <Button label="اسمح بالإشعارات" onPress={onRequestPermission} />
        </Card>
      ) : null}

      <Card>
        <SectionTitle title="مواعيد اليوم" hint={formatDateAr(now)} />
        {PRAYERS.map((prayer, index) => {
          const isAlertable = prayer.key !== 'sunrise';
          const enabled = isAlertable ? settings.prayerAlerts[prayer.key as AlertPrayerKey] : false;
          const isNext = flow.nextKey === prayer.key;
          const isPast = !isNext && times[prayer.key].getTime() <= now.getTime();
          return (
            <View
              key={prayer.key}
              style={[styles.timeRow, isNext && styles.timeRowNext, index === PRAYERS.length - 1 && styles.timeRowLast]}
            >
              <Khatam
                size={22}
                filled={isNext}
                color={isNext ? gold : isPast ? colors.line : colors.primary}
                borderWidth={1.5}
              />
              <Text style={[styles.timeName, isNext && styles.timeNameNext, isPast && styles.past]}>{prayer.name}</Text>
              <Text style={[styles.timeValue, isNext && styles.timeValueNext, isPast && styles.past]}>
                {formatClock(times[prayer.key])}
              </Text>
              <View style={styles.timeSwitch}>
                {isAlertable ? (
                  <Switch
                    value={enabled}
                    onValueChange={() => onTogglePrayer(prayer.key as AlertPrayerKey)}
                    trackColor={{ false: colors.line, true: colors.primary }}
                    thumbColor={colors.white}
                  />
                ) : (
                  <Text style={styles.noAlert}>بدون تنبيه</Text>
                )}
              </View>
            </View>
          );
        })}
        <Muted style={styles.leadNote}>
          {settings.leadMinutes > 0
            ? `التنبيه بييجي قبل الأذان بـ ${settings.leadMinutes} دقيقة. تقدر تغيّرها من الإعدادات.`
            : 'التنبيه بييجي مع الأذان نفسه. تقدر تخليه قبلها من الإعدادات.'}
        </Muted>
      </Card>

      <Card>
        <SectionTitle title="السنن الرواتب" hint="تذكير بالسنن المرتبطة بكل صلاة" />
        {RAWATIB.map((rawatib) => (
          <View key={rawatib.id} style={styles.rawatibRow}>
            <View style={styles.rawatibText}>
              <Text style={styles.rawatibTitle}>{rawatib.title}</Text>
              <Text style={styles.rawatibDetail}>
                {rawatib.detail} — {rawatib.offsetMinutes < 0 ? 'قبل' : 'بعد'} الصلاة بـ{' '}
                {Math.abs(rawatib.offsetMinutes)} دقيقة
              </Text>
            </View>
            <Switch
              value={settings.rawatibAlerts[rawatib.id]}
              onValueChange={() => onToggleRawatib(rawatib.id)}
              trackColor={{ false: colors.line, true: gold }}
              thumbColor={colors.white}
            />
          </View>
        ))}
      </Card>

      <Card>
        <SectionTitle title="تنبيه تجريبي" hint="أول مرة: جرّب التنبيه واقفل الشاشة وتأكد إنه بيرن." />
        <Row style={styles.buttonRow}>
          <Button label="أرسل تنبيه بعد ١٠ ثوان" onPress={onTest} />
          <Button label="اسمع النغمة" variant="outline" onPress={onPreview} />
        </Row>
        {testMessage ? <Muted style={styles.testMessage}>{testMessage}</Muted> : null}
        <Muted style={styles.leadNote}>
          النغمة الحالية: {TONES.find((tone) => tone.id === settings.prayerTone)?.name ?? settings.prayerTone} على{' '}
          {settings.boost}%
        </Muted>
        <Muted style={styles.leadNote}>عدد التنبيهات المجدولة حاليًا: {scheduledCount}</Muted>
      </Card>

      <Card>
        <SectionTitle title="الأوراد" hint="أذكار وتنبيهات تضيفها بنفسك" />
        <Button label="افتح الأوراد" variant="ghost" onPress={onOpenAwrad} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
  },
  timeRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  timeRowLast: {
    borderBottomWidth: 0,
  },
  timeRowNext: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    borderBottomWidth: 0,
  },
  timeName: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontFamily: fonts.semibold,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  timeNameNext: {
    fontFamily: fonts.heavy,
  },
  timeValue: {
    color: colors.primary,
    fontSize: 17,
    fontFamily: fonts.bold,
  },
  timeValueNext: {
    color: colors.primaryDark,
  },
  past: {
    opacity: 0.45,
  },
  timeSwitch: {
    minWidth: 62,
    alignItems: 'flex-start',
  },
  noAlert: {
    color: colors.muted,
    fontSize: 11,
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
  },
  rawatibRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  rawatibText: {
    flex: 1,
    alignItems: 'flex-end',
  },
  rawatibTitle: {
    color: colors.text,
    fontSize: 15,
    fontFamily: fonts.semibold,
    writingDirection: 'rtl',
  },
  rawatibDetail: {
    color: colors.muted,
    fontSize: 12,
    fontFamily: fonts.regular,
    marginTop: 2,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  leadNote: {
    marginTop: spacing.sm,
    lineHeight: 21,
  },
  buttonRow: {
    justifyContent: 'flex-start',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  testMessage: {
    marginTop: spacing.sm,
    color: colors.primary,
  },
});
