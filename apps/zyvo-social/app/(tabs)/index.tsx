import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ArrowUpRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Sparkles,
  Video,
  Wallet,
} from 'lucide-react-native';
import { PLATFORM_META } from '@zyvo/social-contracts';
import { formatFriendlyDate } from '../../src/components/OnboardingUI';
import { Button, Card, Screen, SectionTitle, StateView, StatusBadge } from '../../src/components/ui';
import { getDictionary } from '../../src/i18n/translations';
import { apiClient, useAuthStore } from '../../src/store/authStore';
import { radius, shadows, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';
import { formatCreditsCompact, formatPublicationStatus, pickLang } from '../../src/utils/formatters';

export default function DashboardScreen() {
  const router = useRouter();
  const { company, user, language } = useAuthStore();
  const { colors } = useTheme();
  const t = getDictionary(language);
  const [quickPrompt, setQuickPrompt] = useState('');

  const dashboardQuery = useQuery({
    queryKey: ['social-dashboard'],
    queryFn: () => apiClient.getDashboard(),
  });

  if (dashboardQuery.isLoading) {
    return (
      <Screen>
        <StateView kind="loading" message={t.common.loading} />
      </Screen>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <Screen>
        <StateView
          kind="error"
          title={t.common.errorTitle}
          message={(dashboardQuery.error as Error | undefined)?.message}
          actionLabel={t.common.retry}
          onAction={() => void dashboardQuery.refetch()}
        />
      </Screen>
    );
  }

  const { summary, wallet, ai_suggestions, accounts, upcoming_publications } = dashboardQuery.data;

  const launchCreate = (promptText?: string, productId?: number | null) => {
    router.push({
      pathname: '/(tabs)/studio',
      params: {
        prompt: promptText ?? quickPrompt.trim(),
        ...(productId ? { productId: String(productId) } : {}),
      },
    });
    setQuickPrompt('');
  };

  const pendingAccounts = accounts.filter((a) => !a.publishing_enabled);

  return (
    <Screen>
      {/* Editorial Top Bar — Greeting + AI Credits Pill */}
      <View style={styles.topBar}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {company?.name ?? 'ZYVO Business'}
          </Text>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>
            {pickLang(language, {
              pt: `Olá, ${user?.name ?? 'Criador'}`,
              en: `Hello, ${user?.name ?? 'Creator'}`,
              fr: `Bonjour, ${user?.name ?? 'Créateur'}`,
              es: `Hola, ${user?.name ?? 'Creador'}`,
            })}
          </Text>
        </View>

        {wallet ? (
          <Pressable
            onPress={() => router.push('/wallet')}
            style={[styles.walletChip, { backgroundColor: colors.surface }]}
          >
            <Wallet size={14} color={colors.accent} />
            <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>
              {formatCreditsCompact(wallet.available, wallet.currency, language)}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Primary Action Hero — Single Clear Creation Action */}
      <View style={[styles.heroCard, { backgroundColor: colors.navy }]}>
        <View style={styles.heroHeader}>
          <View style={styles.sparkBadge}>
            <Sparkles size={12} color="#FFFFFF" />
            <Text style={styles.sparkBadgeText}>ZYVO AI</Text>
          </View>
          <Text style={styles.heroLiveCount}>
            {summary.published_publications}{' '}
            {pickLang(language, { pt: 'publicados', en: 'published', fr: 'publiés', es: 'publicados' })}
          </Text>
        </View>

        <Text style={[typography.hero, { color: '#FAF9F6' }]}>
          {pickLang(language, {
            pt: 'O que vamos publicar hoje?',
            en: 'What shall we publish today?',
            fr: "Que publions-nous aujourd'hui ?",
            es: '¿Qué publicamos hoy?',
          })}
        </Text>

        <View style={[styles.promptBox, { backgroundColor: colors.navyElevated }]}>
          <TextInput
            value={quickPrompt}
            onChangeText={setQuickPrompt}
            placeholder={pickLang(language, {
              pt: 'Descreve uma ideia ou produto...',
              en: 'Describe an idea or product...',
              fr: 'Décrivez une idée ou un produit...',
              es: 'Describe una idea o producto...',
            })}
            placeholderTextColor={colors.textOnDarkMuted}
            style={styles.promptInput}
          />
          <Pressable
            onPress={() => launchCreate()}
            style={[styles.promptGoBtn, { backgroundColor: colors.accent }]}
            accessibilityLabel="Create with AI"
          >
            <ArrowUpRight size={18} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.studioShortcuts}>
          <Pressable
            onPress={() => router.push({ pathname: '/(tabs)/studio', params: { mode: 'assistant' } })}
            style={[styles.shortcutPill, { backgroundColor: colors.navyElevated }]}
          >
            <Bot size={14} color="#FFFFFF" />
            <Text style={styles.shortcutText}>
              {pickLang(language, { pt: 'Assistente', en: 'Assistant', fr: 'Assistant', es: 'Asistente' })}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/image-studio')}
            style={[styles.shortcutPill, { backgroundColor: colors.navyElevated }]}
          >
            <ImageIcon size={14} color="#FFFFFF" />
            <Text style={styles.shortcutText}>
              {pickLang(language, { pt: 'Imagem IA', en: 'Image AI', fr: 'Image IA', es: 'Imagen IA' })}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/video-studio')}
            style={[styles.shortcutPill, { backgroundColor: colors.navyElevated }]}
          >
            <Video size={14} color="#FFFFFF" />
            <Text style={styles.shortcutText}>
              {pickLang(language, { pt: 'Vídeo', en: 'Video', fr: 'Vidéo', es: 'Video' })}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* AI Recommendations — Grounded in Real Business Data (No Unrelated Demo Photos) */}
      <SectionTitle
        title={pickLang(language, {
          pt: 'Recomendado pela IA hoje',
          en: 'AI Recommends Today',
          fr: "Recommandé par l'IA",
          es: 'Recomendado por la IA hoy',
        })}
        subtitle={pickLang(language, {
          pt: 'Ideias prontas com base no teu negócio',
          en: 'Ready-to-publish ideas from your business data',
          fr: 'Idées prêtes basées sur votre activité',
          es: 'Ideas listas según tu negocio',
        })}
        actionLabel="Autopilot"
        onAction={() => router.push('/autopilot')}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalList}
      >
        {ai_suggestions.map((sug) => {
          const isPromo = sug.type === 'promotion';
          return (
            <Pressable
              key={sug.id}
              onPress={() => {
                if (sug.action === 'open_accounts') {
                  router.push('/(tabs)/accounts');
                } else {
                  launchCreate(sug.prompt ?? sug.title, sug.product_id);
                }
              }}
              style={[styles.visualCard, { backgroundColor: colors.surface }]}
            >
              <View
                style={[
                  styles.visualCardHeader,
                  { backgroundColor: isPromo ? colors.coralSoft : colors.accentSoft },
                ]}
              >
                <Sparkles size={16} color={isPromo ? colors.coral : colors.accent} />
                <StatusBadge
                  label={
                    isPromo
                      ? pickLang(language, { pt: 'OFERTA ATIVA', en: 'ACTIVE OFFER', fr: 'OFFRE ACTIVE', es: 'OFERTA ACTIVA' })
                      : pickLang(language, { pt: 'SUGESTÃO IA', en: 'AI IDEA', fr: 'IDÉE IA', es: 'IDEA IA' })
                  }
                  tone={isPromo ? 'coral' : 'accent'}
                />
              </View>
              <View style={styles.visualCardBody}>
                <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={2}>
                  {sug.title}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                  {sug.reason}
                </Text>
                <Text style={[typography.caption, { color: colors.accent, fontWeight: '700', marginTop: 4 }]}>
                  {pickLang(language, {
                    pt: 'Criar publicação →',
                    en: 'Create post →',
                    fr: 'Créer le post →',
                    es: 'Crear publicación →',
                  })}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Digital Presence & Guided Empty State */}
      <Card>
        <View style={styles.rowBetween}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>
            {pickLang(language, { pt: 'Canais Conectados', en: 'Connected Channels', fr: 'Réseaux Connectés', es: 'Canales Conectados' })}
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/accounts')}>
            <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>
              {pickLang(language, { pt: 'Gerir', en: 'Manage', fr: 'Gérer', es: 'Gestionar' })}
            </Text>
          </Pressable>
        </View>

        {accounts.length === 0 ? (
          <View style={{ gap: 10 }}>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {pickLang(language, {
                pt: 'Liga o Instagram, Facebook, Google ou TikTok para publicar em 1 toque.',
                en: 'Connect Instagram, Facebook, Google, or TikTok to publish in 1 tap.',
                fr: 'Connectez Instagram, Facebook, Google ou TikTok pour publier en 1 clic.',
                es: 'Conecta Instagram, Facebook, Google o TikTok para publicar en 1 toque.',
              })}
            </Text>
            <Button
              label={pickLang(language, { pt: 'Ligar primeira rede social', en: 'Connect first social account', fr: 'Connecter un réseau', es: 'Conectar primera red' })}
              variant="secondary"
              size="sm"
              onPress={() => router.push('/(tabs)/accounts')}
            />
          </View>
        ) : (
          <View style={styles.channelPills}>
            {accounts.map((acc) => (
              <Pressable
                key={acc.id}
                onPress={() => router.push('/(tabs)/accounts')}
                style={[styles.channelPill, { backgroundColor: colors.surfaceSubtle }]}
              >
                {acc.publishing_enabled ? (
                  <CheckCircle2 size={14} color={colors.success} />
                ) : (
                  <Clock size={14} color={colors.warning} />
                )}
                <Text style={[typography.caption, { color: colors.textPrimary }]}>
                  {PLATFORM_META[acc.platform].shortLabel}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {pendingAccounts.length > 0 ? (
          <View style={[styles.attentionBox, { backgroundColor: colors.warningBg }]}>
            <Text style={[typography.caption, { color: colors.warning, flex: 1 }]}>
              {pickLang(language, {
                pt: `${pendingAccounts.length} canal(is) aguardam permissão de publicação direta.`,
                en: `${pendingAccounts.length} channel(s) need publishing permission setup.`,
                fr: `${pendingAccounts.length} réseau(x) en attente d'autorisation de publication.`,
                es: `${pendingAccounts.length} canal(es) pendientes de permiso de publicación.`,
              })}
            </Text>
          </View>
        ) : null}
      </Card>

      {/* Upcoming Scheduled Preview */}
      <Card>
        <View style={styles.rowBetween}>
          <View style={styles.rowGapSm}>
            <CalendarClock size={17} color={colors.accent} />
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {language === 'pt' ? 'Próximo Agendamento' : 'Next Scheduled'}
            </Text>
          </View>
          <Pressable onPress={() => router.push('/(tabs)/calendar')}>
            <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>
              {language === 'pt' ? 'Ver agenda' : 'Calendar'}
            </Text>
          </Pressable>
        </View>

        {upcoming_publications.length === 0 ? (
          <Button
            label={language === 'pt' ? 'Agendar primeira publicação' : 'Schedule your first post'}
            variant="secondary"
            size="sm"
            onPress={() => launchCreate()}
          />
        ) : (
          upcoming_publications.slice(0, 2).map((pub) => (
            <Pressable
              key={pub.id}
              onPress={() => router.push({ pathname: '/editor', params: { id: String(pub.social_content_id) } })}
              style={[styles.scheduleRow, { backgroundColor: colors.surfaceSubtle }]}
            >
              <View
                style={[
                  styles.scheduleThumb,
                  {
                    backgroundColor: PLATFORM_META[pub.platform].accentColor,
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                ]}
              >
                <CalendarClock size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                  {pub.content?.title ?? `Post #${pub.social_content_id}`}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {PLATFORM_META[pub.platform].shortLabel} · {formatFriendlyDate(pub.scheduled_at, language)}
                </Text>
              </View>
              <StatusBadge label={formatPublicationStatus(pub.status, language)} tone="info" />
            </Pressable>
          ))
        )}
      </Card>
      <View style={{ height: 84 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  walletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: radius.full,
    ...shadows.card,
  },
  heroCard: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    ...shadows.floating,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sparkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(94,72,255,0.28)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  sparkBadgeText: {
    color: '#E5E0FF',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  heroLiveCount: {
    color: '#A1A0AA',
    fontSize: 12,
    fontWeight: '500',
  },
  promptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.full,
    paddingLeft: spacing.md,
    paddingRight: 6,
    paddingVertical: 6,
    gap: spacing.sm,
  },
  promptInput: {
    flex: 1,
    color: '#FAF9F6',
    fontSize: 14,
    paddingVertical: 6,
  },
  promptGoBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studioShortcuts: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  shortcutPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  shortcutText: {
    color: '#FAF9F6',
    fontSize: 12,
    fontWeight: '600',
  },
  horizontalList: {
    gap: spacing.md,
    paddingRight: spacing.lg,
  },
  visualCard: {
    width: 248,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  visualCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  visualCardMedia: {
    width: '100%',
    height: 138,
    position: 'relative',
  },
  visualCardBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
  },
  visualCardBody: {
    padding: spacing.md,
    gap: 4,
  },
  fillImg: { width: '100%', height: '100%' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowGapSm: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  channelPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  channelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  attentionBox: {
    padding: spacing.md,
    borderRadius: radius.md,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  scheduleThumb: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
  },
});
