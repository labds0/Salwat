import type { AlertPrayerKey, AsrMadhab, City, MethodId, PrayerKey, RawatibId, ToneId, WakeChallengeId, Wird } from './types';

export const APP_NAME = 'صلواتي';

export const CITIES: City[] = [
  { id: 'giza', name: 'الجيزة', lat: 30.0131, lon: 31.2089 },
  { id: 'cairo', name: 'القاهرة', lat: 30.0444, lon: 31.2357 },
  { id: 'october', name: '6 أكتوبر', lat: 29.9285, lon: 30.9188 },
  { id: 'newcairo', name: 'القاهرة الجديدة', lat: 30.0074, lon: 31.4913 },
  { id: 'alexandria', name: 'الإسكندرية', lat: 31.2001, lon: 29.9187 },
  { id: 'tanta', name: 'طنطا', lat: 30.7865, lon: 31.0004 },
  { id: 'mansoura', name: 'المنصورة', lat: 31.0409, lon: 31.3785 },
  { id: 'zagazig', name: 'الزقازيق', lat: 30.5877, lon: 31.502 },
  { id: 'banha', name: 'بنها', lat: 30.466, lon: 31.1837 },
  { id: 'shibin', name: 'شبين الكوم', lat: 30.5543, lon: 31.009 },
  { id: 'damanhur', name: 'دمنهور', lat: 31.0341, lon: 30.4682 },
  { id: 'kafrelsheikh', name: 'كفر الشيخ', lat: 31.1107, lon: 30.9388 },
  { id: 'damietta', name: 'دمياط', lat: 31.4165, lon: 31.8133 },
  { id: 'portsaid', name: 'بورسعيد', lat: 31.2653, lon: 32.3019 },
  { id: 'ismailia', name: 'الإسماعيلية', lat: 30.5965, lon: 32.2715 },
  { id: 'suez', name: 'السويس', lat: 29.9668, lon: 32.5498 },
  { id: 'fayoum', name: 'الفيوم', lat: 29.3084, lon: 30.8428 },
  { id: 'benisuef', name: 'بني سويف', lat: 29.0661, lon: 31.0994 },
  { id: 'minya', name: 'المنيا', lat: 28.1099, lon: 30.7503 },
  { id: 'asyut', name: 'أسيوط', lat: 27.1809, lon: 31.1837 },
  { id: 'sohag', name: 'سوهاج', lat: 26.5591, lon: 31.6957 },
  { id: 'qena', name: 'قنا', lat: 26.1551, lon: 32.716 },
  { id: 'luxor', name: 'الأقصر', lat: 25.6872, lon: 32.6396 },
  { id: 'aswan', name: 'أسوان', lat: 24.0889, lon: 32.8998 },
  { id: 'hurghada', name: 'الغردقة', lat: 27.2579, lon: 33.8116 },
  { id: 'sharm', name: 'شرم الشيخ', lat: 27.9158, lon: 34.33 },
  { id: 'matrouh', name: 'مرسى مطروح', lat: 31.3543, lon: 27.2373 },
];

export const METHODS: { id: MethodId; name: string; note?: string }[] = [
  { id: 'egyptian', name: 'الهيئة المصرية العامة للمساحة', note: 'الافتراضي في مصر' },
  { id: 'mwl', name: 'رابطة العالم الإسلامي' },
  { id: 'ummAlQura', name: 'أم القرى (مكة المكرمة)' },
  { id: 'karachi', name: 'جامعة العلوم الإسلامية بكراتشي' },
  { id: 'northAmerica', name: 'ISNA (أمريكا الشمالية)' },
  { id: 'dubai', name: 'دبي' },
  { id: 'kuwait', name: 'الكويت' },
  { id: 'qatar', name: 'قطر' },
  { id: 'turkey', name: 'تركيا (ديانت)' },
];

export const ASR_MADHABS: { id: AsrMadhab; name: string }[] = [
  { id: 'shafi', name: 'الجمهور (شافعي ومالكي وحنبلي)' },
  { id: 'hanafi', name: 'الحنفي' },
];

export const PRAYERS: { key: PrayerKey; name: string; emoji: string }[] = [
  { key: 'fajr', name: 'الفجر', emoji: '🌅' },
  { key: 'sunrise', name: 'الشروق', emoji: '☀️' },
  { key: 'dhuhr', name: 'الظهر', emoji: '🕛' },
  { key: 'asr', name: 'العصر', emoji: '🌤️' },
  { key: 'maghrib', name: 'المغرب', emoji: '🌇' },
  { key: 'isha', name: 'العشاء', emoji: '🌙' },
];

