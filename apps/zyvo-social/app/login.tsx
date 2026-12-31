import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StatusBar as RNStatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';
import { ApiError } from '../src/api/client';
import { Button, Chip, Input } from '../src/components/ui';
import { getDictionary } from '../src/i18n/translations';
import { useAuthStore } from '../src/store/authStore';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';

export default function LoginScreen() {
  const { login, language, setLanguage, sessionExpired } = useAuthStore();
  const { colors } = useTheme();
  const t = getDictionary(language);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      setError(t.login.errorFallback);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.login.errorFallback);
    } finally {
      setSubmitting(false);
    }
  };

  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0);
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 16 : 12);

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
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.topRow}>
          <View style={[styles.brandPill, { backgroundColor: colors.navy }]}>
            <Sparkles size={15} color="#FFFFFF" />
            <Text style={styles.brandPillText}>ZYVO SOCIAL</Text>
          </View>
          <View style={styles.langRow}>
            <Chip label="EN" selected={language === 'en'} onPress={() => void setLanguage('en')} />
            <Chip label="PT" selected={language === 'pt'} onPress={() => void setLanguage('pt')} />
          </View>
        </View>

        <View style={styles.heroCopy}>
          <Text style={[typography.display, { color: colors.textPrimary }]}>
            {language === 'pt'
              ? 'Marketing com IA.\nSem esforço.'
              : 'AI Marketing.\nEffortlessly done.'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {language === 'pt'
              ? 'Crie uma vez. A IA adapta para Instagram, Facebook, Google e TikTok usando os dados da sua empresa.'
              : 'Create once. AI adapts for Instagram, Facebook, Google, and TikTok using your real business data.'}
          </Text>
        </View>

        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <Text style={[typography.h2, { color: colors.textPrimary }]}>{t.login.title}</Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: -8 }]}>
            {t.login.subtitle}
          </Text>

          {sessionExpired ? (
            <View style={[styles.banner, { backgroundColor: colors.warningBg }]}>
              <Text style={[typography.caption, { color: colors.warning }]}>{t.login.expiredNotice}</Text>
            </View>
          ) : null}

          {error ? (
            <View style={[styles.banner, { backgroundColor: colors.dangerBg }]}>
              <Text style={[typography.caption, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          <Input
            label={t.login.email}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            placeholder="nome@empresa.com"
          />

          <Input
            label={t.login.password}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            placeholder="••••••••"
          />

          <Button
            label={submitting ? t.login.signingIn : t.login.submit}
            loading={submitting}
            onPress={() => void handleSubmit()}
          />
        </View>

        <Text style={[typography.micro, { color: colors.textMuted, textAlign: 'center' }]}>
          {language === 'pt'
            ? 'Integrado com ZYVO Comercial · Sessão encriptada'
            : 'Powered by ZYVO Commercial · Encrypted session'}
        </Text>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    padding: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  brandPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  langRow: {
    flexDirection: 'row',
    gap: 6,
  },
  heroCopy: {
    gap: spacing.sm,
    marginVertical: spacing.md,
  },
  sheet: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    ...shadows.floating,
  },
  banner: {
    padding: spacing.md,
    borderRadius: radius.md,
  },
});
