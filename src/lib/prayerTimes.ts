import { CalculationMethod, Coordinates, Madhab, PrayerTimes, type CalculationParameters } from 'adhan';
import type { AlertPrayerKey, AsrMadhab, DayTimes, MethodId, PrayerKey } from '../types';

export type Place = { lat: number; lon: number };

export type CalcOptions = {
  lat: number;
  lon: number;
  method: MethodId;
  asrMadhab: AsrMadhab;
};

const METHOD_FACTORIES: Record<MethodId, () => CalculationParameters> = {
  egyptian: () => CalculationMethod.Egyptian(),
  mwl: () => CalculationMethod.MuslimWorldLeague(),
  ummAlQura: () => CalculationMethod.UmmAlQura(),
  karachi: () => CalculationMethod.Karachi(),
  northAmerica: () => CalculationMethod.NorthAmerica(),
  dubai: () => CalculationMethod.Dubai(),
  kuwait: () => CalculationMethod.Kuwait(),
  qatar: () => CalculationMethod.Qatar(),
  turkey: () => CalculationMethod.Turkey(),
};

/**
 * مواعيد الصلاة ليوم واحد. تُحسب داخل الجهاز بالكامل، بدون إنترنت،
 * بخطوط العرض/الطول المختارة وطريقة الحساب المختارة.
 */
export function computeDayTimes(options: CalcOptions, day: Date): DayTimes {
  const parameters = METHOD_FACTORIES[options.method]();
  parameters.madhab = options.asrMadhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  const times = new PrayerTimes(new Coordinates(options.lat, options.lon), day, parameters);
  return {
    fajr: times.fajr,
    sunrise: times.sunrise,
    dhuhr: times.dhuhr,
    asr: times.asr,
    maghrib: times.maghrib,
    isha: times.isha,
  };
}

export function startOfDay(day: Date): Date {
  const copy = new Date(day.getTime());
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function addDays(day: Date, days: number): Date {
  const copy = new Date(day.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

export type NextPrayer = {
  key: PrayerKey;
  at: Date;
  /** الصلاة القادمة الفعلية (بدون الشروق) — للتنبيهات. */
  alertKey: AlertPrayerKey;
};

/**
 * الصلاة القادمة من الآن. تعيد أيضًا الصلاة الحالية إن كنا داخل وقتها
 * حتى تعرض الشاشة «الوقت الحالي».
 */
export function findNextPrayer(times: DayTimes, now: Date): NextPrayer | null {
  const order: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  for (const key of order) {
    if (times[key].getTime() > now.getTime()) {
      return {
        key,
        at: times[key],
        alertKey: (key === 'sunrise' ? 'dhuhr' : key) as AlertPrayerKey,
      };
    }
  }
  return null;
}

/** الوقت المتبقي بصيغة عربية مختصرة. */
export function formatRemaining(ms: number): string {
  if (ms <= 0) return 'الآن';
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return `${hours} س ${minutes} د`;
  }
  return `${minutes} د`;
}