export const ALERT_PRAYERS: AlertPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const RAWATIB: {
  id: RawatibId;
  title: string;
  detail: string;
  prayer: AlertPrayerKey;
  offsetMinutes: number;
}[] = [
  { id: 'fajr_before', title: 'سنة الفجر', detail: 'ركعتان قبل الفجر', prayer: 'fajr', offsetMinutes: -30 },
  { id: 'dhuhr_before', title: 'سنة الظهر القبلية', detail: 'أربع ركعات قبل الظهر', prayer: 'dhuhr', offsetMinutes: -30 },
  { id: 'dhuhr_after', title: 'سنة الظهر البعدية', detail: 'ركعتان بعد الظهر', prayer: 'dhuhr', offsetMinutes: 15 },
  { id: 'maghrib_after', title: 'سنة المغرب', detail: 'ركعتان بعد المغرب', prayer: 'maghrib', offsetMinutes: 15 },
  { id: 'isha_after', title: 'سنة العشاء', detail: 'ركعتان بعد العشاء', prayer: 'isha', offsetMinutes: 15 },
];

export const TONES: { id: ToneId; name: string; note: string }[] = [
  { id: 'adhan', name: 'الأذان', note: 'أذان المغرب (النغمة الأساسية)' },
  { id: 'bell', name: 'جرس هادئ', note: 'رنين ناعم طويل' },
  { id: 'chime', name: 'نغمة صاعدة', note: 'ثلاث نغمات متتابعة' },
  { id: 'beep', name: 'تنبيه قصير', note: 'ثلاث صفارات خفيفة' },
  { id: 'naghma', name: 'نغمة وتريّة', note: 'أربع نغمات هادئة' },
  { id: 'custom', name: 'نغمة من موبايلك', note: 'تختارها من نغمات الموبايل' },
];

export const LEAD_OPTIONS = [0, 5, 10, 15, 20, 30];

export const BOOST_OPTIONS: { value: 100 | 200 | 300; name: string; note: string }[] = [
  { value: 100, name: '100%', note: 'المستوى الأصلي' },
  { value: 200, name: '200%', note: 'أعلى وأثقل' },
  { value: 300, name: '300%', note: 'الأعلى، مع تشبّع في الصوت' },
];

export const ADHKAR_PRESETS: { title: string; time: string; note?: string }[] = [
  { title: 'أذكار الصباح', time: '06:30', note: 'بعد الفجر إلى الضحى' },
  { title: 'أذكار المساء', time: '17:30', note: 'بعد العصر إلى المغرب' },
  { title: 'ورد القرآن', time: '20:00', note: 'صفحة أو أكثر كل يوم' },
  { title: 'آية الكرسي قبل النوم', time: '22:00' },
  { title: 'الصلاة على النبي ﷺ ١٠٠ مرة', time: '13:00' },
  { title: 'الاستغفار ١٠٠ مرة', time: '15:30' },
  { title: 'قراءة سورة الملك', time: '21:30', note: 'قبل النوم' },
];

export const WEEKDAYS = [
  { value: 6, short: 'السبت', letter: 'س' },
  { value: 0, short: 'الأحد', letter: 'ح' },
  { value: 1, short: 'الاثنين', letter: 'ن' },
  { value: 2, short: 'الثلاثاء', letter: 'ث' },
  { value: 3, short: 'الأربعاء', letter: 'ر' },
  { value: 4, short: 'الخميس', letter: 'خ' },
  { value: 5, short: 'الجمعة', letter: 'ج' },
];

export const DEFAULT_AWRAD: Wird[] = [
  {
    id: 'wird-morning',
    title: 'أذكار الصباح',
    time: '06:30',
    days: [],
    tone: 'chime',
    enabled: false,
    note: 'بعد الفجر إلى الضحى',
  },
  {
    id: 'wird-evening',
    title: 'أذكار المساء',
    time: '17:30',
    days: [],
    tone: 'chime',
    enabled: false,
    note: 'بعد العصر إلى المغرب',
  },
  {
    id: 'wird-quran',
    title: 'ورد القرآن',
    time: '20:00',
    days: [],
    tone: 'bell',
    enabled: false,
    note: 'صفحة أو أكثر كل يوم',
  },
];

export const WAKE_CHALLENGES: { id: WakeChallengeId; name: string; note: string }[] = [
  { id: 'math', name: 'مسألة حساب', note: 'مسألتين ضرب وجمع، لازم تحلهم صح' },
  { id: 'phrase', name: 'اكتب ذكر', note: 'تكتب ذكر أو دعاء بالظبط' },
  { id: 'order', name: 'رتّب الأرقام', note: 'تدوس على ٦ أرقام بالترتيب' },
];

export const WAKE_REPEAT_OPTIONS: (2 | 3 | 5)[] = [2, 3, 5];

/** أذكار وأدعية صحيحة النص، بتتكتب بدون تشكيل ويتم التطبيع قبل المقارنة. */
export const WAKE_PHRASES: string[] = [
  'الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور',
  'اللهم إني أسألك علما نافعا ورزقا طيبا وعملا متقبلا',
  'سبحان الله وبحمده سبحان الله العظيم',
  'لا إله إلا الله وحده لا شريك له له الملك وله الحمد وهو على كل شيء قدير',
  'أصبحنا وأصبح الملك لله والحمد لله',
];
