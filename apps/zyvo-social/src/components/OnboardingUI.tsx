import React, { useRef } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';
import { ArrowLeft, Check } from 'lucide-react-native';
import { radius, shadows, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export function OnboardingProgressHeader({
  step,
  totalSteps,
  onBack,
  rightLabel,
  onRightPress,
}: {
  step: number;
  totalSteps: number;
  onBack?: () => void;
  rightLabel?: string;
  onRightPress?: () => void;
}) {
  const { colors } = useTheme();
  const pct = Math.max(8, Math.min(100, Math.round((step / totalSteps) * 100)));

  return (
    <View style={styles.headerWrap}>
      <View style={styles.headerTopRow}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            style={[styles.circleBtn, { backgroundColor: colors.surface }]}
          >
            <ArrowLeft size={18} color={colors.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.circleSpacer} />
        )}

        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSubtle }]}>
          <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.accent }]} />
        </View>

        {rightLabel && onRightPress ? (
          <Pressable onPress={onRightPress} style={styles.skipBtn}>
            <Text style={[typography.caption, { color: colors.textSecondary, fontWeight: '600' }]}>
              {rightLabel}
            </Text>
          </Pressable>
        ) : (
          <Text style={[typography.micro, { color: colors.textMuted, minWidth: 36, textAlign: 'right' }]}>
            {step}/{totalSteps}
          </Text>
        )}
      </View>
    </View>
  );
}

export function OptionCard({
  title,
  subtitle,
  icon,
  selected,
  onPress,
  badge,
  compact = false,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  selected: boolean;
  onPress: () => void;
  badge?: string;
  compact?: boolean;
}) {
  const { colors, isDark } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.optionCard,
        compact && styles.optionCardCompact,
        {
          backgroundColor: selected ? (isDark ? 'rgba(123, 105, 255, 0.14)' : '#F5F3FF') : colors.surface,
          borderColor: selected ? colors.accent : isDark ? colors.border : 'rgba(18,18,22,0.06)',
          borderWidth: selected ? 1.8 : 1,
        },
        !isDark && !selected && shadows.card,
        pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
      ]}
    >
      {icon ? (
        <View
          style={[
            styles.optionIconWrap,
            {
              backgroundColor: selected ? colors.accent : colors.surfaceSubtle,
            },
          ]}
        >
          {icon}
        </View>
      ) : null}

      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={styles.optionTitleRow}>
          <Text
            style={[
              typography.h3,
              { color: colors.textPrimary, fontWeight: selected ? '700' : '600', flexShrink: 1 },
            ]}
            numberOfLines={2}
          >
            {title}
          </Text>
          {badge ? (
            <View style={[styles.badgePill, { backgroundColor: colors.accentSoft }]}>
              <Text style={[typography.micro, { color: colors.accent }]}>{badge}</Text>
            </View>
          ) : null}
        </View>
        {subtitle ? (
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View
        style={[
          styles.checkCircle,
          {
            backgroundColor: selected ? colors.accent : 'transparent',
            borderColor: selected ? colors.accent : colors.borderStrong,
          },
        ]}
      >
        {selected ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}

export function OtpCodeInput({
  value,
  onChange,
  hasError = false,
}: {
  value: string;
  onChange: (next: string) => void;
  hasError?: boolean;
}) {
  const { colors, isDark } = useTheme();
  const refs = useRef<Array<{ focus?: () => void } | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    // Handle full 6-digit paste or OS autofill
    if (cleaned.length > 1) {
      const sliced = cleaned.slice(0, 6);
      onChange(sliced);
      const nextFocus = Math.min(5, sliced.length);
      refs.current[nextFocus]?.focus?.();
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = cleaned;
    const joined = nextDigits.join('').slice(0, 6);
    onChange(joined);

    if (cleaned && index < 5) {
      refs.current[index + 1]?.focus?.();
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus?.();
    }
  };

  return (
    <View style={styles.otpRow}>
      {digits.map((digit, index) => {
        const filled = digit !== '';
        return (
          <TextInput
            key={index}
            ref={(el) => {
              refs.current[index] = el;
            }}
            value={digit}
            onChangeText={(txt) => handleDigitChange(index, txt)}
            onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
            keyboardType="number-pad"
            maxLength={index === 0 ? 6 : 1}
            textContentType="oneTimeCode"
            autoComplete={index === 0 ? 'sms-otp' : 'off'}
            selectTextOnFocus
            style={[
              styles.otpBox,
              {
                backgroundColor: colors.surface,
                color: colors.textPrimary,
                borderColor: hasError
                  ? colors.danger
                  : filled
                    ? colors.accent
                    : isDark
                      ? colors.borderStrong
                      : 'rgba(18,18,22,0.12)',
              },
              !isDark && shadows.card,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as unknown as ViewStyle),
            ]}
          />
        );
      })}
    </View>
  );
}

export function formatFriendlyDate(
  iso: string | null | undefined,
  lang: 'pt' | 'en' | 'fr' | 'es' = 'pt'
): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const localeMap: Record<'pt' | 'en' | 'fr' | 'es', string> = {
    pt: 'pt-PT',
    en: 'en-US',
    fr: 'fr-FR',
    es: 'es-ES',
  };
  try {
    return d.toLocaleDateString(localeMap[lang] ?? 'en-US', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 16).replace('T', ' · ');
  }
}

const styles = StyleSheet.create({
  headerWrap: {
    marginBottom: spacing.lg,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleSpacer: {
    width: 40,
    height: 40,
  },
  progressTrack: {
    flex: 1,
    height: 5,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  skipBtn: {
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
  },
  optionCardCompact: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  optionIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpBox: {
    flex: 1,
    width: 0,
    minWidth: 0,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1.8,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    paddingHorizontal: 0,
  },
});
