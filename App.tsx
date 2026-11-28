import {
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
  Cairo_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/cairo';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_NAME, CITIES, PRAYERS } from './src/constants';
import { formatDateAr, formatHijriAr } from './src/lib/format';
import {
  cancelWakeFollowUps,
  countScheduled,
  getPermissionState,
  openAppSettings,
  openExactAlarmSettings,
  requestPermission,
  scheduleTestNotification,
  setupNotificationHandler,
  syncSchedule,
  type PermissionState,
} from './src/lib/notifications';
import { buildPlan, channelsForPlan } from './src/lib/schedule';
import { playTone } from './src/lib/sound';
import { loadState, saveState } from './src/lib/storage';
import { findPendingWake } from './src/lib/wake';
import { AwradScreen } from './src/screens/AwradScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { WakeCheckScreen } from './src/screens/WakeCheckScreen';
import { Khatam } from './src/components/ornaments';
import { colors, fonts, gold, spacing } from './src/theme';
import type { AlertPrayerKey, AppState as AppStateData, RawatibId, Settings, ToneId } from './src/types';

type Tab = 'today' | 'awrad' | 'settings';

const TABS: { id: Tab; label: string }[] = [
  { id: 'today', label: 'اليوم' },
  { id: 'awrad', label: 'الأوراد' },
  { id: 'settings', label: 'الإعدادات' },
];

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Cairo_800ExtraBold,
  });
  const [data, setData] = useState<AppStateData | null>(null);
  const [tab, setTab] = useState<Tab>('today');
  const [now, setNow] = useState(new Date());
  const [permission, setPermission] = useState<PermissionState>('undetermined');
  const [scheduledCount, setScheduledCount] = useState(0);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [testMessage, setTestMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [wakeTest, setWakeTest] = useState(false);

  useEffect(() => {
    setupNotificationHandler();
    void (async () => {
      const loaded = await loadState();
      setData(loaded);
      const state = await getPermissionState();
      setPermission(state);
      if (state === 'undetermined') {
        const asked = await requestPermission();
        setPermission(asked);
      }
      setScheduledCount(await countScheduled());
    })();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20000);
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        setNow(new Date());
        setRefreshTick((value) => value + 1);
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!data) return;
    void saveState(data);
  }, [data]);

  const place = useMemo(() => {
    if (!data) return { lat: 30.0131, lon: 31.2089, name: 'الجيزة' };
    if (data.settings.customPlace) {
      return { ...data.settings.customPlace, name: 'موقع مخصص' };
    }
    const city = CITIES.find((item) => item.id === data.settings.cityId) ?? CITIES[0];
    return { lat: city.lat, lon: city.lon, name: city.name };
  }, [data]);

  useEffect(() => {
    if (!data) return;
    const handle = setTimeout(async () => {
      const plan = buildPlan({
        settings: data.settings,
        place,
        awrad: data.awrad,
        from: new Date(),
        days: data.settings.scheduleDays,
        wakeDone: data.wakeDone,
      });
      const result = await syncSchedule(plan, channelsForPlan(plan));
      setScheduledCount(result.scheduled);
      setSyncMessage(
        result.error
          ? `تعذّر جدولة التنبيهات: ${result.error}`
          : `آخر جدولة: ${result.scheduled} تنبيه على ${result.channels} قناة صوت.`,
      );
    }, 1200);
    return () => clearTimeout(handle);
  }, [data, place, refreshTick]);

  // تحدي صحيان مستني دلوقتي؟ بيتحسب من الوقت والإعدادات، فيظهر حتى لو فتحت التطبيق بإيدك.
  const pendingWake = useMemo(
    () =>
      data
        ? findPendingWake({ settings: data.settings, place, wakeDone: data.wakeDone, now })
        : null,
    [data, place, now],
  );

  function finishWake(doneKey: string, prayer: string, dayKey: string) {
    setData((current) =>
      current && !current.wakeDone.includes(doneKey)
        ? { ...current, wakeDone: [...current.wakeDone, doneKey].slice(-30) }
        : current,
    );
    void cancelWakeFollowUps(prayer, dayKey);
  }

  function updateSettings(patch: Partial<Settings>) {
    setData((current) => (current ? { ...current, settings: { ...current.settings, ...patch } } : current));
  }

  if (!data || (!fontsLoaded && !fontError)) {
    return (
      <View style={styles.loading}>
        <Khatam size={44} color={gold} filled />
        <ActivityIndicator color={colors.primary} size="small" style={styles.spinner} />
      </View>
    );
  }

  const { settings } = data;
  const hijri = formatHijriAr(now);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View style={styles.brand}>
          <Khatam size={22} color={gold} filled />
          <Text style={styles.appName}>{APP_NAME}</Text>
        </View>
        <View style={styles.dates}>
          {hijri ? <Text style={styles.hijriDate}>{hijri}</Text> : null}
          <Text style={styles.headerDate}>{formatDateAr(now)}</Text>
        </View>
      </View>

      <View style={styles.body}>
        {tab === 'today' ? (
          <TodayScreen
            settings={settings}
            place={place}
            now={now}
            permission={permission}
            scheduledCount={scheduledCount}
            testMessage={testMessage}
            onTogglePrayer={(key: AlertPrayerKey) =>
              updateSettings({ prayerAlerts: { ...settings.prayerAlerts, [key]: !settings.prayerAlerts[key] } })
            }
            onToggleRawatib={(id: RawatibId) =>
              updateSettings({ rawatibAlerts: { ...settings.rawatibAlerts, [id]: !settings.rawatibAlerts[id] } })
            }
            onTest={async () => {
              const result = await scheduleTestNotification(settings.prayerTone, settings.boost);
              setTestMessage(
                result.ok
                  ? 'اتجدول تنبيه تجريبي بعد ١٠ ثوان. اقفل الشاشة واستنى الصوت.'
                  : `مش قادر أجدول التنبيه: ${result.error ?? 'سبب غير معروف'}`,
              );
              setScheduledCount(await countScheduled());
            }}
            onPreview={(tone?: ToneId) => void playTone(tone ?? settings.prayerTone, settings.boost)}
            onRequestPermission={async () => {
              const asked = await requestPermission();
              setPermission(asked);
              setRefreshTick((value) => value + 1);
            }}
            onOpenAwrad={() => setTab('awrad')}
          />
        ) : null}

        {tab === 'awrad' ? (
          <AwradScreen
            awrad={data.awrad}
            boost={settings.boost}
            onChange={(next) => setData((current) => (current ? { ...current, awrad: next } : current))}
          />
        ) : null}

        {tab === 'settings' ? (
          <SettingsScreen
            settings={settings}
            permission={permission}
            scheduledCount={scheduledCount}
            syncMessage={syncMessage}
            onUpdate={updateSettings}
            onRequestPermission={async () => {
              const asked = await requestPermission();
              setPermission(asked);
              setRefreshTick((value) => value + 1);
            }}
            onOpenExactAlarms={() => void openExactAlarmSettings()}
            onOpenAppSettings={() => void openAppSettings()}
            onReschedule={() => {
              setSyncMessage('جاري إعادة الجدولة…');
              setRefreshTick((value) => value + 1);
            }}
            onPreview={(tone) => void playTone(tone, settings.boost)}
            onTestWake={() => setWakeTest(true)}
          />
        ) : null}
      </View>

      {pendingWake ? (
        <WakeCheckScreen
          key={pendingWake.doneKey}
          prayerName={PRAYERS.find((item) => item.key === pendingWake.prayer)?.name ?? ''}
          challenges={settings.wake.challenges}
          onDone={() => finishWake(pendingWake.doneKey, pendingWake.prayer, pendingWake.dayKey)}
          onSkip={() => finishWake(pendingWake.doneKey, pendingWake.prayer, pendingWake.dayKey)}
        />
      ) : null}

      {wakeTest && !pendingWake ? (
        <WakeCheckScreen
          practice
          prayerName="الفجر"
          challenges={settings.wake.challenges}
          onDone={() => setWakeTest(false)}
          onSkip={() => setWakeTest(false)}
        />
      ) : null}

      <View style={styles.tabBar}>
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setTab(item.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={styles.tab}
            >
              <Khatam size={12} color={active ? gold : 'transparent'} filled={active} />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingTop: Platform.OS === 'android' ? Constants.statusBarHeight : 0,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  spinner: {
    marginTop: spacing.lg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.sm,
  },
  appName: {
    color: colors.primary,
    fontSize: 26,
    lineHeight: 40,
    fontFamily: fonts.heavy,
    writingDirection: 'rtl',
  },
  dates: {
    alignItems: 'flex-start',
  },
  hijriDate: {
    color: colors.primaryDark,
    fontSize: 14,
    lineHeight: 22,
    fontFamily: fonts.bold,
    writingDirection: 'rtl',
  },
  headerDate: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
  },
  body: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row-reverse',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingBottom: spacing.sm,
    paddingTop: spacing.xs,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 6,
  },
  tabLabel: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.muted,
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
  },
  tabLabelActive: {
    color: colors.primary,
    fontFamily: fonts.bold,
  },
});
