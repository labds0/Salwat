import * as Application from 'expo-application';
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import type { Boost, ToneId } from '../types';
import { TONES } from '../constants';
import { channelIdFor, channelSpecFor, isOwnChannelId, type ChannelSpec, type PlannedAlert } from './schedule';

export type PermissionState = 'granted' | 'denied' | 'undetermined';

const VIBRATION = [0, 250, 200, 250];

export function setupNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function getPermissionState(): Promise<PermissionState> {
  try {
    const permissions = await Notifications.getPermissionsAsync();
    if (permissions.granted) return 'granted';
    if (permissions.canAskAgain) return 'undetermined';
    return 'denied';
  } catch {
    return 'denied';
  }
}

/** أندرويد ١٣+ ما بيعرضش طلب إذن الإشعارات إلا بعد وجود قناة واحدة على الأقل، فبنعملها قبل الطلب. */
async function ensureBaseChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('general', {
      name: 'إشعارات عامة',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  } catch {
    // لو فشلت، هنكمل ونحاول نطلب الإذن برضه.
  }
}

export async function requestPermission(): Promise<PermissionState> {
  try {
    await ensureBaseChannel();
    const permissions = await Notifications.requestPermissionsAsync();
    return permissions.granted ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

async function ensureChannels(specs: ChannelSpec[], prune = true): Promise<void> {
  if (Platform.OS !== 'android') return;
  const existing = (await Notifications.getNotificationChannelsAsync()) ?? [];
  const wanted = new Set(specs.map((spec) => spec.id));

  for (const spec of specs) {
    if (existing.some((channel) => channel.id === spec.id)) continue;
    await Notifications.setNotificationChannelAsync(spec.id, {
      name: spec.name,
      importance: Notifications.AndroidImportance.HIGH,
      sound: spec.soundFile,
      vibrationPattern: VIBRATION,
      enableVibrate: true,
      lightColor: '#0F5C46',
      audioAttributes: {
        usage: Notifications.AndroidAudioUsage.NOTIFICATION,
        contentType: Notifications.AndroidAudioContentType.SONIFICATION,
      },
    });
  }

  if (!prune) return;
  for (const channel of existing) {
    if (isOwnChannelId(channel.id) && !wanted.has(channel.id)) {
      await Notifications.deleteNotificationChannelAsync(channel.id);
    }
  }
}

export type SyncResult = { scheduled: number; channels: number; error?: string };

/** يلغي كل التنبيهات المجدولة ويعيد جدولة الخطة الجديدة. */
export async function syncSchedule(plan: PlannedAlert[], specs: ChannelSpec[]): Promise<SyncResult> {
  if (Platform.OS === 'web') {
    return { scheduled: 0, channels: 0, error: 'الجدولة بتشتغل على أندرويد فقط.' };
  }
  try {
    await ensureChannels(specs);
    // بنلغي كل المجدول ما عدا التنبيه التجريبي، عشان إعادة الجدولة ما تقتلوش.
    const pending = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      pending
        .filter((item) => (item.content.data as { key?: string } | undefined)?.key !== 'test')
        .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
    );
    let scheduled = 0;
    for (const alert of plan) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: alert.title,
          body: alert.body,
          data: { key: alert.key, category: alert.category, ...(alert.wake ?? {}) },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: alert.date,
          channelId: alert.channelId,
        },
      });
      scheduled += 1;
    }
    return { scheduled, channels: specs.length };
  } catch (error) {
    return { scheduled: 0, channels: specs.length, error: error instanceof Error ? error.message : String(error) };
  }
}

