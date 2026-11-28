import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { formatClock } from '../lib/format';
import { PHASES, type PhaseId } from '../lib/phase';
import { fonts } from '../theme';
import { StarPattern } from './ornaments';

type Props = {
  phaseId: PhaseId;
  kicker: string;
  nextName: string;
  nextAt: Date;
  startAt: Date;
  placeName: string;
  methodName: string;
};

const SOFT = 'rgba(255,255,255,0.74)';
const ARCH = 170;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * بطاقة الصلاة القادمة على شكل محراب.
 * - لون المحراب بيتغيّر مع فترة اليوم (فجر، ضحى، ظهر، عصر، مغرب، ليل) بانتقال ناعم.
 * - العدّاد بيمشي بالثانية، وعلامة الشريط بتتحرك من أول الفترة لحد الصلاة.
 */
export function NextPrayerHero({ phaseId, kicker, nextName, nextAt, startAt, placeName, methodName }: Props) {
  const [tick, setTick] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // انتقال اللون بين الفترات: from -> to
  const [shown, setShown] = useState<{ from: PhaseId; to: PhaseId }>({ from: phaseId, to: phaseId });
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (phaseId === shown.to) return;
    setShown({ from: shown.to, to: phaseId });
    fade.setValue(0);
    Animated.timing(fade, {
      toValue: 1,
      duration: 1600,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phaseId]);

  const bg = fade.interpolate({
    inputRange: [0, 1],
    outputRange: [PHASES[shown.from].bg, PHASES[shown.to].bg],
  });
  const glow = fade.interpolate({
    inputRange: [0, 1],
    outputRange: [PHASES[shown.from].glow, PHASES[shown.to].glow],
  });

  // دخول البطاقة: مرة واحدة عند فتح الشاشة
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter]);

  const remainingMs = Math.max(0, nextAt.getTime() - tick);
  const totalSeconds = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const span = Math.max(1, nextAt.getTime() - startAt.getTime());
  const progress = Math.min(1, Math.max(0, (tick - startAt.getTime()) / span));

  return (
    <Animated.View
      style={[
        styles.shell,
        {
          opacity: enter,
          transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
        },
      ]}
    >
      <Animated.View style={[styles.arch, { backgroundColor: bg }]}>
        <StarPattern color="rgba(255,255,255,0.08)" cell={46} />
        <Animated.View style={[styles.frame, { borderColor: glow }]} pointerEvents="none" />

        <View style={styles.content}>
          <Text style={styles.kicker}>{kicker}</Text>
          <Text style={styles.name}>{nextName}</Text>
          <Text style={styles.time}>{formatClock(nextAt)}</Text>

          <View style={styles.tiles} accessibilityLabel={`باقي ${hours} ساعة و${minutes} دقيقة`}>
            <CountTile value={pad(hours)} label="ساعة" />
            <CountTile value={pad(minutes)} label="دقيقة" />
            <CountTile value={pad(seconds)} label="ثانية" />
          </View>

          <View style={styles.track}>
            <Animated.View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: glow }]}>
              <Animated.View style={[styles.marker, { backgroundColor: glow }]} />
            </Animated.View>
          </View>

          <Text style={styles.footer}>
            {placeName} • {methodName}
          </Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

function CountTile({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    marginBottom: 14,
  },
  arch: {
    borderTopLeftRadius: ARCH,
    borderTopRightRadius: ARCH,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    paddingTop: 56,
    paddingBottom: 22,
    paddingHorizontal: 22,
  },
  frame: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    bottom: 8,
    borderWidth: 1,
    borderTopLeftRadius: ARCH - 8,
    borderTopRightRadius: ARCH - 8,
    borderBottomLeftRadius: 17,
    borderBottomRightRadius: 17,
    opacity: 0.6,
  },
  content: {
    alignItems: 'center',
  },
  kicker: {
    color: SOFT,
    fontSize: 14,
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
  },
  name: {
    color: '#FFFFFF',
    fontSize: 46,
    lineHeight: 70,
    fontFamily: fonts.heavy,
    writingDirection: 'rtl',
  },
  time: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 32,
    fontFamily: fonts.semibold,
    writingDirection: 'rtl',
  },
  tiles: {
    flexDirection: 'row-reverse',
    gap: 10,
    marginTop: 18,
  },
  tile: {
    minWidth: 76,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: 'rgba(255,255,255,0.09)',
  },
  tileValue: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 40,
    fontFamily: fonts.bold,
  },
  tileLabel: {
    color: SOFT,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
  },
  track: {
    alignSelf: 'stretch',
    flexDirection: 'row-reverse',
    height: 3,
    marginTop: 20,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  fill: {
    height: 3,
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  marker: {
    width: 11,
    height: 11,
    marginLeft: -5,
    transform: [{ rotate: '45deg' }],
  },
  footer: {
    color: SOFT,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: fonts.regular,
    marginTop: 14,
    writingDirection: 'rtl',
  },
});
