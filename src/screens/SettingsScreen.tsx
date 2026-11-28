import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  ASR_MADHABS,
  BOOST_OPTIONS,
  CITIES,
  LEAD_OPTIONS,
  METHODS,
  TONES,
  WAKE_CHALLENGES,
  WAKE_REPEAT_OPTIONS,
} from '../constants';
import type { PermissionState } from '../lib/notifications';
import type { AsrMadhab, Boost, MethodId, Settings, ToneId, WakeChallengeId, WakeSettings } from '../types';
import { colors, fonts, gold, radius, spacing } from '../theme';
import { Button, Card, Chip, ChipCell, ChipGrid, Label, Muted, Row, SectionTitle } from '../components/ui';
import { Khatam } from '../components/ornaments';

type Props = {
  settings: Settings;
  permission: PermissionState;
  scheduledCount: number;
  syncMessage: string | null;
  onUpdate: (patch: Partial<Settings>) => void;
  onRequestPermission: () => void;
  onOpenExactAlarms: () => void;
  onOpenAppSettings: () => void;
  onReschedule: () => void;
  onPreview: (tone: ToneId) => void;
  onTestWake: () => void;
};

export function SettingsScreen({
  settings,
  permission,
  scheduledCount,
  syncMessage,
  onUpdate,
  onRequestPermission,
  onOpenExactAlarms,
  onOpenAppSettings,
  onReschedule,
  onPreview,
  onTestWake,
}: Props) {
  const [latText, setLatText] = useState(settings.customPlace ? String(settings.customPlace.lat) : '');
  const [lonText, setLonText] = useState(settings.customPlace ? String(settings.customPlace.lon) : '');
  const [placeError, setPlaceError] = useState<string | null>(null);

  function applyCustomPlace() {
    const lat = Number(latText.replace(',', '.'));
    const lon = Number(lonText.replace(',', '.'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      setPlaceError('الإحداثيات مش صحيحة. اكتب خط العرض بين -90 و90، وخط الطول بين -180 و180.');
      return;
    }
    setPlaceError(null);
    onUpdate({ customPlace: { lat, lon } });
  }

  function updateWake(patch: Partial<WakeSettings>) {
    onUpdate({ wake: { ...settings.wake, ...patch } });
  }

  function toggleChallenge(id: WakeChallengeId) {
    const current = settings.wake.challenges;
    if (current.includes(id)) {
      if (current.length === 1) return; // لازم يفضل تحدي واحد على الأقل
      updateWake({ challenges: current.filter((item) => item !== id) });
    } else {
      updateWake({ challenges: [...current, id] });
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Card>
        <SectionTitle title="منبّه الصحيان" hint="التنبيه بيفضل يتكرر لحد ما تحل تحدي يثبت إنك صاحي." />
        <Row>
          <Label>شغّل تحدي الصحيان</Label>
          <Switch
            value={settings.wake.enabled}
            onValueChange={(value) => updateWake({ enabled: value })}
            trackColor={{ false: colors.line, true: colors.primary }}
            thumbColor={colors.white}
          />
        </Row>
        {settings.wake.enabled ? (
          <>
            <Muted style={styles.blockNote}>يشتغل على</Muted>
            <Row style={styles.chips}>
              <Chip small label="الفجر بس" active={settings.wake.scope === 'fajr'} onPress={() => updateWake({ scope: 'fajr' })} />
              <Chip small label="كل الصلوات" active={settings.wake.scope === 'all'} onPress={() => updateWake({ scope: 'all' })} />
            </Row>

            <Muted style={styles.blockNote}>التحديات (التطبيق بيختار واحد منهم عشوائي كل مرة)</Muted>
            <Row style={styles.chips}>
              {WAKE_CHALLENGES.map((item) => (
                <Chip
                  key={item.id}
                  small
                  label={item.name}
                  active={settings.wake.challenges.includes(item.id)}
                  onPress={() => toggleChallenge(item.id)}
                />
              ))}
            </Row>

            <Muted style={styles.blockNote}>يرجع يرن كل</Muted>
            <Row style={styles.chips}>
              {WAKE_REPEAT_OPTIONS.map((minutes) => (
                <Chip
                  key={minutes}
                  small
                  label={`${minutes} دقايق`}
                  active={settings.wake.repeatMinutes === minutes}
                  onPress={() => updateWake({ repeatMinutes: minutes })}
                />
              ))}
            </Row>

            <Button label="جرّب التحدي الآن" variant="outline" onPress={onTestWake} style={styles.wakeTest} />
            <Muted style={styles.blockNote}>
              التكرار بيكمّل نص ساعة بعد تنبيه الصلاة، أو لحد الشروق في الفجر. لو فتحت التطبيق في الوقت ده التحدي بيظهر
              لوحده. لو مش قادر تحله، زر التخطّي بيظهر بعد ٤٥ ثانية.
            </Muted>
          </>
        ) : null}
      </Card>

      <Card>
        <SectionTitle title="المكان" hint="المواعيد بتتحسب على الجهاز من الإحداثيات دي." />
        <Row style={styles.chips}>
          {CITIES.map((city) => (
            <Chip
              key={city.id}
              small
              label={city.name}
              active={settings.customPlace === null && settings.cityId === city.id}
              onPress={() => onUpdate({ cityId: city.id, customPlace: null })}
            />
          ))}
        </Row>

        <Muted style={styles.blockNote}>
          {settings.customPlace
            ? `موقع مخصص: ${settings.customPlace.lat.toFixed(4)}، ${settings.customPlace.lon.toFixed(4)}`
            : 'أو اكتب إحداثيات مكان تاني:'}
        </Muted>
        <Row style={styles.inlineInputs}>
          <TextInput
            value={latText}
            onChangeText={setLatText}
            placeholder="خط العرض"
            placeholderTextColor={colors.muted}
            keyboardType="numbers-and-punctuation"
            style={[styles.input, styles.inputHalf]}
          />
          <TextInput
            value={lonText}
            onChangeText={setLonText}
            placeholder="خط الطول"
            placeholderTextColor={colors.muted}
            keyboardType="numbers-and-punctuation"
            style={[styles.input, styles.inputHalf]}
          />
        </Row>
        <Row style={styles.inlineInputs}>
          <Button label="استخدم الموقع المخصص" variant="outline" onPress={applyCustomPlace} />
          {settings.customPlace ? (
            <Button
              label="ارجع للمدن"
              variant="ghost"
              onPress={() => {
                setLatText('');
                setLonText('');
                onUpdate({ customPlace: null });
              }}
            />
          ) : null}
        </Row>
        {placeError ? <Text style={styles.error}>{placeError}</Text> : null}
      </Card>

      <Card>
        <SectionTitle title="طريقة الحساب" hint="الافتراضي هو طريقة الهيئة المصرية العامة للمساحة." />
        {METHODS.map((method) => {
          const active = settings.method === method.id;
          return (
            <Pressable
              key={method.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => onUpdate({ method: method.id as MethodId })}
              style={styles.optionRow}
            >
              <Khatam size={18} color={active ? gold : colors.line} filled={active} borderWidth={1.5} />
              <Text style={[styles.optionText, active && styles.optionRowActive]}>
                {method.name}
                {method.note ? ` — ${method.note}` : ''}
              </Text>
            </Pressable>
          );
        })}

        <Muted style={styles.blockNote}>مذهب العصر</Muted>
        <Row style={styles.chips}>
          {ASR_MADHABS.map((madhab) => (
            <Chip
              key={madhab.id}
              small
              label={madhab.name}
              active={settings.asrMadhab === madhab.id}
              onPress={() => onUpdate({ asrMadhab: madhab.id as AsrMadhab })}
            />
          ))}
        </Row>
      </Card>

      <Card>
        <SectionTitle title="وقت التنبيه" hint="قبل الأذان بكام دقيقة يوصلك التنبيه؟" />
        <Row style={styles.chips}>
          {LEAD_OPTIONS.map((minutes) => (
            <Chip
              key={minutes}
              small
              label={minutes === 0 ? 'عند الأذان' : `قبلها ${minutes} د`}
              active={settings.leadMinutes === minutes}
              onPress={() => onUpdate({ leadMinutes: minutes })}
            />
          ))}
        </Row>
        <Muted style={styles.blockNote}>
          التطبيق بيجدول التنبيهات {settings.scheduleDays} أيام قدام في كل مرة، وبيجددها كل ما تفتح
          التطبيق. لو سبت الموبايل من غير ما تفتح التطبيق أكتر من كده، افتحه مرة عشان يكمّل الجدولة.
        </Muted>
      </Card>

      <Card>
        <SectionTitle title="النغمة والتضخيم" hint="كل تنبيه بيستخدم النغمة المختارة بمستوى الصوت المختار." />

        <Muted style={styles.blockNote}>نغمة الصلوات</Muted>
        <ChipGrid>
          {TONES.map((tone) => (
            <ChipCell key={tone.id}>
              <Chip
                block
                label={tone.name}
                active={settings.prayerTone === tone.id}
                onPress={() => {
                  onUpdate({ prayerTone: tone.id as ToneId });
                  onPreview(tone.id as ToneId);
                }}
              />
            </ChipCell>
          ))}
        </ChipGrid>

        <Muted style={styles.blockNote}>نغمة السنن الرواتب</Muted>
        <ChipGrid>
          {TONES.map((tone) => (
            <ChipCell key={tone.id}>
              <Chip
                block
                label={tone.name}
                active={settings.rawatibTone === tone.id}
                onPress={() => {
                  onUpdate({ rawatibTone: tone.id as ToneId });
                  onPreview(tone.id as ToneId);
                }}
              />
            </ChipCell>
          ))}
        </ChipGrid>

        <Muted style={styles.blockNote}>قوة صوت التنبيه</Muted>
        <ChipGrid>
          {BOOST_OPTIONS.map((option) => (
            <ChipCell key={option.value} wide>
              <Chip
                block
                label={`${option.name} — ${option.note}`}
                active={settings.boost === option.value}
                onPress={() => {
                  onUpdate({ boost: option.value as Boost });
                  onPreview(settings.prayerTone);
                }}
              />
            </ChipCell>
          ))}
        </ChipGrid>
        <Button label="اسمع النغمة الحالية" variant="outline" onPress={() => onPreview(settings.prayerTone)} />
        <Muted style={styles.warning}>
          التضخيم متطبّع جوه ملف الصوت نفسه، لأن أندرويد مش بيسمح للتطبيق يعدّي ١٠٠٪ من مستوى
          الصوت. يعني النغمة بتوصل أعلى، لكن أقصى صوت بيفضل محدود بمستوى صوت الموبايل نفسه. عند
          ٣٠٠٪ بيحصل تشبّع (الصوت بيبقى أعلى وأثقل وممكن يتلوّع شوية). ابدأ بـ ٢٠٠٪ وارفع لو محتاج،
          وخلي بالك من ودنك.
        </Muted>
      </Card>

      <Card>
        <SectionTitle title="الأذونات والجدولة" hint="أندرويد محتاج إذنين: الإشعارات، والمنبهات الدقيقة." />
        <Muted style={styles.blockNote}>
          الإشعارات: {permission === 'granted' ? 'مسموحة' : permission === 'denied' ? 'مرفوضة' : 'لسه مش مطلوبة'}
          {'  •  '}التنبيهات المجدولة الآن: {scheduledCount}
        </Muted>
        <ChipGrid>
          <ChipCell>
            <Button label="اسمح بالإشعارات" variant="outline" onPress={onRequestPermission} />
          </ChipCell>
          <ChipCell>
            <Button label="المنبهات الدقيقة" variant="outline" onPress={onOpenExactAlarms} />
          </ChipCell>
          <ChipCell>
            <Button label="إعدادات التطبيق" variant="ghost" onPress={onOpenAppSettings} />
          </ChipCell>
          <ChipCell>
            <Button label="أعد الجدولة الآن" onPress={onReschedule} />
          </ChipCell>
        </ChipGrid>
        {syncMessage ? <Muted style={styles.blockNote}>{syncMessage}</Muted> : null}
        <Muted style={styles.warning}>
          من إعدادات التطبيق في أندرويد: خلّي «المنبهات والتذكيرات» مسموحة، وشيل التطبيق من تحسين
          البطارية، عشان التنبيه ميوصلكش متأخر وهو مقفول.
        </Muted>
      </Card>

      <Card>
        <SectionTitle title="عن التطبيق" />
        <Muted style={styles.about}>
          صلواتي — تطبيق تنبيهات صلاة وأوراد، كل حاجة فيه بتشتغل على الجهاز بدون إنترنت: المواعيد
          بتتحسب محليًا، والأوراد والإعدادات محفوظة على الموبايل. المواعيد تقديرية، والأفضل تتأكد من
          مسجدك أو التقويم المحلي في أول أسبوع.
        </Muted>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  chips: {
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: spacing.sm,
  },
  blockNote: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    lineHeight: 19,
  },
  inlineInputs: {
    justifyContent: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.surfaceAlt,
  },
  inputHalf: {
    flex: 1,
    minWidth: 0,
  },
  optionRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  optionText: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontFamily: fonts.regular,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  optionRowActive: {
    color: colors.primary,
    fontFamily: fonts.bold,
  },
  warning: {
    marginTop: spacing.md,
    lineHeight: 20,
    color: colors.muted,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    fontFamily: fonts.regular,
    marginTop: spacing.sm,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  about: {
    lineHeight: 21,
  },
  wakeTest: {
    marginTop: spacing.md,
  },
});
