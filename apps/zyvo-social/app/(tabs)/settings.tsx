import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChevronRight,
  History,
  Image as ImageIcon,
  Link2,
  LogOut,
  Palette,
  Store,
  Video,
  Wallet,
  Zap,
} from 'lucide-react-native';
import { Button, Card, Chip, PageHeader, Screen } from '../../src/components/ui';
import { getDictionary, SUPPORTED_LANGUAGES } from '../../src/i18n/translations';
import { useAuthStore, type ThemeMode } from '../../src/store/authStore';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';
import { pickLang } from '../../src/utils/formatters';

export default function AccountSettingsScreen() {
  const router = useRouter();
  const { user, company, language, setLanguage, themeMode, setThemeMode, logout } = useAuthStore();
  const { colors } = useTheme();
  const t = getDictionary(language);

  const themes: Array<{ key: ThemeMode; label: string }> = [
    { key: 'system', label: t.settings.themes.system },
    { key: 'light', label: t.settings.themes.light },
    { key: 'dark', label: t.settings.themes.dark },
  ];

  const initial = (company?.name || user?.name || 'Z').charAt(0).toUpperCase();

  const sections = [
    {
      title: pickLang(language, { pt: 'Assinatura & Negócio', en: 'Subscription & Business', fr: 'Abonnement & Entreprise', es: 'Suscripción y Negocio' }),
      items: [
        {
          label: pickLang(language, { pt: 'Minha Assinatura Diária', en: 'My Subscription', fr: 'Mon Abonnement', es: 'Mi Suscripción' }),
          sub: pickLang(language, {
            pt: 'Publicações diárias automáticas a partir de $1/dia',
            en: 'Automatic daily social publishing from $1/day',
            fr: 'Publications quotidiennes automatiques dès 1$/jour',
            es: 'Publicaciones diarias automáticas desde $1/día',
          }),
          icon: Zap,
          color: colors.accent,
          route: '/subscription' as const,
        },
        {
          label: t.settings.walletCredits,
          sub: pickLang(language, { pt: 'Saldo comercial e histórico', en: 'Commercial balance & ledger', fr: 'Solde commercial et historique', es: 'Saldo comercial e historial' }),
          icon: Wallet,
          color: colors.info,
          route: '/wallet' as const,
        },
        {
          label: t.settings.brandSettings,
          sub: pickLang(language, { pt: 'Identidade, tom e privacidade', en: 'Brand voice, tone & privacy', fr: 'Identité, ton et confidentialité', es: 'Identidad, tono y privacidad' }),
          icon: Palette,
          color: colors.coral,
          route: '/brand-settings' as const,
        },
        {
          label: pickLang(language, { pt: 'Perfil Marketplace', en: 'Marketplace Profile', fr: 'Profil Marketplace', es: 'Perfil Marketplace' }),
          sub: pickLang(language, { pt: 'Perfil público, horários e catálogo', en: 'Public profile, hours & catalog', fr: 'Profil public, horaires et catalogue', es: 'Perfil público, horarios y catálogo' }),
          icon: Store,
          color: colors.success,
          route: '/marketplace-onboarding' as const,
        },
      ],
    },
    {
      title: pickLang(language, { pt: 'Canais & Automação', en: 'Channels & Automation', fr: 'Réseaux & Automatisation', es: 'Canales y Automatización' }),
      items: [
        {
          label: 'AI Engagement & Auto Replies',
          sub: pickLang(language, {
            pt: 'Respostas IA no Facebook, Instagram e Google Reviews',
            en: 'AI replies for Facebook, Instagram & Google Reviews',
            fr: 'Réponses IA Facebook, Instagram et avis Google',
            es: 'Respuestas IA en Facebook, Instagram y Google Reviews',
          }),
          icon: Zap,
          color: colors.accent,
          route: '/engagement' as const,
        },
        {
          label: t.settings.socialAccounts,
          sub: pickLang(language, { pt: 'Google, Facebook, Instagram e TikTok', en: 'Google, Facebook, Instagram & TikTok', fr: 'Google, Facebook, Instagram et TikTok', es: 'Google, Facebook, Instagram y TikTok' }),
          icon: Link2,
          color: colors.info,
          route: '/(tabs)/accounts' as const,
        },
        {
          label: t.settings.autopilot,
          sub: pickLang(language, { pt: 'Publicação automática e aprovações', en: 'Automatic publishing & approvals', fr: 'Publication auto et validations', es: 'Publicación automática y aprobaciones' }),
          icon: Zap,
          color: colors.warning,
          route: '/autopilot' as const,
        },
      ],
    },
    {
      title: pickLang(language, { pt: 'Estúdios & Histórico', en: 'Studios & History', fr: 'Studios & Historique', es: 'Estudios e Historial' }),
      items: [
        {
          label: t.settings.imageStudio,
          sub: pickLang(language, { pt: 'Criar imagens promocionais IA', en: 'Generate AI visuals', fr: 'Créer des visuels IA', es: 'Crear imágenes con IA' }),
          icon: ImageIcon,
          color: colors.accent,
          route: '/image-studio' as const,
        },
        {
          label: pickLang(language, { pt: 'Estúdio de Vídeo IA', en: 'AI Video Studio', fr: 'Studio Vidéo IA', es: 'Estudio de Video IA' }),
          sub: pickLang(language, { pt: 'Edição inteligente de vídeos curtos', en: 'Smart short-video editing', fr: 'Montage vidéo IA', es: 'Edición inteligente de video' }),
          icon: Video,
          color: colors.coral,
          route: '/video-studio' as const,
        },
        {
          label: t.settings.history,
          sub: pickLang(language, { pt: 'Estado e registo de publicações', en: 'Publication logs & retries', fr: 'Historique et relances', es: 'Historial y reintentos' }),
          icon: History,
          color: colors.success,
          route: '/history' as const,
        },
      ],
    },
  ];

  return (
    <Screen>
      <PageHeader title={t.settings.title} />

      {/* Clean Profile Card */}
      <Card>
        <View style={styles.profileRow}>
          <View style={[styles.avatar, { backgroundColor: colors.navy }]}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>{company?.name ?? 'ZYVO Business'}</Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {[user?.name, user?.surname].filter(Boolean).join(' ')} · {user?.email ?? ''}
            </Text>
          </View>
        </View>
      </Card>

      {/* Grouped Semantic Menu Sections */}
      {sections.map((section) => (
        <View key={section.title} style={{ gap: 6 }}>
          <Text style={[typography.micro, { color: colors.textMuted, paddingHorizontal: 4 }]}>
            {section.title.toUpperCase()}
          </Text>
          <Card style={{ paddingVertical: spacing.xs, gap: 0 }}>
            {section.items.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Pressable
                  key={item.route}
                  onPress={() => router.push(item.route)}
                  style={[
                    styles.menuRow,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                  ]}
                >
                  <View style={[styles.menuIcon, { backgroundColor: colors.surfaceSubtle }]}>
                    <Icon size={17} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 14.5 }]}>
                      {item.label}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                      {item.sub}
                    </Text>
                  </View>
                  <ChevronRight size={17} color={colors.textMuted} />
                </Pressable>
              );
            })}
          </Card>
        </View>
      ))}

      {/* 4-Language Selector (PT · EN · FR · ES) & Appearance */}
      <Card>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>{t.settings.language}</Text>
        <View style={styles.row}>
          {SUPPORTED_LANGUAGES.map((lng) => (
            <Chip
              key={lng.code}
              label={lng.label}
              selected={language === lng.code}
              onPress={() => void setLanguage(lng.code)}
            />
          ))}
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
          {t.settings.appearance}
        </Text>
        <View style={styles.row}>
          {themes.map((item) => (
            <Chip
              key={item.key}
              label={item.label}
              selected={themeMode === item.key}
              onPress={() => void setThemeMode(item.key)}
            />
          ))}
        </View>
      </Card>

      <View style={{ paddingBottom: 92 }}>
        <Button
          label={t.settings.logout}
          variant="danger"
          icon={<LogOut size={16} color={colors.danger} />}
          onPress={() => void logout()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FAF9F6', fontSize: 20, fontWeight: '700' },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 12,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
