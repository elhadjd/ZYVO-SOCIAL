import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Link2,
  MessageSquare,
  PlusCircle,
  Sparkles,
  Wallet,
} from 'lucide-react-native';
import { SubscriptionPlansModal } from '../../src/components/SubscriptionPlansModal';
import { RefreshIconButton, Screen, StateView, StatusBadge } from '../../src/components/ui';
import { getDictionary } from '../../src/i18n/translations';
import { apiClient, useAuthStore } from '../../src/store/authStore';
import { radius, shadows, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';
import { pickLang } from '../../src/utils/formatters';

// Session-scoped flag so the plans modal does not nag repeatedly within the same session
let plansModalDismissedThisSession = false;

export default function DashboardScreen() {
  const router = useRouter();
  const { company, language } = useAuthStore();
  const { colors } = useTheme();
  const t = getDictionary(language);
  const [plansModalOpen, setPlansModalOpen] = useState(false);

  const dashboardQuery = useQuery({
    queryKey: ['social-dashboard'],
    queryFn: () => apiClient.getDashboard(),
  });

  const autopilotQuery = useQuery({
    queryKey: ['social-autopilot'],
    queryFn: () => apiClient.getAutopilot(),
  });

  const subscriptionQuery = useQuery({
    queryKey: ['social-daily-subscription'],
    queryFn: () => apiClient.getDailySubscription(),
  });

  const engagementQuery = useQuery({
    queryKey: ['social-engagement-summary'],
    queryFn: () => apiClient.getEngagementSummary(),
  });

  const subAccess = subscriptionQuery.data?.data?.subscription_access;
  useEffect(() => {
    if (!subAccess || plansModalDismissedThisSession) return;
    if (!subAccess.has_active_subscription && (subAccess.show_plans_modal || subAccess.requires_payment_action)) {
      setPlansModalOpen(true);
    } else if (subAccess.has_active_subscription) {
      setPlansModalOpen(false);
    }
  }, [subAccess?.has_active_subscription, subAccess?.show_plans_modal, subAccess?.requires_payment_action]);

  const isRefreshing =
    dashboardQuery.isRefetching ||
    autopilotQuery.isRefetching ||
    subscriptionQuery.isRefetching ||
    engagementQuery.isRefetching;
  const handleRefresh = () => {
    void dashboardQuery.refetch();
    void autopilotQuery.refetch();
    void subscriptionQuery.refetch();
    void engagementQuery.refetch();
  };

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

  const { summary, accounts } = dashboardQuery.data;
  const autopilot = autopilotQuery.data?.data;
  const dailySub = subscriptionQuery.data?.data?.subscription ?? null;
  const todayAllowance = subscriptionQuery.data?.data?.today_allowance ?? null;
  const isAutopilotActive = Boolean(autopilot?.enabled && !autopilot?.paused);
  const isAutopilotPaused = Boolean(autopilot?.enabled && autopilot?.paused);
  const connectedCount = accounts.filter(
    (a) => a.connection_status === 'connected' || a.connection_status === 'publishing_enabled'
  ).length;

  return (
    <Screen refreshing={isRefreshing} onRefresh={handleRefresh}>
      {/* Clean Top Bar — Business Name + Refresh + Daily Plan Chip */}
      <View style={styles.topBar}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.label, { color: colors.accent }]} numberOfLines={1}>
            {company?.name ?? 'ZYVO Social'}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <RefreshIconButton refreshing={isRefreshing} onPress={handleRefresh} />
          <Pressable
            onPress={() => router.push('/subscription')}
            style={[
              styles.walletChip,
              {
                backgroundColor: dailySub?.status === 'past_due' ? colors.dangerBg : colors.surface,
                borderColor: dailySub?.status === 'past_due' ? colors.danger : colors.border,
              },
            ]}
          >
            <Wallet size={14} color={dailySub?.status === 'past_due' ? colors.danger : colors.accent} />
            <Text
              style={[
                typography.caption,
                {
                  color: dailySub?.status === 'past_due' ? colors.danger : colors.textPrimary,
                  fontWeight: '700',
                },
              ]}
            >
              {dailySub && dailySub.status === 'active'
                ? `${dailySub.daily_posts_limit}/day · $${dailySub.daily_price_dollars.toFixed(2)}`
                : dailySub && dailySub.status === 'past_due'
                  ? pickLang(language, { pt: 'Atualizar Cartão', en: 'Update Card', fr: 'Maj Carte', es: 'Actualizar' })
                  : pickLang(language, { pt: 'Plano $1.03/dia', en: 'From $1.03/day', fr: 'Dès 1,03$/jour', es: 'Desde $1.03/día' })}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Main Assistant Header */}
      <View style={styles.heroBlock}>
        <Text style={[typography.display, { color: colors.textPrimary }]}>
          {pickLang(language, {
            pt: 'Vamos tratar das suas redes sociais.',
            en: "Let's take care of your social media.",
            fr: 'Occupons-nous de vos réseaux sociaux.',
            es: 'Cuidemos de tus redes sociales.',
          })}
        </Text>
        <Text style={[typography.bodyLarge, { color: colors.textSecondary, marginTop: spacing.xs }]}>
          {dailySub?.status === 'active' && todayAllowance
            ? pickLang(language, {
                pt: `Assinatura ativa: ${todayAllowance.posts_used}/${todayAllowance.posts_allocated} publicações hoje.`,
                en: `Active daily plan: ${todayAllowance.posts_used}/${todayAllowance.posts_allocated} posts today.`,
                fr: `Abonnement actif : ${todayAllowance.posts_used}/${todayAllowance.posts_allocated} publications aujourd'hui.`,
                es: `Plan diario activo: ${todayAllowance.posts_used}/${todayAllowance.posts_allocated} publicaciones hoy.`,
              })
            : pickLang(language, {
                pt: 'A IA do ZYVO pode criar conteúdos e manter a sua empresa ativa nas redes sociais.',
                en: 'Keep your business active on social media. Every day. Automatically.',
                fr: "L'IA de ZYVO crée vos contenus et maintient votre entreprise active.",
                es: 'La IA de ZYVO crea contenido y mantiene tu empresa activa en redes sociales.',
              })}
        </Text>
      </View>

      {/* 1. Primary Featured Action: Automatizar as minhas redes sociais */}
      <Pressable
        onPress={() => router.push('/autopilot')}
        style={({ pressed }) => [
          styles.primaryHeroAction,
          { backgroundColor: colors.navy, opacity: pressed ? 0.94 : 1 },
        ]}
      >
        <View style={styles.cardHeaderRow}>
          <View style={styles.aiPill}>
            <Sparkles size={13} color="#FFFFFF" />
            <Text style={styles.aiPillText}>
              {pickLang(language, {
                pt: 'RECOMENDADO',
                en: 'RECOMMENDED',
                fr: 'RECOMMANDÉ',
                es: 'RECOMENDADO',
              })}
            </Text>
          </View>
          {isAutopilotActive ? (
            <StatusBadge
              label={pickLang(language, { pt: 'Ativo', en: 'Active', fr: 'Actif', es: 'Activo' })}
              tone="success"
            />
          ) : isAutopilotPaused ? (
            <StatusBadge
              label={pickLang(language, { pt: 'Em pausa', en: 'Paused', fr: 'En pause', es: 'En pausa' })}
              tone="warning"
            />
          ) : null}
        </View>

        <Text style={[typography.h2, { color: '#FFFFFF', marginTop: spacing.md }]}>
          {pickLang(language, {
            pt: 'Automatizar as minhas redes sociais',
            en: 'Automate my social media',
            fr: 'Automatiser mes réseaux sociaux',
            es: 'Automatizar mis redes sociales',
          })}
        </Text>
        <Text style={[typography.body, { color: 'rgba(255,255,255,0.78)', marginTop: 6 }]}>
          {isAutopilotActive
            ? (() => {
                const dailyCount = Math.max(
                  1,
                  dailySub?.daily_posts_limit ?? Math.max(1, Math.round((autopilot?.posts_per_week ?? 7) / 7))
                );
                return pickLang(language, {
                  pt: dailyCount === 1
                    ? '1 publicação por dia criada automaticamente conforme o seu plano ativo.'
                    : `${dailyCount} publicações por dia criadas automaticamente conforme o seu plano ativo.`,
                  en: dailyCount === 1
                    ? '1 post per day created automatically according to your active plan.'
                    : `${dailyCount} posts per day created automatically according to your active plan.`,
                  fr: dailyCount === 1
                    ? '1 publication par jour créée automatiquement selon votre forfait actif.'
                    : `${dailyCount} publications par jour créées automatiquement selon votre forfait actif.`,
                  es: dailyCount === 1
                    ? '1 publicación al día creada automáticamente según tu plan activo.'
                    : `${dailyCount} publicaciones al día creadas automáticamente según tu plan activo.`,
                });
              })()
            : pickLang(language, {
                pt: 'A IA cria e publica conteúdos todos os dias conforme o seu plano — mesmo sem fotos.',
                en: 'AI creates and publishes content every day according to your plan — even without photos.',
                fr: "L'IA crée et publie du contenu chaque jour selon votre forfait — même sans photos.",
                es: 'La IA crea y publica contenido cada día según tu plan — incluso sin fotos.',
              })}
        </Text>

        <View style={styles.heroFooterRow}>
          <Text style={[typography.button, { color: '#FFFFFF' }]}>
            {isAutopilotActive
              ? pickLang(language, { pt: 'Ver automatização', en: 'View automation', fr: 'Voir automatisation', es: 'Ver automatización' })
              : pickLang(language, { pt: 'Configurar em 1 minuto', en: 'Set up in 1 minute', fr: 'Configurer en 1 min', es: 'Configurar en 1 min' })}
          </Text>
          <View style={[styles.arrowCircle, { backgroundColor: colors.accent }]}>
            <ArrowRight size={16} color="#FFFFFF" />
          </View>
        </View>
      </Pressable>

      {/* 2. Action: Criar uma publicação */}
      <Pressable
        onPress={() => router.push('/(tabs)/studio')}
        style={({ pressed }) => [
          styles.actionCard,
          { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.92 : 1 },
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}>
          <PlusCircle size={22} color={colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>
            {pickLang(language, {
              pt: 'Criar uma publicação',
              en: 'Create a post',
              fr: 'Créer une publication',
              es: 'Crear una publicación',
            })}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 3 }]}>
            {pickLang(language, {
              pt: 'Carregue uma foto ou vídeo, ou peça à IA para criar tudo por si.',
              en: 'Upload a photo or video, or let AI create everything for you.',
              fr: "Importez une photo ou vidéo, ou laissez l'IA tout créer pour vous.",
              es: 'Sube una foto o video, o deja que la IA cree todo por ti.',
            })}
          </Text>
        </View>
        <ArrowRight size={18} color={colors.textMuted} />
      </Pressable>

      {/* 3. Action: Ver as minhas publicações */}
      <Pressable
        onPress={() => router.push('/(tabs)/calendar')}
        style={({ pressed }) => [
          styles.actionCard,
          { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.92 : 1 },
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.successBg }]}>
          <CalendarCheck size={22} color={colors.success} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>
            {pickLang(language, {
              pt: 'Ver as minhas publicações',
              en: 'View my publications',
              fr: 'Voir mes publications',
              es: 'Ver mis publicaciones',
            })}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 3 }]}>
            {pickLang(language, {
              pt: `${summary.scheduled_publications} agendadas · ${summary.published_publications} publicadas`,
              en: `${summary.scheduled_publications} scheduled · ${summary.published_publications} published`,
              fr: `${summary.scheduled_publications} programmées · ${summary.published_publications} publiées`,
              es: `${summary.scheduled_publications} programadas · ${summary.published_publications} publicadas`,
            })}
          </Text>
        </View>
        <ArrowRight size={18} color={colors.textMuted} />
      </Pressable>

      {/* 4. AI Engagement & Auto Replies Card */}
      <Pressable
        onPress={() => {
          if (subAccess && !subAccess.has_active_subscription) {
            setPlansModalOpen(true);
            return;
          }
          router.push('/engagement');
        }}
        style={({ pressed }) => [
          styles.actionCard,
          { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.92 : 1 },
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}>
          <MessageSquare size={22} color={colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>
            AI Engagement & Auto Replies
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 3 }]}>
            {engagementQuery.data?.data
              ? `${engagementQuery.data.data.pending_approval} pending · ${engagementQuery.data.data.new_reviews} reviews · ${engagementQuery.data.data.auto_replies_today} auto today`
              : pickLang(language, {
                  pt: 'Respostas IA para Facebook, Instagram e Google Reviews',
                  en: 'AI replies for Facebook, Instagram & Google Reviews',
                  fr: 'Réponses IA Facebook, Instagram et avis Google',
                  es: 'Respuestas IA para Facebook, Instagram y Google Reviews',
                })}
          </Text>
        </View>
        <ArrowRight size={18} color={colors.textMuted} />
      </Pressable>

      {/* Subtle Connected Accounts Status Footer */}
      <Pressable
        onPress={() => router.push('/(tabs)/accounts')}
        style={[styles.accountsBar, { backgroundColor: colors.surfaceSubtle }]}
      >
        <View style={styles.accountsBarLeft}>
          {connectedCount > 0 ? (
            <CheckCircle2 size={16} color={colors.success} />
          ) : (
            <Link2 size={16} color={colors.accent} />
          )}
          <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}>
            {connectedCount > 0
              ? pickLang(language, {
                  pt: `${connectedCount} rede(s) social(is) ligada(s)`,
                  en: `${connectedCount} social network(s) connected`,
                  fr: `${connectedCount} réseau(x) connecté(s)`,
                  es: `${connectedCount} red(es) social(es) conectada(s)`,
                })
              : pickLang(language, {
                  pt: 'Ligar Instagram, Facebook, TikTok ou Google',
                  en: 'Connect Instagram, Facebook, TikTok or Google',
                  fr: 'Connecter Instagram, Facebook, TikTok ou Google',
                  es: 'Conectar Instagram, Facebook, TikTok o Google',
                })}
          </Text>
        </View>
        <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
          {pickLang(language, { pt: 'Gerir', en: 'Manage', fr: 'Gérer', es: 'Gestionar' })}
        </Text>
      </Pressable>

      <SubscriptionPlansModal
        visible={plansModalOpen}
        access={subAccess}
        plans={subscriptionQuery.data?.data?.plans}
        language={language}
        onClose={() => {
          plansModalDismissedThisSession = true;
          setPlansModalOpen(false);
        }}
        onSelectPlan={() => router.push('/subscription')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  walletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  heroBlock: {
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  primaryHeroAction: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...shadows.floating,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  aiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  aiPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  heroFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  arrowCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    ...shadows.card,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderRadius: radius.md,
    marginTop: spacing.xs,
  },
  accountsBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
});