/** تنبيه تجريبي بعد عشر ثوان، بنفس النغمة والتضخيم المختارين. */
export async function scheduleTestNotification(tone: ToneId, boost: Boost): Promise<{ ok: boolean; error?: string }> {
  if (Platform.OS === 'web') {
    return { ok: false, error: 'التنبيهات بتشتغل على أندرويد فقط.' };
  }
  try {
    await ensureBaseChannel();
    let permissions = await Notifications.getPermissionsAsync();
    if (!permissions.granted) permissions = await Notifications.requestPermissionsAsync();
    if (!permissions.granted) {
      return {
        ok: false,
        error:
          'الإشعارات مقفولة للتطبيق. افتح إعدادات الموبايل ← التطبيقات ← صلواتي ← الإشعارات، وفعّلها، وبعدها جرّب تاني.',
      };
    }

    // نغمة الموبايل: التجربة بتستخدم نفس قناة الصلوات، فتسمع النغمة اللي اخترتها فعلًا.
    const spec = tone === 'custom' ? channelSpecFor('prayer', 'custom', 100) : channelSpecFor('test', tone, boost);
    await ensureChannels([spec], false);

    // نمسح أي تجريبي قديم لسه مستني، عشان ما يوصلش اتنين.
    const pending = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of pending) {
      if ((item.content.data as { key?: string } | undefined)?.key === 'test') {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }

    const toneName = TONES.find((item) => item.id === tone)?.name ?? tone;
    const testId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'تنبيه تجريبي',
        body:
          tone === 'custom'
            ? 'ده تنبيه تجريبي بنغمة الموبايل اللي اخترتها. لو وصلك والشاشة مقفولة فالإعدادات سليمة.'
            : `ده تنبيه تجريبي بنغمة «${toneName}» على ${boost}%. لو وصلك والشاشة مقفولة فالإعدادات سليمة.`,
        data: { key: 'test' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + 10000),
        channelId: spec.id,
      },
    });
    const after = await Notifications.getAllScheduledNotificationsAsync();
    if (!after.some((item) => item.identifier === testId)) {
      return { ok: false, error: 'أندرويد ما سجّلش التنبيه (ممكن توفير البطارية أو إذن التنبيهات الدقيقة).' };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * يفتح شاشة إعدادات قناة التنبيه في أندرويد، وهناك تدوس «الصوت» وتختار أي نغمة من نغمات موبايلك.
 * أندرويد بيحفظ الاختيار للقناة، والتطبيق مش بيمسحه.
 */
export async function openChannelSoundSettings(
  category: 'prayer' | 'rawatib' | 'wird',
): Promise<{ ok: boolean; error?: string }> {
  if (Platform.OS !== 'android') return { ok: false, error: 'اختيار النغمة من الموبايل بيشتغل على أندرويد فقط.' };
  const spec = channelSpecFor(category, 'custom', 100);
  const pkg = Application.applicationId ?? 'com.mahmoud.salawat';
  try {
    await ensureChannels([spec], false);
  } catch {
    // لو فشل إنشاء القناة هنحاول نفتح الإعدادات برضه.
  }
  try {
    await Linking.sendIntent('android.settings.CHANNEL_NOTIFICATION_SETTINGS', [
      { key: 'android.provider.extra.APP_PACKAGE', value: pkg },
      { key: 'android.provider.extra.CHANNEL_ID', value: spec.id },
    ]);
    return { ok: true };
  } catch {
    try {
      await Linking.sendIntent('android.settings.APP_NOTIFICATION_SETTINGS', [
        { key: 'android.provider.extra.APP_PACKAGE', value: pkg },
      ]);
      return { ok: true };
    } catch {
      try {
        await Linking.openSettings();
        return { ok: true };
      } catch {
        return { ok: false, error: 'مقدرتش أفتح إعدادات الإشعارات. افتحها من إعدادات الموبايل ← التطبيقات ← صلواتي.' };
      }
    }
  }
}

/** لما التحدي يتحل: يلغي تنبيهات الصحيان المجدولة لنفس الصلاة واليوم، ويشيل الظاهر منها. */
export async function cancelWakeFollowUps(prayer: string, dayKey: string): Promise<void> {
  if (Platform.OS === 'web') return;
  type WakeData = { category?: string; prayer?: string; dayKey?: string };
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      const data = item.content.data as WakeData | undefined;
      if (data?.category === 'wake' && data.prayer === prayer && data.dayKey === dayKey) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
    const presented = await Notifications.getPresentedNotificationsAsync();
    for (const item of presented) {
      const data = item.request.content.data as WakeData | undefined;
      if (data?.category === 'wake' && data.prayer === prayer && data.dayKey === dayKey) {
        await Notifications.dismissNotificationAsync(item.request.identifier);
      }
    }
  } catch {
    // لو فشل الإلغاء، إعادة الجدولة التالية هتتجاهل الصحيان المنتهي أصلًا.
  }
}

export async function countScheduled(): Promise<number> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.length;
  } catch {
    return 0;
  }
}

export function testChannelId(tone: ToneId, boost: Boost): string {
  return channelIdFor('test', tone, boost);
}

/** يفتح شاشة «المنبهات والتذكيرات» في أندرويد ١٢+ للسماح بالتنبيهات الدقيقة. */
export async function openExactAlarmSettings(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    await Linking.sendIntent('android.settings.REQUEST_SCHEDULE_EXACT_ALARM', [
      { key: 'package', value: Application.applicationId ?? 'com.mahmoud.salawat' },
    ]);
    return true;
  } catch {
    try {
      await Linking.openSettings();
      return true;
    } catch {
      return false;
    }
  }
}

/** يفتح إعدادات التطبيق (البطارية والأذونات). */
export async function openAppSettings(): Promise<boolean> {
  try {
    await Linking.openSettings();
    return true;
  } catch {
    return false;
  }
}
