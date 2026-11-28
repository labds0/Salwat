import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Khatam, StarPattern } from '../components/ornaments';
import { WAKE_PHRASES } from '../constants';
import { toArabicDigits } from '../lib/format';
import { normalizeArabic, toLatinDigits } from '../lib/wake';
import { fonts, gold } from '../theme';
import type { WakeChallengeId } from '../types';

type Props = {
  prayerName: string;
  challenges: WakeChallengeId[];
  /** تجربة من الإعدادات: مفيش تأثير على التنبيهات. */
  practice?: boolean;
  onDone: () => void;
  onSkip: () => void;
};

const BG = '#0E1F3D';
const SOFT = 'rgba(255,255,255,0.72)';
const SKIP_AFTER_MS = 45000;

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function WakeCheckScreen({ prayerName, challenges, practice, onDone, onSkip }: Props) {
  const [challenge] = useState<WakeChallengeId>(() => pick(challenges.length > 0 ? challenges : ['math']));
  const [solved, setSolved] = useState(false);
  const [canSkip, setCanSkip] = useState(Boolean(practice));

  useEffect(() => {
    if (practice) return undefined;
    const timer = setTimeout(() => setCanSkip(true), SKIP_AFTER_MS);
    return () => clearTimeout(timer);
  }, [practice]);

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (practice) onSkip();
      }}
    >
      <StatusBar barStyle="light-content" backgroundColor={BG} />
      <View style={styles.root}>
        <StarPattern color="rgba(217,190,111,0.09)" cell={52} />
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Khatam size={40} color={gold} filled />
            {solved ? (
              <>
                <Text style={styles.title}>تمام، أنت صاحي</Text>
                <Text style={styles.subtitle}>
                  {practice ? 'كده التحدي شغال. التجربة دي ما أثرتش على أي تنبيه.' : `التنبيه وقف. حيّ على صلاة ${prayerName}.`}
                </Text>
                <Pressable style={styles.primaryButton} onPress={onDone} accessibilityRole="button">
                  <Text style={styles.primaryText}>تم</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.title}>قوم لصلاة {prayerName}</Text>
                <Text style={styles.subtitle}>
                  {practice ? 'ده تحدي تجريبي.' : 'حل التحدي عشان التنبيه يقف.'}
                </Text>
                <View style={styles.card}>
                  {challenge === 'math' ? <MathChallenge onSolved={() => setSolved(true)} /> : null}
                  {challenge === 'phrase' ? <PhraseChallenge onSolved={() => setSolved(true)} /> : null}
                  {challenge === 'order' ? <OrderChallenge onSolved={() => setSolved(true)} /> : null}
                </View>
                {canSkip ? (
                  <Pressable onPress={onSkip} accessibilityRole="button" style={styles.skip}>
                    <Text style={styles.skipText}>{practice ? 'إغلاق' : 'مش قادر؟ تخطّي'}</Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function newMath(): { text: string; answer: number } {
  const a = randomInt(6, 14);
  const b = randomInt(3, 9);
  const c = randomInt(10, 49);
  return { text: `\u200E${a} × ${b} + ${c}`, answer: a * b + c };
}

function MathChallenge({ onSolved }: { onSolved: () => void }) {
  const [question, setQuestion] = useState(newMath);
  const [correct, setCorrect] = useState(0);
  const [value, setValue] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  function submit() {
    const trimmed = toLatinDigits(value).trim();
    if (trimmed.length === 0) return;
    if (Number(trimmed) === question.answer) {
      if (correct + 1 >= 2) {
        onSolved();
        return;
      }
      setCorrect(correct + 1);
      setMessage('صح! فاضل مسألة.');
    } else {
      setMessage('غلط. دي مسألة جديدة.');
    }
    setQuestion(newMath());
    setValue('');
  }

  return (
    <View style={styles.challenge}>
      <Text style={styles.prompt}>حل المسألة ({correct + 1} من 2)</Text>
      <Text style={styles.math}>{question.text}</Text>
      <TextInput
        value={value}
        onChangeText={setValue}
        keyboardType="number-pad"
        placeholder="الإجابة"
        placeholderTextColor="rgba(255,255,255,0.4)"
        style={styles.input}
        textAlign="center"
        onSubmitEditing={submit}
        autoFocus
      />
      {message ? <Text style={styles.message}>{message}</Text> : null}
      <Pressable style={styles.primaryButton} onPress={submit} accessibilityRole="button">
        <Text style={styles.primaryText}>تأكيد</Text>
      </Pressable>
    </View>
  );
}

function PhraseChallenge({ onSolved }: { onSolved: () => void }) {
  const [phrase] = useState(() => pick(WAKE_PHRASES));
  const [value, setValue] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  function submit() {
    if (normalizeArabic(value) === normalizeArabic(phrase)) {
      onSolved();
    } else {
      setMessage('في كلمة مختلفة. راجع الكتابة وجرّب تاني.');
    }
  }

  return (
    <View style={styles.challenge}>
      <Text style={styles.prompt}>اكتب الذكر ده زي ما هو (التشكيل مش مهم)</Text>
      <Text style={styles.phrase}>{phrase}</Text>
      <TextInput
        value={value}
        onChangeText={setValue}
        placeholder="اكتب هنا"
        placeholderTextColor="rgba(255,255,255,0.4)"
        style={[styles.input, styles.inputArabic]}
        textAlign="right"
        autoCorrect={false}
        multiline
        autoFocus
      />
      {message ? <Text style={styles.message}>{message}</Text> : null}
      <Pressable style={styles.primaryButton} onPress={submit} accessibilityRole="button">
        <Text style={styles.primaryText}>تأكيد</Text>
      </Pressable>
    </View>
  );
}

function shuffled(): number[] {
  const items = [1, 2, 3, 4, 5, 6];
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function OrderChallenge({ onSolved }: { onSolved: () => void }) {
  const [layout, setLayout] = useState(shuffled);
  const [next, setNext] = useState(1);
  const [message, setMessage] = useState<string | null>(null);

  function tap(value: number) {
    if (value !== next) {
      setLayout(shuffled());
      setNext(1);
      setMessage('الترتيب غلط. ابدأ من ١ تاني.');
      return;
    }
    setMessage(null);
    if (value === 6) {
      onSolved();
      return;
    }
    setNext(next + 1);
  }

  return (
    <View style={styles.challenge}>
      <Text style={styles.prompt}>دوس على الأرقام بالترتيب من ١ لـ ٦</Text>
      <View style={styles.grid}>
        {layout.map((value) => {
          const done = value < next;
          return (
            <Pressable
              key={value}
              onPress={() => tap(value)}
              accessibilityRole="button"
              style={[styles.cell, done && styles.cellDone]}
            >
              <Text style={[styles.cellText, done && styles.cellTextDone]}>{toArabicDigits(value)}</Text>
            </Pressable>
          );
        })}
      </View>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: {
    flex: 1,
    backgroundColor: BG,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 40,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 48,
    fontFamily: fonts.heavy,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 14,
  },
  subtitle: {
    color: SOFT,
    fontSize: 15,
    lineHeight: 24,
    fontFamily: fonts.regular,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 4,
    marginBottom: 20,
  },
  card: {
    alignSelf: 'stretch',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(217,190,111,0.45)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    padding: 20,
  },
  challenge: {
    alignItems: 'center',
    gap: 14,
  },
  prompt: {
    color: SOFT,
    fontSize: 14,
    lineHeight: 22,
    fontFamily: fonts.regular,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  math: {
    color: '#FFFFFF',
    fontSize: 44,
    lineHeight: 64,
    fontFamily: fonts.bold,
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  phrase: {
    color: '#F3E2A3',
    fontSize: 22,
    lineHeight: 40,
    fontFamily: fonts.semibold,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  input: {
    alignSelf: 'stretch',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: '#FFFFFF',
    fontSize: 24,
    fontFamily: fonts.bold,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  inputArabic: {
    fontSize: 18,
    fontFamily: fonts.regular,
    minHeight: 64,
    writingDirection: 'rtl',
  },
  message: {
    color: '#F2A96B',
    fontSize: 14,
    lineHeight: 22,
    fontFamily: fonts.semibold,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  primaryButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: '#D9BE6F',
    paddingVertical: 13,
    marginTop: 4,
  },
  primaryText: {
    color: '#0E1F3D',
    fontSize: 17,
    fontFamily: fonts.bold,
    writingDirection: 'rtl',
  },
  grid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  cell: {
    width: 84,
    height: 84,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellDone: {
    backgroundColor: '#D9BE6F',
    borderColor: '#D9BE6F',
  },
  cellText: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 52,
    fontFamily: fonts.bold,
  },
  cellTextDone: {
    color: '#0E1F3D',
  },
  skip: {
    marginTop: 26,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  skipText: {
    color: SOFT,
    fontSize: 14,
    fontFamily: fonts.regular,
    textDecorationLine: 'underline',
    writingDirection: 'rtl',
  },
});
