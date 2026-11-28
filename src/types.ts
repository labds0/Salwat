export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type AlertPrayerKey = Exclude<PrayerKey, 'sunrise'>;

export type RawatibId = 'fajr_before' | 'dhuhr_before' | 'dhuhr_after' | 'maghrib_after' | 'isha_after';

export type ToneId = 'adhan' | 'bell' | 'chime' | 'beep' | 'naghma' | 'custom';

export type Boost = 100 | 200 | 300;

export type MethodId =
  | 'egyptian'
  | 'mwl'
  | 'ummAlQura'
  | 'karachi'
  | 'northAmerica'
  | 'dubai'
  | 'kuwait'
  | 'qatar'
  | 'turkey';

export type AsrMadhab = 'shafi' | 'hanafi';

export type City = {
  id: string;
  name: string;
  lat: number;
  lon: number;
};

export type WakeChallengeId = 'math' | 'phrase' | 'order';

export type WakeSettings = {
  enabled: boolean;
  /** الفجر بس، أو كل الصلوات. */
  scope: 'fajr' | 'all';
  /** التحديات المفعّلة. التطبيق بيختار واحد منها عشوائيًا في كل مرة. */
  challenges: WakeChallengeId[];
  /** كل كام دقيقة يرجع التنبيه يرن لحد ما تحل التحدي. */
  repeatMinutes: 2 | 3 | 5;
};

export type Settings = {
  cityId: string;
  customPlace: { lat: number; lon: number } | null;
  method: MethodId;
  asrMadhab: AsrMadhab;
  /** دقائق قبل الأذان لإرسال التنبيه. صفر = عند الأذان. */
  leadMinutes: number;
  boost: Boost;
  prayerTone: ToneId;
  rawatibTone: ToneId;
  prayerAlerts: Record<AlertPrayerKey, boolean>;
  rawatibAlerts: Record<RawatibId, boolean>;
  /** عدد الأيام التي تُجدول فيها التنبيهات مقدمًا. */
  scheduleDays: number;
  wake: WakeSettings;
};

export type Wird = {
  id: string;
  title: string;
  /** بصيغة HH:MM بنظام 24 ساعة. */
  time: string;
  /** 0 = الأحد ... 6 = السبت. مصفوفة فارغة تعني كل الأيام. */
  days: number[];
  tone: ToneId;
  enabled: boolean;
  note?: string;
};

export type AppState = {
  settings: Settings;
  awrad: Wird[];
  /** مفاتيح تحديات الصحيان اللي اتحلّت أو اتخطّت، بصيغة «fajr:2026-11-29». */
  wakeDone: string[];
};

export type DayTimes = Record<PrayerKey, Date>;
