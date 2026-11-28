import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { ADHKAR_PRESETS, TONES, WEEKDAYS } from '../constants';
import { formatClockFromHHMM, isValidHHMM, normalizeHHMM } from '../lib/format';
import { newWirdId } from '../lib/storage';
import type { Boost, ToneId, Wird } from '../types';
import { colors, fonts, radius, spacing } from '../theme';
import { Button, Card, Chip, Muted, Row, SectionTitle } from '../components/ui';

type Props = {
  awrad: Wird[];
  boost: Boost;
  onChange: (next: Wird[]) => void;
};

const EMPTY_WIRD: Wird = {
  id: '',
  title: '',
  time: '06:30',
  days: [],
  tone: 'chime',
  enabled: true,
  note: '',
};

function daysSummary(days: number[]): string {
  if (days.length === 0 || days.length === 7) return 'كل يوم';
  return WEEKDAYS.filter((day) => days.includes(day.value))
    .map((day) => day.short)
    .join('، ');
}

export function AwradScreen({ awrad, boost, onChange }: Props) {
  const [draft, setDraft] = useState<Wird | null>(null);
  const [error, setError] = useState<string | null>(null);

  const availablePresets = useMemo(
    () => ADHKAR_PRESETS.filter((preset) => !awrad.some((wird) => wird.title === preset.title)),
    [awrad],
  );

  function openNew() {
    setError(null);
    setDraft({ ...EMPTY_WIRD, id: newWirdId(), tone: 'chime' });
  }

  function openEdit(wird: Wird) {
    setError(null);
    setDraft({ ...wird });
  }

  function saveDraft() {
    if (!draft) return;
    const title = draft.title.trim();
    if (title.length === 0) {
      setError('اكتب اسم الورد الأول.');
      return;
    }
    if (!isValidHHMM(draft.time)) {
      setError('الوقت لازم يكون بصيغة 24 ساعة، مثل 06:30 أو 21:15.');
      return;
    }
    const next: Wird = { ...draft, title, note: draft.note?.trim() ?? '' };
    const exists = awrad.some((wird) => wird.id === next.id);
    onChange(exists ? awrad.map((wird) => (wird.id === next.id ? next : wird)) : [...awrad, next]);
    setDraft(null);
  }

  function removeWird(id: string) {
    onChange(awrad.filter((wird) => wird.id !== id));
    setDraft(null);
  }

  function addPreset(title: string, time: string, note?: string) {
    onChange([
      ...awrad,
      { id: newWirdId(), title, time, days: [], tone: 'chime', enabled: true, note: note ?? '' },
    ]);
  }

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card>
          <SectionTitle title="أورادك وتنبيهاتك" hint="كل ورد له وقته ونغمته، وتقدر توقفه مؤقتًا." />
          {awrad.length === 0 ? (
            <Muted style={styles.empty}>مفيش أوراد لسه. أضف واحد من المقترحات تحت أو اكتب واحد بنفسك.</Muted>
          ) : (
            awrad.map((wird) => (
              <View key={wird.id} style={styles.wirdRow}>
                <View style={styles.wirdLeft}>
                  <Text style={styles.editHint} onPress={() => openEdit(wird)}>
                    تعديل
                  </Text>
                  <Switch
                    value={wird.enabled}
                    onValueChange={() => onChange(awrad.map((item) => (item.id === wird.id ? { ...item, enabled: !item.enabled } : item)))}
                    trackColor={{ false: colors.line, true: colors.primary }}
                    thumbColor={colors.white}
                  />
                </View>
                <Pressable style={styles.wirdRight} onPress={() => openEdit(wird)}>
                  <Text style={styles.wirdTitle}>{wird.title}</Text>
                  <Text style={styles.wirdMeta}>
                    {formatClockFromHHMM(wird.time)} • {daysSummary(wird.days)} •{' '}
                    {TONES.find((tone) => tone.id === wird.tone)?.name ?? wird.tone}
                  </Text>
                  {wird.note ? <Text style={styles.wirdNote}>{wird.note}</Text> : null}
                </Pressable>
              </View>
            ))
          )}
          <Button label="أضف ورد جديد" onPress={openNew} style={styles.addButton} />
        </Card>

        {availablePresets.length > 0 ? (
          <Card>
            <SectionTitle title="مقترحات جاهزة" hint="دوس على أي واحد لإضافته، وبعدها عدّل وقته زي ما تحب." />
            <Row style={styles.chips}>
              {availablePresets.map((preset) => (
                <Chip
                  key={preset.title}
                  label={`${preset.title} · ${formatClockFromHHMM(preset.time)}`}
                  onPress={() => addPreset(preset.title, preset.time, preset.note)}
                />
              ))}
            </Row>
          </Card>
        ) : null}

        <Muted style={styles.footerNote}>
          النغمات بتشتغل بنسبة التضخيم اللي اخترتها في الإعدادات ({boost}%).
        </Muted>
      </ScrollView>

      <Modal visible={draft !== null} animationType="slide" transparent onRequestClose={() => setDraft(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{awrad.some((wird) => wird.id === draft?.id) ? 'تعديل الورد' : 'ورد جديد'}</Text>
            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalBody}>
              <Text style={styles.fieldLabel}>الاسم</Text>
              <TextInput
                value={draft?.title ?? ''}
                onChangeText={(text) => setDraft((current) => (current ? { ...current, title: text } : current))}
                placeholder="مثال: أذكار الصباح"
                placeholderTextColor={colors.muted}
                style={styles.input}
                textAlign="right"
              />

              <Text style={styles.fieldLabel}>الوقت (24 ساعة)</Text>
              <TextInput
                value={draft?.time ?? ''}
                onChangeText={(text) =>
                  setDraft((current) => (current ? { ...current, time: normalizeHHMM(text) } : current))
                }
                placeholder="06:30"
                placeholderTextColor={colors.muted}
                keyboardType="numbers-and-punctuation"
                style={[styles.input, styles.inputLatin]}
                textAlign="right"
              />

              <Text style={styles.fieldLabel}>الأيام</Text>
              <Row style={styles.chips}>
                <Chip
                  small
                  label="كل يوم"
                  active={(draft?.days.length ?? 0) === 0}
                  onPress={() => setDraft((current) => (current ? { ...current, days: [] } : current))}
                />
                {WEEKDAYS.map((day) => {
                  const active = (draft?.days ?? []).includes(day.value);
                  return (
                    <Chip
                      key={day.value}
                      small
                      label={day.short}
                      active={active}
                      onPress={() =>
                        setDraft((current) => {
                          if (!current) return current;
                          const days = active
                            ? current.days.filter((value) => value !== day.value)
                            : [...current.days, day.value];
                          return { ...current, days };
                        })
                      }
                    />
                  );
                })}
              </Row>

              <Text style={styles.fieldLabel}>النغمة</Text>
              <Row style={styles.chips}>
                {TONES.map((tone) => (
                  <Chip
                    key={tone.id}
                    small
                    label={tone.name}
                    active={draft?.tone === tone.id}
                    onPress={() => setDraft((current) => (current ? { ...current, tone: tone.id as ToneId } : current))}
                  />
                ))}
              </Row>

              <Text style={styles.fieldLabel}>ملاحظة (اختياري)</Text>
              <TextInput
                value={draft?.note ?? ''}
                onChangeText={(text) => setDraft((current) => (current ? { ...current, note: text } : current))}
                placeholder="مثال: صفحة أو أكثر"
                placeholderTextColor={colors.muted}
                style={styles.input}
                textAlign="right"
              />

              {error ? <Text style={styles.error}>{error}</Text> : null}
            </ScrollView>

            <Row style={styles.modalActions}>
              <Button label="حفظ" onPress={saveDraft} />
              <Button label="إلغاء" variant="ghost" onPress={() => setDraft(null)} />
              {awrad.some((wird) => wird.id === draft?.id) ? (
                <Button label="حذف" variant="danger" onPress={() => draft && removeWird(draft.id)} />
              ) : null}
            </Row>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  empty: {
    marginVertical: spacing.md,
    lineHeight: 20,
  },
  wirdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  wirdLeft: {
    width: 72,
    alignItems: 'flex-start',
    gap: 4,
  },
  editHint: {
    color: colors.primary,
    fontSize: 12,
    fontFamily: fonts.regular,
    textDecorationLine: 'underline',
    writingDirection: 'rtl',
  },
  wirdRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  wirdTitle: {
    color: colors.text,
    fontSize: 16,
    fontFamily: fonts.semibold,
    writingDirection: 'rtl',
  },
  wirdMeta: {
    color: colors.muted,
    fontSize: 12,
    fontFamily: fonts.regular,
    marginTop: 3,
    writingDirection: 'rtl',
  },
  wirdNote: {
    color: colors.primary,
    fontSize: 12,
    fontFamily: fonts.regular,
    marginTop: 2,
    writingDirection: 'rtl',
  },
  addButton: {
    marginTop: spacing.md,
  },
  chips: {
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  footerNote: {
    marginTop: spacing.sm,
    lineHeight: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10,35,27,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    maxHeight: '88%',
  },
  modalTitle: {
    color: colors.text,
    fontSize: 18,
    fontFamily: fonts.heavy,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: spacing.md,
  },
  modalBody: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    color: colors.muted,
    fontSize: 13,
    fontFamily: fonts.regular,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing.md,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.surfaceAlt,
    writingDirection: 'rtl',
  },
  inputLatin: {
    fontSize: 17,
    fontFamily: fonts.regular,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    fontFamily: fonts.regular,
    marginTop: spacing.sm,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  modalActions: {
    justifyContent: 'flex-start',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
