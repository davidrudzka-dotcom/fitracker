import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { SymbolView } from 'expo-symbols';
import { type PropsWithChildren, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';

import { Icons, type IconName } from '@/constants/icons';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** iOS 26 Liquid Glass; older iOS, Android and web draw plain grey buttons. */
const GLASS = isLiquidGlassAvailable();

/** '#RRGGBB' plus opacity as rgba(), for soft tinted backgrounds. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Scrollable screen body that sits correctly under native headers and tab bars. */
export function Screen({ children, contentContainerStyle, ...rest }: ScrollViewProps) {
  const theme = useTheme();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.screen, contentContainerStyle]}
      {...rest}>
      {children}
    </ScrollView>
  );
}

/** A grouped section: flat white (dark: graphite) surface, no border or shadow. */
export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }, style]}>
      {children}
    </View>
  );
}

/** Small grey caption above or inside a section, like iOS list headers. */
export function Caption({ children, style }: PropsWithChildren<{ style?: TextProps['style'] }>) {
  const theme = useTheme();
  return (
    <Text style={[styles.caption, { color: theme.textSecondary }, style]}>{children}</Text>
  );
}

export function Label({
  children,
  secondary,
  size = 16,
  weight = '500',
  rounded,
  style,
  ...rest
}: TextProps & {
  secondary?: boolean;
  size?: number;
  weight?: '400' | '500' | '600' | '700' | '800';
  /** SF Rounded, for numbers and stats. */
  rounded?: boolean;
}) {
  const theme = useTheme();
  return (
    <Text
      {...rest}
      style={[
        {
          color: secondary ? theme.textSecondary : theme.text,
          fontSize: size,
          fontWeight: weight,
          fontFamily: rounded ? Fonts?.rounded : undefined,
        },
        style,
      ]}>
      {children}
    </Text>
  );
}

export function Icon({
  icon,
  size = 20,
  color,
}: {
  icon: IconName;
  size?: number;
  color?: string;
}) {
  const theme = useTheme();
  return (
    <SymbolView
      name={{ ios: icon.sf, android: icon.md, web: icon.md }}
      size={size}
      tintColor={color ?? theme.text}
      weight="semibold"
      style={{ width: size, height: size }}
    />
  );
}

/** Icon on a softly tinted rounded square, used in list rows and card headers. */
export function IconBadge({
  icon,
  color,
  size = 36,
}: {
  icon: IconName;
  color?: string;
  size?: number;
}) {
  const theme = useTheme();
  const c = color ?? theme.tint;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        borderCurve: 'continuous',
        backgroundColor: withAlpha(c, 0.16),
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon icon={icon} size={size * 0.48} color={c} />
    </View>
  );
}

export function SectionTitle({ children, right }: PropsWithChildren<{ right?: ReactNode }>) {
  const theme = useTheme();
  return (
    <View style={styles.sectionTitle}>
      <Text style={[styles.sectionTitleText, { color: theme.text }]}>{children}</Text>
      {right}
    </View>
  );
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  /** primary: filled · secondary: tinted · neutral: grey · danger · plain: text only */
  variant?: 'primary' | 'secondary' | 'neutral' | 'danger' | 'plain';
  size?: 'regular' | 'small';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'regular',
  icon,
  disabled,
  loading,
  style,
}: ButtonProps) {
  const theme = useTheme();
  const { bg, fg } = {
    primary: { bg: theme.tint, fg: theme.tintText },
    secondary: { bg: theme.tintSoft, fg: theme.tint },
    neutral: { bg: theme.backgroundSelected, fg: theme.text },
    danger: { bg: theme.dangerSoft, fg: theme.danger },
    plain: { bg: 'transparent', fg: theme.tint },
  }[variant];
  const small = size === 'small';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        small ? styles.buttonSmall : null,
        {
          backgroundColor: bg,
          opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Icon icon={icon} size={small ? 13 : 16} color={fg} /> : null}
          <Text style={[styles.buttonText, small ? styles.buttonTextSmall : null, { color: fg }]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/** Round button with just an icon, e.g. for ‹ › navigation. */
export function IconButton({
  icon,
  onPress,
  disabled,
  variant = 'neutral',
  size = 40,
  accessibilityLabel,
}: {
  icon: IconName;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'neutral';
  size?: number;
  accessibilityLabel: string;
}) {
  const theme = useTheme();
  const { bg, fg } = {
    primary: { bg: theme.tint, fg: theme.tintText },
    secondary: { bg: theme.tintSoft, fg: theme.tint },
    neutral: { bg: theme.backgroundSelected, fg: theme.text },
  }[variant];
  const glass = GLASS && variant === 'neutral';
  const circle = { width: size, height: size, borderRadius: size / 2 };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => ({
        ...circle,
        backgroundColor: glass ? 'transparent' : bg,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : pressed ? 0.7 : 1,
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}>
      {glass ? (
        <GlassView
          isInteractive
          style={[circle, { position: 'absolute', top: 0, left: 0 }]}
          pointerEvents="none"
        />
      ) : null}
      <Icon icon={icon} size={size * 0.42} color={fg} />
    </Pressable>
  );
}

/** Selectable pill, e.g. for meals, muscles or chart metrics. */
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.tint : theme.backgroundSelected,
          opacity: pressed ? 0.75 : 1,
        },
      ]}>
      <Text
        style={{
          fontSize: 15,
          fontWeight: '500',
          color: selected ? theme.tintText : theme.text,
        }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  style,
  ...rest
}: TextInputProps & { label?: string; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? (
        <Label secondary size={13} weight="600">
          {label}
        </Label>
      ) : null}
      <TextInput
        placeholderTextColor={theme.textSecondary}
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundSelected }]}
        {...rest}
      />
    </View>
  );
}

