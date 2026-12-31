import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, RefreshCw, Trash2 } from 'lucide-react-native';
import { radius, shadows, spacing, typography, type TypographyVariant } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export function RefreshIconButton({
  refreshing = false,
  onPress,
}: {
  refreshing?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={refreshing}
      accessibilityLabel="Atualizar"
      style={({ pressed }) => ({
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed || refreshing ? 0.65 : 1,
        ...shadows.card,
      })}
    >
      {refreshing ? (
        <ActivityIndicator size="small" color={colors.accent} />
      ) : (
        <RefreshCw size={16} color={colors.accent} />
      )}
    </Pressable>
  );
}

export function AppText({
  variant = 'body',
  tone = 'primary',
  align,
  style,
  maxFontSizeMultiplier = 1.35,
  ...props
}: React.ComponentProps<typeof Text> & {
  variant?: TypographyVariant;
  tone?: 'primary' | 'secondary' | 'muted' | 'accent' | 'danger' | 'success' | 'onDark';
  align?: 'left' | 'center' | 'right';
}) {
  const { colors } = useTheme();
  const colorMap = {
    primary: colors.textPrimary,
    secondary: colors.textSecondary,
    muted: colors.textMuted,
    accent: colors.accent,
    danger: colors.danger,
    success: colors.success,
    onDark: colors.textOnDark,
  };

  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[typography[variant], { color: colorMap[tone] }, align ? { textAlign: align } : null, style]}
      {...props}
    />
  );
}

export function Screen({
  children,
  scroll = true,
  noPadding = false,
  refreshing = false,
  onRefresh,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  noPadding?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0);
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 16 : 12);

  if (!scroll) {
    return (
      <View
        style={[
          styles.safe,
          {
            backgroundColor: colors.background,
            paddingTop: topInset,
            paddingBottom: bottomInset,
          },
        ]}
      >
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.fill, { backgroundColor: colors.background }]}>{children}</View>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.safe,
        {
          backgroundColor: colors.background,
          paddingTop: topInset,
        },
      ]}
    >
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={[styles.scroll, { backgroundColor: colors.background }]}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: (noPadding ? 0 : 108) + bottomInset },
            noPadding && { paddingHorizontal: 0, paddingTop: 0 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.accent}
                colors={[colors.accent]}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

