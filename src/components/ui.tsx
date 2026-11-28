import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { colors, fonts, gold, radius, spacing } from '../theme';
import { Khatam } from './ornaments';

export function Card({
  children,
  style,
  tone = 'surface',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'surface' | 'primary' | 'accent';
}) {
  return (
    <View
      style={[
        styles.card,
        tone === 'primary' && styles.cardPrimary,
        tone === 'accent' && styles.cardAccent,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.sectionTitle}>
      <View style={styles.sectionTitleRow}>
        <Khatam size={16} color={gold} filled />
        <Text style={styles.sectionTitleText}>{title}</Text>
      </View>
      {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
    </View>
  );
}

export function Row({
  children,
  style,
  align = 'center',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  align?: 'center' | 'flex-start';
}) {
  return <View style={[styles.row, { alignItems: align === 'center' ? 'center' : 'flex-start' }, style]}>{children}</View>;
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

export function Chip({
  label,
  active,
  onPress,
  small,
  block,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  small?: boolean;
  block?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(active) }}
      style={({ pressed }) => [
        styles.chip,
        small && styles.chipSmall,
        block && styles.chipBlock,
        active && styles.chipActive,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.chipText, small && styles.chipTextSmall, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

/** شبكة أزرار اختيار بعمودين، أسهل في القراءة من صف طويل يتكسّر. */
export function ChipGrid({ children }: { children: ReactNode }) {
  return <View style={styles.chipGrid}>{children}</View>;
}

export function ChipCell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <View style={[styles.chipCell, wide && styles.chipCellWide]}>{children}</View>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'outline' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'outline' && styles.buttonOutline,
        variant === 'ghost' && styles.buttonGhost,
        variant === 'danger' && styles.buttonDanger,
        disabled && styles.buttonDisabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          variant === 'primary' && styles.buttonTextPrimary,
          variant === 'danger' && styles.buttonTextPrimary,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.line,
  },
  cardPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  cardAccent: {
    backgroundColor: colors.accentSoft,
    borderColor: '#EADFC4',
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitleText: {
    color: colors.text,
    fontSize: 17,
    fontFamily: fonts.bold,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  sectionHint: {
    color: colors.muted,
    fontSize: 12,
    fontFamily: fonts.regular,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2,
  },
  row: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
  },
  label: {
    color: colors.text,
    fontSize: 15,
    fontFamily: fonts.regular,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
    fontFamily: fonts.regular,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    marginLeft: spacing.sm,
    marginBottom: spacing.sm,
  },
  chipSmall: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipBlock: {
    flexGrow: 1,
    alignItems: 'center',
    marginLeft: 0,
    marginBottom: 0,
  },
  chipGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chipCell: {
    width: '47.5%',
  },
  chipCellWide: {
    width: '100%',
  },
  chipText: {
    color: colors.text,
    fontSize: 14,
    fontFamily: fonts.regular,
    writingDirection: 'rtl',
  },
  chipTextSmall: {
    fontSize: 12,
    fontFamily: fonts.regular,
  },
  chipTextActive: {
    color: colors.white,
    fontFamily: fonts.bold,
  },
  button: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: {
    backgroundColor: colors.primary,
  },
  buttonOutline: {
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: 'transparent',
  },
  buttonGhost: {
    backgroundColor: colors.surfaceAlt,
  },
  buttonDanger: {
    backgroundColor: colors.danger,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    color: colors.primary,
    fontSize: 15,
    fontFamily: fonts.bold,
    writingDirection: 'rtl',
  },
  buttonTextPrimary: {
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  divider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: spacing.sm,
  },
});