export function ProgressBar({
  value,
  max,
  color,
  trackColor,
}: {
  value: number;
  max: number;
  color: string;
  trackColor?: string;
}) {
  const theme = useTheme();
  const ratio = max > 0 ? Math.min(value / max, 1) : 0;
  return (
    <View style={[styles.track, { backgroundColor: trackColor ?? theme.backgroundSelected }]}>
      <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

/** Small label above a large rounded number, e.g. "Volumen 4.250 kg". */
export function Stat({
  label,
  value,
  unit,
  color,
  size = 24,
}: {
  label: string;
  value: string;
  unit?: string;
  color?: string;
  size?: number;
}) {
  return (
    <View style={{ gap: 2 }}>
      <Label secondary size={13}>
        {label}
      </Label>
      <Label rounded weight="600" size={size} style={color ? { color } : undefined}>
        {value}
        {unit ? (
          <Label secondary rounded weight="600" size={Math.round(size * 0.55)}>
            {` ${unit}`}
          </Label>
        ) : null}
      </Label>
    </View>
  );
}

export function EmptyState({ title, text, icon }: { title: string; text: string; icon?: IconName }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two }}>
      {icon ? <IconBadge icon={icon} size={52} /> : null}
      <Label weight="600" size={17} style={{ marginTop: icon ? Spacing.one : 0 }}>
        {title}
      </Label>
      <Label secondary size={14} style={{ textAlign: 'center', lineHeight: 20 }}>
        {text}
      </Label>
    </Card>
  );
}

export function Row({
  children,
  onPress,
  onLongPress,
  style,
}: PropsWithChildren<{
  onPress?: () => void;
  onLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
}>) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={!onPress && !onLongPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.55 : 1 }, style]}>
      {children}
    </Pressable>
  );
}

/** Thin line between rows; `inset` lines it up with text after an icon. */
export function Divider({ inset = 0 }: { inset?: number }) {
  const theme = useTheme();
  return (
    <View
      style={{ height: StyleSheet.hairlineWidth, marginLeft: inset, backgroundColor: theme.border }}
    />
  );
}

/** The › at the end of a tappable row. */
export function Chevron() {
  const theme = useTheme();
  return <Icon icon={Icons.forward} size={13} color={theme.textSecondary} />;
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: 14,
    paddingBottom: Spacing.six,
  },
  card: {
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    padding: 16,
    gap: 12,
  },
  caption: {
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  sectionTitle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.three,
    marginBottom: -2,
    paddingHorizontal: Spacing.one,
  },
  sectionTitleText: { fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  button: {
    minHeight: 50,
    borderRadius: Radius.pill,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonSmall: { minHeight: 34, paddingHorizontal: 14, gap: 6 },
  buttonText: { fontSize: 17, fontWeight: '600' },
  buttonTextSmall: { fontSize: 15, fontWeight: '500' },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.pill },
  input: {
    fontSize: 17,
    fontWeight: '400',
    borderRadius: Radius.small,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 50,
  },
  track: { height: 6, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    minHeight: 44,
  },
});
