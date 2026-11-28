import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_AWRAD } from '../constants';
import type { AppState, Settings, WakeChallengeId, WakeSettings, Wird } from '../types';

const STORAGE_KEY = 'salawat:state:v1';

export const DEFAULT_SETTINGS: Settings = {
  cityId: 'giza',
  customPlace: null,
  method: 'egyptian',
  asrMadhab: 'shafi',
  leadMinutes: 10,
  boost: 200,
  prayerTone: 'adhan',
  rawatibTone: 'chime',
  prayerAlerts: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  rawatibAlerts: {
    fajr_before: true,
    dhuhr_before: false,
    dhuhr_after: true,
    maghrib_after: true,
    isha_after: false,
  },
  scheduleDays: 7,
  wake: { enabled: true, scope: 'fajr', challenges: ['math', 'phrase', 'order'], repeatMinutes: 3 },
};

export function defaultState(): AppState {
  return { settings: { ...DEFAULT_SETTINGS }, awrad: DEFAULT_AWRAD.map((wird) => ({ ...wird })), wakeDone: [] };
}

function mergeWake(raw: unknown): WakeSettings {
  const base = DEFAULT_SETTINGS.wake;
  if (!raw || typeof raw !== 'object') return { ...base, challenges: [...base.challenges] };
  const partial = raw as Partial<WakeSettings>;
  const valid: WakeChallengeId[] = ['math', 'phrase', 'order'];
  const challenges = Array.isArray(partial.challenges)
    ? partial.challenges.filter((id): id is WakeChallengeId => valid.includes(id as WakeChallengeId))
    : [];
  return {
    enabled: typeof partial.enabled === 'boolean' ? partial.enabled : base.enabled,
    scope: partial.scope === 'all' ? 'all' : 'fajr',
    challenges: challenges.length > 0 ? challenges : [...base.challenges],
    repeatMinutes: partial.repeatMinutes === 2 || partial.repeatMinutes === 5 ? partial.repeatMinutes : 3,
  };
}

function mergeSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const partial = raw as Partial<Settings>;
  return {
    ...DEFAULT_SETTINGS,
    ...partial,
    prayerAlerts: { ...DEFAULT_SETTINGS.prayerAlerts, ...(partial.prayerAlerts ?? {}) },
    rawatibAlerts: { ...DEFAULT_SETTINGS.rawatibAlerts, ...(partial.rawatibAlerts ?? {}) },
    wake: mergeWake(partial.wake),
    customPlace:
      partial.customPlace && typeof partial.customPlace.lat === 'number' && typeof partial.customPlace.lon === 'number'
        ? { lat: partial.customPlace.lat, lon: partial.customPlace.lon }
        : null,
  };
}

function mergeAwrad(raw: unknown): Wird[] {
  if (!Array.isArray(raw)) return DEFAULT_AWRAD.map((wird) => ({ ...wird }));
  const cleaned = raw.filter((item): item is Wird => {
    if (!item || typeof item !== 'object') return false;
    const candidate = item as Partial<Wird>;
    return typeof candidate.id === 'string' && typeof candidate.title === 'string' && typeof candidate.time === 'string';
  });
  return cleaned.map((wird) => ({
    id: wird.id,
    title: wird.title,
    time: wird.time,
    days: Array.isArray(wird.days) ? wird.days.filter((d) => typeof d === 'number') : [],
    tone: wird.tone ?? 'bell',
    enabled: Boolean(wird.enabled),
    note: typeof wird.note === 'string' ? wird.note : undefined,
  }));
}

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const wakeDone = Array.isArray(parsed.wakeDone)
      ? parsed.wakeDone.filter((item): item is string => typeof item === 'string').slice(-30)
      : [];
    return { settings: mergeSettings(parsed.settings), awrad: mergeAwrad(parsed.awrad), wakeDone };
  } catch {
    return defaultState();
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // تجاهل أخطاء التخزين: الحالة تبقى في الذاكرة خلال الجلسة.
  }
}

export function newWirdId(): string {
  return `wird-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
