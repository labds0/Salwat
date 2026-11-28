import type { DayTimes, PrayerKey } from '../types';

/** فترات اليوم الستة — كل فترة لها لون سماء مختلف في بطاقة الصلاة القادمة. */
export type PhaseId = 'night' | 'fajr' | 'morning' | 'noon' | 'afternoon' | 'maghrib';

export type Phase = {
  /** لون خلفية المحراب. */
  bg: string;
  /** لون الإطار والتوهّج. */
  glow: string;
};

export const PHASES: Record<PhaseId, Phase> = {
  night: { bg: '#0E1F3D', glow: '#D9BE6F' },
  fajr: { bg: '#1D3F5E', glow: '#9FD0DC' },
  morning: { bg: '#0F5C46', glow: '#E8CF86' },
  noon: { bg: '#0A6A63', glow: '#F3E2A3' },
  afternoon: { bg: '#7B5A16', glow: '#F0D58B' },
  maghrib: { bg: '#6B2D4A', glow: '#F2A96B' },
};

export type DayFlow = {
  phase: PhaseId;
  /** اسم الصلاة (أو الشروق) القادمة. */
  nextName: string;
  nextAt: Date;
  /** بداية الفترة الحالية، لحساب شريط التقدّم. */
  startAt: Date;
  /** مفتاح الصف المميّز في قائمة اليوم، أو null لو القادم هو فجر الغد. */
  nextKey: PrayerKey | null;
};

const PHASE_BY_SEGMENT: PhaseId[] = ['night', 'fajr', 'morning', 'noon', 'afternoon', 'maghrib', 'night'];
const NEXT_NAME: string[] = ['الفجر', 'الشروق', 'الظهر', 'العصر', 'المغرب', 'العشاء', 'فجر الغد'];
const NEXT_KEY: (PrayerKey | null)[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha', null];

/**
 * بتحدد احنا في أنهي فترة من اليوم: من عشاء امبارح لحد فجر بكرة،
 * وبترجّع الفترة والصلاة اللي بعدها.
 */
export function computeFlow(times: DayTimes, yesterdayIsha: Date, tomorrowFajr: Date, now: Date): DayFlow {
  const bounds = [yesterdayIsha, times.fajr, times.sunrise, times.dhuhr, times.asr, times.maghrib, times.isha, tomorrowFajr];
  const t = now.getTime();
  let segment = 0;
  for (let i = 0; i < bounds.length - 1; i += 1) {
    if (t >= bounds[i].getTime()) segment = i;
  }
  return {
    phase: PHASE_BY_SEGMENT[segment],
    nextName: NEXT_NAME[segment],
    nextAt: bounds[segment + 1],
    startAt: bounds[segment],
    nextKey: NEXT_KEY[segment],
  };
}