export function PageHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.pageHeader}>
      <View style={styles.pageHeaderLeft}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            style={[styles.backBtn, { backgroundColor: colors.surface }]}
          >
            <ArrowLeft size={18} color={colors.textPrimary} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text
            maxFontSizeMultiplier={1.25}
            style={[typography.pageTitle, { color: colors.textPrimary, fontSize: 22, lineHeight: 28 }]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              maxFontSizeMultiplier={1.3}
              style={[typography.secondary, { color: colors.textSecondary, marginTop: 2 }]}
              numberOfLines={2}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

export function Card({
  children,
  style,
  elevated = true,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
}) {
  const { colors, isDark } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isDark ? colors.border : 'transparent',
          borderWidth: isDark ? 1 : 0,
        },
        elevated && !isDark && shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionTitle({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text maxFontSizeMultiplier={1.25} style={[typography.sectionTitle, { color: colors.textPrimary }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text maxFontSizeMultiplier={1.3} style={[typography.secondary, { color: colors.textSecondary, marginTop: 2 }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text maxFontSizeMultiplier={1.2} style={[typography.label, { color: colors.accent, fontWeight: '600' }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'spark' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
}) {
  const { colors, isDark } = useTheme();
  const isDisabled = disabled || loading;

  const variantStyle: ViewStyle = {
    primary: { backgroundColor: isDark ? '#FAF9F6' : colors.navy },
    spark: { backgroundColor: colors.accent },
    secondary: { backgroundColor: colors.surfaceSubtle },
    outline: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
    danger: { backgroundColor: colors.dangerBg },
    ghost: { backgroundColor: 'transparent' },
  }[variant];

  const labelColor = {
    primary: isDark ? '#121216' : '#FFFFFF',
    spark: '#FFFFFF',
    secondary: colors.textPrimary,
    outline: colors.textPrimary,
    danger: colors.danger,
    ghost: colors.accent,
  }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' && styles.buttonSm,
        variantStyle,
        isDisabled && styles.buttonDisabled,
        pressed && !isDisabled && { opacity: 0.86, transform: [{ scale: 0.985 }] },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={labelColor} size="small" />
      ) : (
        <View style={styles.buttonInner}>
          {icon}
          <Text
            maxFontSizeMultiplier={1.25}
            numberOfLines={1}
            style={[size === 'sm' ? typography.buttonSm : typography.button, { color: labelColor }]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function Input({
  label,
  labelRight,
  error,
  ...props
}: TextInputProps & { label?: string; labelRight?: React.ReactNode; error?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.inputGroup}>
      {label || labelRight ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          {label ? (
            <Text maxFontSizeMultiplier={1.25} style={[typography.label, { color: colors.textSecondary, flexShrink: 1 }]}>
              {label}
            </Text>
          ) : (
            <View />
          )}
          {labelRight ?? null}
        </View>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        maxFontSizeMultiplier={1.35}
        style={[
          styles.input,
          typography.input,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: error ? colors.danger : 'transparent',
            borderWidth: error ? 1 : 0,
            color: colors.textPrimary,
          },
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as unknown as ViewStyle),
          props.multiline && styles.inputMultiline,
        ]}
        {...props}
      />
      {error ? (
        <Text maxFontSizeMultiplier={1.25} style={[typography.caption, { color: colors.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const { colors, isDark } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? (isDark ? colors.accent : colors.navy) : colors.surfaceSubtle,
        },
        pressed && { opacity: 0.82 },
      ]}
    >
      <Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        style={[
          typography.label,
          {
            color: selected ? '#FFFFFF' : colors.textSecondary,
            fontWeight: selected ? '600' : '500',
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function StatusBadge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent' | 'coral';
}) {
  const { colors } = useTheme();
  const palette = {
    success: { bg: colors.successBg, fg: colors.success },
    warning: { bg: colors.warningBg, fg: colors.warning },
    danger: { bg: colors.dangerBg, fg: colors.danger },
    info: { bg: colors.infoBg, fg: colors.info },
    accent: { bg: colors.accentSoft, fg: colors.accent },
    coral: { bg: colors.coralSoft, fg: colors.coral },
    neutral: { bg: colors.surfaceSubtle, fg: colors.textSecondary },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[typography.badge, { color: palette.fg }]}>
        {label}
      </Text>
    </View>
  );
}

export function StateView({
  kind,
  title,
  message,
  actionLabel,
  onAction,
}: {
  kind: 'loading' | 'empty' | 'error' | 'unavailable';
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Card style={styles.stateCard}>
      {kind === 'loading' ? <ActivityIndicator size="large" color={colors.accent} /> : null}
      {title ? (
        <Text maxFontSizeMultiplier={1.25} style={[typography.cardTitle, { color: colors.textPrimary, textAlign: 'center' }]}>
          {title}
        </Text>
      ) : null}
      {message ? (
        <Text maxFontSizeMultiplier={1.3} style={[typography.secondary, { color: colors.textSecondary, textAlign: 'center' }]}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.sm, width: '100%' }}>
          <Button label={actionLabel} onPress={onAction} variant={kind === 'unavailable' ? 'secondary' : 'primary'} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 108,
    gap: spacing.lg,
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingBottom: spacing.xs,
  },
  pageHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  button: {
    minHeight: 48,
    borderRadius: radius.full,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSm: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  buttonDisabled: { opacity: 0.45 },
  inputGroup: { gap: 6 },
  input: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
  },
  inputMultiline: { minHeight: 96, textAlignVertical: 'top' },
  chip: {
    minHeight: 34,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    justifyContent: 'center',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  stateCard: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(9, 9, 15, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.floating,
  },
  modalIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    marginTop: spacing.xs,
  },
});

export function ConfirmDeleteModal({
  visible,
  title,
  message,
  confirmLabel = 'Eliminar',
  cancelLabel = 'Cancelar',
  loading = false,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top + 16, Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) + 16 : 24);
  const bottomPad = Math.max(insets.bottom + 16, 24);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!loading) onCancel();
      }}
    >
      <Pressable
        style={[styles.modalBackdrop, { paddingTop: topPad, paddingBottom: bottomPad }]}
        onPress={() => {
          if (!loading) onCancel();
        }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.modalCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.modalIconCircle, { backgroundColor: colors.dangerBg }]}>
            <Trash2 size={22} color={colors.danger} />
          </View>
          <View style={{ gap: 6, alignItems: 'center' }}>
            <Text
              maxFontSizeMultiplier={1.25}
              style={[typography.h3, { color: colors.textPrimary, textAlign: 'center' }]}
            >
              {title}
            </Text>
            {message ? (
              <Text
                maxFontSizeMultiplier={1.25}
                style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}
              >
                {message}
              </Text>
            ) : null}
          </View>
          <View style={styles.modalActions}>
            <View style={{ flex: 1 }}>
              <Button
                label={cancelLabel}
                variant="secondary"
                size="sm"
                disabled={loading}
                onPress={onCancel}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                label={confirmLabel}
                variant="danger"
                size="sm"
                loading={loading}
                onPress={onConfirm}
              />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
