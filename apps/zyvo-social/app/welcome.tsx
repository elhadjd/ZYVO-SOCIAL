import React from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Sparkles, Wand2, Zap } from 'lucide-react-native';
import { Button, Screen } from '../src/components/ui';
import { getDictionary, SUPPORTED_LANGUAGES } from '../src/i18n/translations';
import { useAuthStore } from '../src/store/authStore';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { pickLang } from '../src/utils/formatters';

const WELCOME_HERO = require('../assets/welcome-hero.jpg');
const PRIVACY_URL = 'https://app.zyvoerp.com/privacy-policy';
const TERMS_URL = 'https://www.zyvoerp.com/terms-of-service';

export default function WelcomeScreen() {
  const router = useRouter();
  const { language, setLanguage } = useAuthStore();
  const { colors, isDark } = useTheme();
  const t = getDictionary(language);

  return (
    <Screen scroll>
      {/* Top brand bar + 4-language toggle (PT · EN · FR · ES) */}
      <View style={styles.topRow}>
        <View style={[styles.brandPill, { backgroundColor: isDark ? colors.surfaceElevated : colors.navy }]}>
          <Sparkles size={13} color="#C4BAFF" />
          <Text style={styles.brandText}>ZYVO SOCIAL</Text>
        </View>

        <View style={[styles.langSwitch, { backgroundColor: colors.surfaceSubtle }]}>
          {SUPPORTED_LANGUAGES.map((item) => {
            const active = language === item.code;
            return (
              <Pressable
                key={item.code}
                onPress={() => void setLanguage(item.code)}
                style={[
                  styles.langBtn,
                  active && { backgroundColor: isDark ? colors.accent : colors.navy },
                ]}
              >
                <Text
                  style={[
                    typography.micro,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {item.short}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Editorial photography hero */}
      <View style={[styles.heroCard, !isDark && shadows.floating]}>
        <Image source={WELCOME_HERO} style={styles.heroImage} resizeMode="cover" />
        <View style={styles.heroOverlay} />

        <View style={styles.heroFloatingBadge}>
          <Wand2 size={13} color="#FFFFFF" />
          <Text style={styles.heroBadgeText}>{t.tagline}</Text>
        </View>

        <View style={styles.heroBottomPill}>
          <Zap size={13} color="#5E48FF" />
          <Text style={styles.heroBottomText}>Instagram · Facebook · Google · TikTok</Text>
        </View>
      </View>

      {/* Editorial headline & concise value proposition */}
      <View style={styles.copyBlock}>
        <Text maxFontSizeMultiplier={1.25} style={[typography.display, { color: colors.textPrimary }]}>
          {t.welcome.headline}
        </Text>
        <Text maxFontSizeMultiplier={1.3} style={[typography.bodyLarge, { color: colors.textSecondary }]}>
          {t.welcome.subheadline}
        </Text>
      </View>

      {/* Primary & secondary CTAs */}
      <View style={styles.ctaGroup}>
        <Button
          label={t.welcome.startCta}
          variant="primary"
          icon={<ArrowRight size={17} color={isDark ? '#121216' : '#FFFFFF'} />}
          onPress={() => router.push('/onboarding?step=email')}
        />

        <Pressable
          onPress={() => router.push('/onboarding?step=email&mode=signin')}
          style={({ pressed }) => [
            styles.secondaryLinkBtn,
            { backgroundColor: colors.surfaceSubtle },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text maxFontSizeMultiplier={1.25} style={[typography.button, { color: colors.textPrimary }]}>
            {t.welcome.haveAccount}
          </Text>
        </Pressable>

        <Pressable onPress={() => router.push('/login')} style={styles.passwordFallback}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {t.welcome.passwordLogin}
          </Text>
        </Pressable>

        {/* Apple Guideline 5.1.1(i): Accessible Privacy Policy & Terms of Use before account creation */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14, paddingTop: 4 }}>
          <Pressable onPress={() => void Linking.openURL(PRIVACY_URL)}>
            <Text style={[typography.micro, { color: colors.textMuted, textDecorationLine: 'underline' }]}>
              {pickLang(language, { pt: 'Política de Privacidade', en: 'Privacy Policy', fr: 'Confidentialité', es: 'Privacidad' })}
            </Text>
          </Pressable>
          <Text style={[typography.micro, { color: colors.textMuted }]}>·</Text>
          <Pressable onPress={() => void Linking.openURL(TERMS_URL)}>
            <Text style={[typography.micro, { color: colors.textMuted, textDecorationLine: 'underline' }]}>
              {pickLang(language, { pt: 'Termos de Uso', en: 'Terms of Use', fr: 'Conditions', es: 'Términos de Uso' })}
            </Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  brandText: {
    color: '#FAF9F6',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  langSwitch: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radius.full,
    gap: 2,
  },
  langBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  heroCard: {
    width: '100%',
    height: 315,
    borderRadius: 28,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: spacing.xl,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(18, 18, 22, 0.14)',
  },
  heroFloatingBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(18, 18, 22, 0.76)',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  heroBottomPill: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  heroBottomText: {
    color: '#121216',
    fontSize: 12,
    fontWeight: '700',
  },
  copyBlock: {
    gap: 10,
    marginBottom: spacing.xl,
  },
  ctaGroup: {
    gap: 12,
  },
  secondaryLinkBtn: {
    height: 52,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passwordFallback: {
    alignItems: 'center',
    paddingVertical: 8,
  },
});
