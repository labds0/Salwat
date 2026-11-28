import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { Boost, ToneId } from '../types';

import adhan100 from '../../assets/sounds/adhan_100.mp3';
import adhan200 from '../../assets/sounds/adhan_200.mp3';
import adhan300 from '../../assets/sounds/adhan_300.mp3';
import beep100 from '../../assets/sounds/beep_100.wav';
import beep200 from '../../assets/sounds/beep_200.wav';
import beep300 from '../../assets/sounds/beep_300.wav';
import bell100 from '../../assets/sounds/bell_100.wav';
import bell200 from '../../assets/sounds/bell_200.wav';
import bell300 from '../../assets/sounds/bell_300.wav';
import chime100 from '../../assets/sounds/chime_100.wav';
import chime200 from '../../assets/sounds/chime_200.wav';
import chime300 from '../../assets/sounds/chime_300.wav';
import naghma100 from '../../assets/sounds/naghma_100.wav';
import naghma200 from '../../assets/sounds/naghma_200.wav';
import naghma300 from '../../assets/sounds/naghma_300.wav';

const SOURCES: Record<Exclude<ToneId, 'custom'>, Record<Boost, number>> = {
  adhan: { 100: adhan100, 200: adhan200, 300: adhan300 },
  bell: { 100: bell100, 200: bell200, 300: bell300 },
  chime: { 100: chime100, 200: chime200, 300: chime300 },
  beep: { 100: beep100, 200: beep200, 300: beep300 },
  naghma: { 100: naghma100, 200: naghma200, 300: naghma300 },
};

let currentPlayer: AudioPlayer | null = null;

/**
 * تشغيل معاينة النغمة داخل التطبيق.
 * التضخيم مطبوع داخل ملف الصوت نفسه (100/200/300%)، لأن مستوى مشغّل
 * الصوت في أندرويد لا يقبل قيمة أعلى من ١٠٠٪.
 */
export async function playTone(tone: ToneId, boost: Boost): Promise<void> {
  if (tone === 'custom') return; // نغمة الموبايل بيشغّلها أندرويد نفسه، مفيش معاينة داخل التطبيق.
  try {
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' });
    if (currentPlayer) {
      currentPlayer.remove();
      currentPlayer = null;
    }
    const player = createAudioPlayer(SOURCES[tone][boost]);
    player.volume = 1;
    currentPlayer = player;
    player.play();
    setTimeout(() => {
      try {
        player.remove();
      } catch {
        // المشغّل قد يكون أُغلق بالفعل.
      }
      if (currentPlayer === player) currentPlayer = null;
    }, 4500);
  } catch {
    // المعاينة اختيارية: الفشل لا يوقف التطبيق.
  }
}
