import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ExpoLinking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Minus,
  Plus,
  Receipt,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react-native';
import type { DailySubscriptionStatus } from '@zyvo/social-contracts';
import { Button, Card, RefreshIconButton, Screen, StateView, StatusBadge } from '../src/components/ui';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { pickLang } from '../src/utils/formatters';

function formatMoney(amount: number, currency = 'USD'): string {
  const symbol = currency.toUpperCase() === 'EUR' ? '€' : '$';
  return `${symbol}${amount.toFixed(2)}`;
}

function formatDateShort(iso: string | null | undefined, lang: 'pt' | 'en' | 'fr' | 'es'): string {
  if (!iso) return '—';
  try {
    const locale = lang === 'pt' ? 'pt-PT' : lang === 'fr' ? 'fr-FR' : lang === 'es' ? 'es-ES' : 'en-US';
    return new Date(iso).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function statusMeta(
  status: DailySubscriptionStatus,
  cancelAtPeriodEnd: boolean,
  lang: 'pt' | 'en' | 'fr' | 'es'
): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } {
  if (status === 'active' && cancelAtPeriodEnd) {
    return {
      label: pickLang(lang, {
        pt: 'Cancela no fim do período',
        en: 'Cancels at period end',
        fr: 'Annulation en fin de période',
        es: 'Se cancela al final del periodo',
      }),
      tone: 'warning',
    };
  }
  switch (status) {
    case 'active':
      return {
        label: pickLang(lang, { pt: 'Ativa', en: 'Active', fr: 'Active', es: 'Activa' }),
        tone: 'success',
      };
    case 'past_due':
    case 'unpaid':
      return {
        label: pickLang(lang, { pt: 'Pagamento pendente', en: 'Payment past due', fr: 'Paiement en retard', es: 'Pago pendiente' }),
        tone: 'danger',
      };
    case 'canceled':
      return {
        label: pickLang(lang, { pt: 'Cancelada', en: 'Canceled', fr: 'Annulée', es: 'Cancelada' }),
        tone: 'neutral',
      };
    case 'paused':
      return {
        label: pickLang(lang, { pt: 'Em pausa', en: 'Paused', fr: 'En pause', es: 'En pausa' }),
        tone: 'warning',
      };
    default:
      return {
        label: pickLang(lang, { pt: 'A aguardar confirmação', en: 'Awaiting confirmation', fr: 'En attente de confirmation', es: 'Esperando confirmación' }),
        tone: 'warning',
      };
  }
}

export default function DailySubscriptionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string; daily_posts?: string }>();
  const queryClient = useQueryClient();
  const { language } = useAuthStore();
  const { colors } = useTheme();

  const initialPosts = params.daily_posts ? Math.max(1, Number(params.daily_posts) || 2) : 2;
  const [selectedDailyPosts, setSelectedDailyPosts] = useState<number>(initialPosts);
  const [editDailyPosts, setEditDailyPosts] = useState<number | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState<boolean>(false);
  const [banner, setBanner] = useState<{ tone: 'success' | 'warning' | 'danger'; text: string } | null>(null);
  const lastRefreshAtRef = useRef<number>(0);

  const subQuery = useQuery({
    queryKey: ['social-daily-subscription'],
    queryFn: () => apiClient.getDailySubscription(),
    staleTime: 60_000,
  });

  // Single debounced refresh (4s cooldown) prevents duplicate bursts & 429 rate limits
  const safeRefresh = useCallback(async () => {
    const now = Date.now();
    if (now - lastRefreshAtRef.current < 4000) {
      return;
    }
    lastRefreshAtRef.current = now;
    await subQuery.refetch();
  }, [subQuery]);

  const data = subQuery.data?.data;
  const subscription = data?.subscription ?? null;
  const pricing = data?.pricing;
  const allowance = data?.today_allowance ?? null;
  const connectedNetworks = data?.connected_networks ?? [];
  const payments = data?.payments ?? [];

  useEffect(() => {
    if (subscription && editDailyPosts === null) {
      setEditDailyPosts(subscription.daily_posts_limit);
    }
  }, [subscription, editDailyPosts]);

  useEffect(() => {
    if (params.status === 'success') {
      setBanner({
        tone: 'success',
        text: pickLang(language, {
          pt: 'Checkout concluído! A sincronizar a confirmação oficial do Stripe...',
          en: 'Checkout completed! Syncing official Stripe confirmation...',
          fr: 'Paiement terminé ! Synchronisation de la confirmation Stripe...',
          es: '¡Pago completado! Sincronizando confirmación oficial de Stripe...',
        }),
      });
      void safeRefresh();
    } else if (params.status === 'card_updated') {
      setBanner({
        tone: 'success',
        text: pickLang(language, {
          pt: 'Cartão atualizado com sucesso.',
          en: 'Payment method updated successfully.',
          fr: 'Carte mise à jour avec succès.',
          es: 'Tarjeta actualizada con éxito.',
        }),
      });
      void safeRefresh();
    }
  }, [params.status]);

  const openExternalBillingUrl = async (url: string) => {
    const returnUrl = Platform.OS === 'web' ? undefined : ExpoLinking.createURL('subscription');
    if (Platform.OS === 'web') {
      await Linking.openURL(url);
      return;
    }
    try {
      await WebBrowser.openAuthSessionAsync(url, returnUrl ?? 'zyvosocial://subscription');
    } catch {
      await Linking.openURL(url);
    }
    // Single debounced refresh after returning from Stripe browser (zero triple-refetch storm)
    await safeRefresh();
  };

  const checkoutMutation = useMutation({
    mutationFn: (postsCount?: number) =>
      apiClient.startDailySubscriptionCheckout({
        daily_posts: postsCount ?? selectedDailyPosts,
        confirm_recurring_billing: true,
        app_redirect_uri: Platform.OS === 'web' ? undefined : ExpoLinking.createURL('subscription'),
      }),
    onSuccess: async (res) => {
      setBanner(null);
      if (res.data.checkout_url) {
        await openExternalBillingUrl(res.data.checkout_url);
      }
    },
    onError: (err: Error) => {
      setBanner({ tone: 'danger', text: err.message });
    },
  });

  const updateQtyMutation = useMutation({
    mutationFn: (qty: number) => apiClient.updateDailySubscriptionQuantity(qty),
    onSuccess: async (res) => {
      setBanner({ tone: 'success', text: res.message });
      await queryClient.invalidateQueries({ queryKey: ['social-daily-subscription'] });
      await queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err: Error) => {
      setBanner({ tone: 'danger', text: err.message });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => apiClient.cancelDailySubscription({ immediately: false, reason: 'customer_requested' }),
    onSuccess: async (res) => {
      setShowCancelConfirm(false);
      setBanner({ tone: 'warning', text: res.message });
      await queryClient.invalidateQueries({ queryKey: ['social-daily-subscription'] });
      await queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err: Error) => {
      setBanner({ tone: 'danger', text: err.message });
    },
  });

  const resumeMutation = useMutation({
    mutationFn: () => apiClient.resumeDailySubscription(),
    onSuccess: async (res) => {
      setShowCancelConfirm(false);
      setBanner({
        tone: 'success',
        text:
          res.message ||
          pickLang(language, {
            pt: 'Assinatura reativada! O cancelamento foi desfeito e as publicações diárias continuam normalmente.',
            en: 'Subscription reactivated! Cancellation has been undone and your daily publishing will continue.',
            fr: 'Abonnement réactivé ! L’annulation a été annulée et vos publications quotidiennes continuent.',
            es: '¡Suscripción reactivada! Se anuló la cancelación y tus publicaciones diarias continuarán.',
          }),
      });
      await queryClient.invalidateQueries({ queryKey: ['social-daily-subscription'] });
      await queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err: Error) => {
      setBanner({ tone: 'danger', text: err.message });
    },
  });

  const cardUpdateMutation = useMutation({
    mutationFn: () =>
      apiClient.createDailySubscriptionCardUpdate(
        Platform.OS === 'web' ? undefined : ExpoLinking.createURL('subscription')
      ),
    onSuccess: async (res) => {
      if (res.data.url) {
        await openExternalBillingUrl(res.data.url);
      }
      await subQuery.refetch();
    },
    onError: (err: Error) => {
      setBanner({ tone: 'danger', text: err.message });
    },
  });

  if (subQuery.isLoading) {
    return (
      <Screen>
        <StateView kind="loading" message={pickLang(language, { pt: 'A carregar assinatura...', en: 'Loading subscription...', fr: 'Chargement...', es: 'Cargando suscripción...' })} />
      </Screen>
    );
  }

  if (subQuery.isError || !data || !pricing) {
    return (
      <Screen>
        <StateView
          kind="error"
          title={pickLang(language, { pt: 'Não foi possível carregar', en: 'Unable to load', fr: 'Erreur de chargement', es: 'No se pudo cargar' })}
          message={(subQuery.error as Error | undefined)?.message}
          actionLabel={pickLang(language, { pt: 'Tentar novamente', en: 'Retry', fr: 'Réessayer', es: 'Reintentar' })}
          onAction={() => void subQuery.refetch()}
        />
      </Screen>
    );
  }

  const hasManagedSubscription = Boolean(
    subscription && ['active', 'past_due', 'unpaid', 'paused'].includes(subscription.status)
  );
  const isPendingConfirmation = Boolean(subscription && subscription.status === 'incomplete');
  const unitPrice = pricing.unit_price_dollars;
  const selectedDailyTotal = selectedDailyPosts * unitPrice;
  const tomorrowDate = formatDateShort(new Date(Date.now() + 86400_000).toISOString(), language);
  const presets = pricing.preset_quantities.length > 0 ? pricing.preset_quantities : [1, 2, 3, 4, 5];

  return (
    <Screen refreshing={subQuery.isRefetching} onRefresh={() => void safeRefresh()}>
      {/* Top Navigation Header */}
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.micro, { color: colors.accent }]}>
            {hasManagedSubscription
              ? pickLang(language, { pt: 'MINHA ASSINATURA', en: 'MY SUBSCRIPTION', fr: 'MON ABONNEMENT', es: 'MI SUSCRIPCIÓN' })
              : pickLang(language, { pt: 'ASSINATURA DIÁRIA', en: 'DAILY SOCIAL SUBSCRIPTION', fr: 'ABONNEMENT QUOTIDIEN', es: 'SUSCRIPCIÓN DIARIA' })}
          </Text>
          <Text style={[typography.h2, { color: colors.textPrimary }]}>
            {hasManagedSubscription
              ? pickLang(language, { pt: 'Plano de Publicação Diária', en: 'Daily Publishing Plan', fr: 'Plan de Publication Quotidienne', es: 'Plan de Publicación Diaria' })
              : 'DAILY SOCIAL SUBSCRIPTION'}
          </Text>
        </View>
        <RefreshIconButton refreshing={subQuery.isRefetching} onPress={() => void safeRefresh()} />
      </View>

      {/* Feedback Banner */}
      {banner ? (
        <View
          style={[
            styles.banner,
            {
              backgroundColor:
                banner.tone === 'success'
                  ? colors.successBg
                  : banner.tone === 'warning'
                    ? colors.warningBg
                    : colors.dangerBg,
            },
          ]}
        >
          {banner.tone === 'success' ? (
            <CheckCircle2 size={18} color={colors.success} />
          ) : (
            <AlertTriangle size={18} color={banner.tone === 'warning' ? colors.warning : colors.danger} />
          )}
          <Text
            style={[
              typography.caption,
              {
                flex: 1,
                color:
                  banner.tone === 'success'
                    ? colors.success
                    : banner.tone === 'warning'
                      ? colors.warning
                      : colors.danger,
                fontWeight: '600',
              },
            ]}
          >
            {banner.text}
          </Text>
        </View>
      ) : null}

      {/* ================================================================= */}
      {/* STATE A: MY SUBSCRIPTION (Active / Past Due / Unpaid / Paused)     */}
      {/* ================================================================= */}
      {hasManagedSubscription && subscription ? (
        <>
          {['past_due', 'unpaid'].includes(subscription.status) ? (
            <Card style={{ backgroundColor: colors.dangerBg, borderColor: colors.danger }}>
              <View style={styles.rowCenter}>
                <AlertTriangle size={20} color={colors.danger} />
                <Text style={[typography.h3, { color: colors.danger, flex: 1 }]}>
                  {pickLang(language, {
                    pt: 'Pagamento recusado — serviço em pausa',
                    en: 'Payment failed — publishing paused',
                    fr: 'Paiement refusé — service en pause',
                    es: 'Pago rechazado — servicio en pausa',
                  })}
                </Text>
              </View>
              <Text style={[typography.caption, { color: colors.textPrimary }]}>
                {subscription.last_payment_error ||
                  pickLang(language, {
                    pt: 'Atualize o seu cartão bancário para retomar as publicações automáticas diárias.',
                    en: 'Update your card to resume automatic daily publishing.',
                    fr: 'Mettez à jour votre carte pour reprendre les publications quotidiennes.',
                    es: 'Actualiza tu tarjeta para reanudar las publicaciones diarias automáticas.',
                  })}
              </Text>
              <Button
                label={pickLang(language, { pt: 'Atualizar Cartão Agora', en: 'Update Card Now', fr: 'Mettre à jour la carte', es: 'Actualizar Tarjeta Ahora' })}
                loading={cardUpdateMutation.isPending}
                onPress={() => cardUpdateMutation.mutate()}
              />
            </Card>
          ) : null}

          {/* Active Plan Summary Card */}
          <View style={[styles.heroCard, { backgroundColor: colors.navy }]}>
            <View style={styles.rowBetween}>
              <View style={styles.aiPill}>
                <Sparkles size={13} color="#FFFFFF" />
                <Text style={styles.aiPillText}>MY SUBSCRIPTION</Text>
              </View>
              <StatusBadge
                label={statusMeta(subscription.status, subscription.cancel_at_period_end, language).label}
                tone={statusMeta(subscription.status, subscription.cancel_at_period_end, language).tone}
              />
            </View>

            <Text style={[typography.display, { color: '#FFFFFF', marginTop: spacing.md }]}>
              {subscription.plan_label}
            </Text>
            <Text style={[typography.h2, { color: '#C4B5FD', marginTop: 4 }]}>
              {formatMoney(subscription.daily_price_dollars, subscription.currency)} / {pickLang(language, { pt: 'dia', en: 'day', fr: 'jour', es: 'día' })}
            </Text>
            <Text style={[typography.caption, { color: 'rgba(255,255,255,0.75)', marginTop: 6 }]}>
              {subscription.cancel_at_period_end && subscription.ends_at
                ? pickLang(language, {
                    pt: `O serviço termina em ${formatDateShort(subscription.ends_at, language)}. Sem novas cobranças.`,
                    en: `Service ends on ${formatDateShort(subscription.ends_at, language)}. No further charges.`,
                    fr: `Le service prend fin le ${formatDateShort(subscription.ends_at, language)}. Aucun autre prélèvement.`,
                    es: `El servicio finaliza el ${formatDateShort(subscription.ends_at, language)}. Sin más cobros.`,
                  })
                : pickLang(language, {
                    pt: 'Cobrança automática diária. Cancele quando quiser.',
                    en: 'Billed automatically every day. Cancel anytime.',
                    fr: 'Facturé automatiquement chaque jour. Annulez à tout moment.',
                    es: 'Cobro automático cada día. Cancela cuando quieras.',
                  })}
            </Text>

            {allowance ? (
              <View style={styles.allowancePill}>
                <Calendar size={14} color="#FFFFFF" />
                <Text style={[typography.caption, { color: '#FFFFFF', fontWeight: '600' }]}>
                  {pickLang(language, {
                    pt: `Hoje: ${allowance.posts_used} de ${allowance.posts_allocated} publicações utilizadas`,
                    en: `Today: ${allowance.posts_used} of ${allowance.posts_allocated} daily posts used`,
                    fr: `Aujourd'hui : ${allowance.posts_used} sur ${allowance.posts_allocated} publications utilisées`,
                    es: `Hoy: ${allowance.posts_used} de ${allowance.posts_allocated} publicaciones usadas`,
                  })}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Details Card */}
          <Card>
            <View style={styles.detailRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, { pt: 'Publicações diárias', en: 'Daily posts', fr: 'Publications / jour', es: 'Publicaciones diarias' })}
              </Text>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>{subscription.daily_posts_limit}</Text>
            </View>
            <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, { pt: 'Próxima cobrança', en: 'Next billing date', fr: 'Prochaine facturation', es: 'Próximo cobro' })}
              </Text>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {subscription.cancel_at_period_end
                  ? pickLang(language, { pt: 'Não renova', en: 'Will not renew', fr: 'Pas de renouvellement', es: 'No renueva' })
                  : formatDateShort(subscription.next_billing_at, language)}
              </Text>
            </View>
            <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, { pt: 'Método de pagamento', en: 'Payment method', fr: 'Moyen de paiement', es: 'Método de pago' })}
              </Text>
              <View style={styles.rowCenter}>
                <CreditCard size={15} color={colors.accent} />
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {subscription.payment_method_last4
                    ? `${(subscription.payment_method_brand || 'CARD').toUpperCase()} •••• ${subscription.payment_method_last4}`
                    : pickLang(language, { pt: 'Cartão associado (Stripe)', en: 'Card on file (Stripe)', fr: 'Carte enregistrée', es: 'Tarjeta guardada' })}
                </Text>
              </View>
            </View>
            <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, { pt: 'Redes abrangidas', en: 'Covered networks', fr: 'Réseaux inclus', es: 'Redes incluidas' })}
              </Text>
              <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}>
                {connectedNetworks.length > 0
                  ? `${connectedNetworks.length} ${pickLang(language, { pt: 'ligadas', en: 'connected', fr: 'connectés', es: 'conectadas' })}`
                  : 'IG · FB · TikTok · Google'}
              </Text>
            </View>
          </Card>

          {/* Adjust Daily Posts Quantity */}
          {!subscription.cancel_at_period_end ? (
            <Card>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {pickLang(language, { pt: 'Alterar quantidade diária', en: 'Change daily posts', fr: 'Modifier la quantité quotidienne', es: 'Cambiar publicaciones diarias' })}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, {
                  pt: '1 publicação diária é distribuída por todas as suas redes sociais ligadas.',
                  en: '1 daily post is automatically distributed across all your connected social networks.',
                  fr: '1 publication quotidienne est diffusée sur tous vos réseaux connectés.',
                  es: '1 publicación diaria se distribuye en todas tus redes conectadas.',
                })}
              </Text>
              <View style={styles.stepperRow}>
                <Pressable
                  onPress={() =>
                    setEditDailyPosts((prev) => Math.max(pricing.min_daily_posts, (prev ?? subscription.daily_posts_limit) - 1))
                  }
                  style={[styles.stepperBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
                >
                  <Minus size={18} color={colors.textPrimary} />
                </Pressable>
                <View style={{ alignItems: 'center' }}>
                  <Text style={[typography.h2, { color: colors.textPrimary }]}>
                    {editDailyPosts ?? subscription.daily_posts_limit} / {pickLang(language, { pt: 'dia', en: 'day', fr: 'jour', es: 'día' })}
                  </Text>
                  <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
                    {formatMoney((editDailyPosts ?? subscription.daily_posts_limit) * subscription.unit_price_dollars, subscription.currency)} / {pickLang(language, { pt: 'dia', en: 'day', fr: 'jour', es: 'día' })}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    setEditDailyPosts((prev) => Math.min(pricing.max_daily_posts, (prev ?? subscription.daily_posts_limit) + 1))
                  }
                  style={[styles.stepperBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
                >
                  <Plus size={18} color={colors.textPrimary} />
                </Pressable>
              </View>
              <View style={styles.actionRow}>
                <View style={{ flex: 1 }}>
                  <Button
                    label={pickLang(language, { pt: 'Guardar Plano', en: 'Save Plan', fr: 'Enregistrer', es: 'Guardar Plan' })}
                    disabled={(editDailyPosts ?? subscription.daily_posts_limit) === subscription.daily_posts_limit}
                    loading={updateQtyMutation.isPending}
                    onPress={() => updateQtyMutation.mutate(editDailyPosts ?? subscription.daily_posts_limit)}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    label={pickLang(language, { pt: 'Atualizar Cartão', en: 'Update Card', fr: 'Changer Carte', es: 'Cambiar Tarjeta' })}
                    variant="secondary"
                    loading={cardUpdateMutation.isPending}
                    onPress={() => cardUpdateMutation.mutate()}
                  />
                </View>
              </View>
            </Card>
          ) : null}

          {/* Cancel or Reactivate Subscription Section */}
          {!subscription.cancel_at_period_end ? (
            <Card>
              {!showCancelConfirm ? (
                <Button
                  label="CANCEL SUBSCRIPTION"
                  variant="danger"
                  icon={<XCircle size={16} color={colors.danger} />}
                  onPress={() => setShowCancelConfirm(true)}
                />
              ) : (
                <View style={{ gap: spacing.sm }}>
                  <Text style={[typography.h3, { color: colors.danger }]}>
                    {pickLang(language, {
                      pt: 'Confirmar cancelamento da assinatura?',
                      en: 'Confirm subscription cancellation?',
                      fr: "Confirmer l'annulation de l'abonnement ?",
                      es: '¿Confirmar la cancelación de la suscripción?',
                    })}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    {pickLang(language, {
                      pt: `Nenhuma nova cobrança será efetuada após ${formatDateShort(subscription.current_period_end || subscription.next_billing_at, language)}. Pode reativar antes dessa data se mudar de ideias.`,
                      en: `No further charges will be made after ${formatDateShort(subscription.current_period_end || subscription.next_billing_at, language)}. You can reactivate anytime before then if you change your mind.`,
                      fr: `Aucun autre prélèvement après le ${formatDateShort(subscription.current_period_end || subscription.next_billing_at, language)}. Vous pouvez réactiver avant cette date.`,
                      es: `No se realizarán más cobros después del ${formatDateShort(subscription.current_period_end || subscription.next_billing_at, language)}. Puedes reactivar antes de esa fecha.`,
                    })}
                  </Text>
                  <View style={styles.actionRow}>
                    <View style={{ flex: 1 }}>
                      <Button
                        label={pickLang(language, { pt: 'Manter Assinatura', en: 'Keep Plan', fr: 'Garder', es: 'Mantener Plan' })}
                        variant="secondary"
                        onPress={() => setShowCancelConfirm(false)}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button
                        label={pickLang(language, { pt: 'Sim, Cancelar', en: 'Yes, Cancel', fr: 'Oui, Annuler', es: 'Sí, Cancelar' })}
                        variant="danger"
                        loading={cancelMutation.isPending}
                        onPress={() => cancelMutation.mutate()}
                      />
                    </View>
                  </View>
                </View>
              )}
            </Card>
          ) : (
            <Card style={{ backgroundColor: colors.warningBg, borderColor: colors.warning, gap: spacing.sm }}>
              <View style={styles.rowCenter}>
                <AlertTriangle size={18} color={colors.warning} />
                <Text style={[typography.h3, { color: colors.textPrimary, flex: 1 }]}>
                  {pickLang(language, {
                    pt: 'Cancelamento agendado — ainda pode reativar',
                    en: 'Cancellation scheduled — you can still reactivate',
                    fr: 'Annulation programmée — réactivation possible',
                    es: 'Cancelación programada — aún puedes reactivar',
                  })}
                </Text>
              </View>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, {
                  pt: `O seu plano permanece ativo até ${formatDateShort(subscription.ends_at || subscription.current_period_end, language)}. Se mudou de ideias, desfaça o cancelamento abaixo sem qualquer cobrança extra hoje.`,
                  en: `Your plan stays active until ${formatDateShort(subscription.ends_at || subscription.current_period_end, language)}. Changed your mind? Undo cancellation below with no extra charge today.`,
                  fr: `Votre forfait reste actif jusqu’au ${formatDateShort(subscription.ends_at || subscription.current_period_end, language)}. Annulez la résiliation ci-dessous sans frais supplémentaires aujourd’hui.`,
                  es: `Tu plan sigue activo hasta el ${formatDateShort(subscription.ends_at || subscription.current_period_end, language)}. ¿Cambiaste de opinión? Reactiva abajo sin cargos extra hoy.`,
                })}
              </Text>
              <Button
                label={pickLang(language, {
                  pt: 'Reativar Assinatura Agora',
                  en: 'Reactivate Subscription Now',
                  fr: 'Réactiver mon abonnement',
                  es: 'Reactivar Suscripción Ahora',
                })}
                variant="spark"
                loading={resumeMutation.isPending}
                onPress={() => resumeMutation.mutate()}
              />
            </Card>
          )}
        </>
      ) : (
        /* ================================================================= */
        /* STATE B: DAILY SOCIAL SUBSCRIPTION (Commercial Signup Flow)        */
        /* ================================================================= */
        <>
          {subscription && subscription.status === 'canceled' ? (
            <Card style={{ backgroundColor: colors.surfaceSubtle, borderColor: colors.accent, gap: spacing.xs }}>
              <View style={styles.rowCenter}>
                <Sparkles size={18} color={colors.accent} />
                <Text style={[typography.h3, { color: colors.textPrimary, flex: 1 }]}>
                  {pickLang(language, {
                    pt: 'A sua assinatura anterior foi cancelada',
                    en: 'Your previous subscription was canceled',
                    fr: 'Votre abonnement précédent a été annulé',
                    es: 'Tu suscripción anterior fue cancelada',
                  })}
                </Text>
              </View>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, {
                  pt: 'Pode assinar novamente quando quiser — basta escolher quantas publicações por dia pretende abaixo.',
                  en: 'You can subscribe again anytime — just pick how many daily posts you want below.',
                  fr: 'Vous pouvez vous réabonner à tout moment en choisissant votre forfait ci-dessous.',
                  es: 'Puedes suscribirte nuevamente cuando quieras eligiendo tu plan abajo.',
                })}
              </Text>
            </Card>
          ) : null}

          {isPendingConfirmation ? (
            <Card style={{ backgroundColor: colors.warningBg, borderColor: colors.warning }}>
              <View style={styles.rowCenter}>
                <AlertTriangle size={18} color={colors.warning} />
                <Text style={[typography.h3, { color: colors.warning, flex: 1 }]}>
                  {pickLang(language, {
                    pt: 'A aguardar confirmação oficial do Stripe',
                    en: 'Waiting for Stripe payment confirmation',
                    fr: 'En attente de confirmation Stripe',
                    es: 'Esperando confirmación oficial de Stripe',
                  })}
                </Text>
              </View>
              <Text style={[typography.caption, { color: colors.textPrimary }]}>
                {pickLang(language, {
                  pt: 'Se acabou de concluir o pagamento, toque abaixo para atualizar o estado. Se abandonou o checkout, pode iniciar novamente abaixo.',
                  en: 'If you just finished checkout, tap below to refresh. If you canceled checkout, you can start again below.',
                  fr: 'Si vous venez de payer, actualisez ci-dessous. Sinon, vous pouvez recommencer.',
                  es: 'Si acabas de pagar, actualiza abajo. Si cancelaste el pago, puedes empezar de nuevo.',
                })}
              </Text>
              <Button
                label={pickLang(language, { pt: 'Atualizar Estado', en: 'Refresh Status', fr: 'Actualiser', es: 'Actualizar Estado' })}
                variant="secondary"
                size="sm"
                loading={subQuery.isRefetching}
                onPress={() => void safeRefresh()}
              />
            </Card>
          ) : null}

          {/* Compact Above-the-Fold 1-Tap Plan Selector (No Scrolling Needed) */}
          <Card style={{ gap: spacing.sm }}>
            <View>
              <Text style={[typography.h2, { color: colors.textPrimary }]}>
                {pickLang(language, {
                  pt: 'Escolha o plano e ative com 1 clique',
                  en: 'Pick a plan & activate in 1 tap',
                  fr: 'Choisissez un forfait et activez en 1 clic',
                  es: 'Elige tu plan y actívalo en 1 clic',
                })}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                {pickLang(language, {
                  pt: 'Posts diários + Respostas IA · IG, FB, TikTok e Google · Cancele quando quiser',
                  en: 'Daily AI posts + Smart Replies · IG, FB, TikTok & Google · Cancel anytime',
                  fr: 'Posts IA quotidiens + Réponses IA · IG, FB, TikTok et Google · Sans engagement',
                  es: 'Posts IA diarios + Respuestas IA · IG, FB, TikTok y Google · Cancela cuando quieras',
                })}
              </Text>
            </View>

            {/* Compact 2-Column Plan Grid */}
            <View style={styles.planGrid}>
              {presets.map((qty) => {
                const selected = selectedDailyPosts === qty;
                const price = qty * unitPrice;
                const isPopular = qty === 2;
                return (
                  <Pressable
                    key={qty}
                    onPress={() => setSelectedDailyPosts(qty)}
                    style={[
                      styles.planTile,
                      {
                        borderColor: selected ? colors.accent : colors.border,
                        backgroundColor: selected ? colors.accentSoft : colors.surface,
                      },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>
                        {qty} {qty === 1 ? pickLang(language, { pt: 'Post/dia', en: 'Post/day', fr: 'Post/jour', es: 'Post/día' }) : pickLang(language, { pt: 'Posts/dia', en: 'Posts/day', fr: 'Posts/jour', es: 'Posts/día' })}
                      </Text>
                      {isPopular ? (
                        <StatusBadge
                          label={pickLang(language, { pt: 'Popular', en: 'Popular', fr: 'Populaire', es: 'Popular' })}
                          tone="accent"
                        />
                      ) : selected ? (
                        <CheckCircle2 size={16} color={colors.accent} />
                      ) : null}
                    </View>
                    <Text style={[typography.h2, { color: selected ? colors.accent : colors.textPrimary, marginTop: 4 }]}>
                      {formatMoney(price, pricing.currency)}
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>
                        /{pickLang(language, { pt: 'dia', en: 'day', fr: 'jour', es: 'día' })}
                      </Text>
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Compact Inline Custom Quantity Stepper */}
            <View style={[styles.inlineStepperRow, { borderTopColor: colors.border }]}>
              <Text style={[typography.caption, { color: colors.textSecondary, flex: 1 }]}>
                {pickLang(language, {
                  pt: `Personalizar (${pricing.min_daily_posts}–${pricing.max_daily_posts}/dia)`,
                  en: `Custom (${pricing.min_daily_posts}–${pricing.max_daily_posts}/day)`,
                  fr: `Personnaliser (${pricing.min_daily_posts}–${pricing.max_daily_posts}/j)`,
                  es: `Personalizar (${pricing.min_daily_posts}–${pricing.max_daily_posts}/día)`,
                })}
              </Text>
              <View style={styles.rowCenter}>
                <Pressable
                  onPress={() => setSelectedDailyPosts((q) => Math.max(pricing.min_daily_posts, q - 1))}
                  style={[styles.stepperBtnSm, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
                >
                  <Minus size={15} color={colors.textPrimary} />
                </Pressable>
                <Text style={[typography.h3, { color: colors.textPrimary, minWidth: 26, textAlign: 'center' }]}>
                  {selectedDailyPosts}
                </Text>
                <Pressable
                  onPress={() => setSelectedDailyPosts((q) => Math.min(pricing.max_daily_posts, q + 1))}
                  style={[styles.stepperBtnSm, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
                >
                  <Plus size={15} color={colors.textPrimary} />
                </Pressable>
              </View>
            </View>

            {/* Immediate 1-Tap Checkout CTA — Always Above the Fold */}
            <Button
              label={
                subscription?.status === 'canceled'
                  ? pickLang(language, {
                      pt: `Assinar Novamente — ${formatMoney(selectedDailyTotal, pricing.currency)}/dia`,
                      en: `Subscribe Again — ${formatMoney(selectedDailyTotal, pricing.currency)}/day`,
                      fr: `Se réabonner — ${formatMoney(selectedDailyTotal, pricing.currency)}/jour`,
                      es: `Suscribirme de Nuevo — ${formatMoney(selectedDailyTotal, pricing.currency)}/día`,
                    })
                  : pickLang(language, {
                      pt: `Subscrever Agora — ${formatMoney(selectedDailyTotal, pricing.currency)}/dia`,
                      en: `Subscribe Now — ${formatMoney(selectedDailyTotal, pricing.currency)}/day`,
                      fr: `S'abonner — ${formatMoney(selectedDailyTotal, pricing.currency)}/jour`,
                      es: `Suscribirme — ${formatMoney(selectedDailyTotal, pricing.currency)}/día`,
                    })
              }
              variant="spark"
              disabled={!data.stripe_configured}
              loading={checkoutMutation.isPending}
              onPress={() => checkoutMutation.mutate(selectedDailyPosts)}
            />

            <View style={styles.rowCenter}>
              <ShieldCheck size={14} color={colors.accent} />
              <Text style={[typography.micro, { color: colors.textSecondary, flex: 1 }]}>
                {pickLang(language, {
                  pt: `Cobrança automática diária (${formatMoney(selectedDailyTotal, pricing.currency)}/dia, próximo: ${tomorrowDate}) via Stripe. Cancele quando quiser.`,
                  en: `Billed automatically (${formatMoney(selectedDailyTotal, pricing.currency)}/day, next: ${tomorrowDate}) via Stripe. Cancel anytime.`,
                  fr: `Facturation quotidienne automatique (${formatMoney(selectedDailyTotal, pricing.currency)}/jour, prochain : ${tomorrowDate}) via Stripe. Annulez à tout moment.`,
                  es: `Cobro automático diario (${formatMoney(selectedDailyTotal, pricing.currency)}/día, próximo: ${tomorrowDate}) vía Stripe. Cancela cuando quieras.`,
                })}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14, paddingTop: 2 }}>
              <Pressable onPress={() => void Linking.openURL('https://www.zyvoerp.com/terms-of-service')}>
                <Text style={[typography.micro, { color: colors.textMuted, textDecorationLine: 'underline' }]}>
                  {pickLang(language, { pt: 'Termos de Uso', en: 'Terms of Use', fr: 'Conditions', es: 'Términos de Uso' })}
                </Text>
              </Pressable>
              <Text style={[typography.micro, { color: colors.textMuted }]}>·</Text>
              <Pressable onPress={() => void Linking.openURL('https://app.zyvoerp.com/privacy-policy')}>
                <Text style={[typography.micro, { color: colors.textMuted, textDecorationLine: 'underline' }]}>
                  {pickLang(language, { pt: 'Política de Privacidade', en: 'Privacy Policy', fr: 'Confidentialité', es: 'Privacidad' })}
                </Text>
              </Pressable>
            </View>
          </Card>
        </>
      )}

      {/* Payment History & Receipts */}
      {payments.length > 0 ? (
        <Card>
          <View style={styles.rowCenter}>
            <Receipt size={17} color={colors.accent} />
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {pickLang(language, { pt: 'Histórico de Pagamentos', en: 'Payment History', fr: 'Historique des Paiements', es: 'Historial de Pagos' })}
            </Text>
          </View>
          {payments.map((p, idx) => (
            <View
              key={p.id}
              style={[
                styles.paymentRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 14 }]}>
                  {formatMoney(p.amount_dollars, p.currency)} · {p.daily_posts_quantity} {p.daily_posts_quantity === 1 ? 'post/day' : 'posts/day'}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {formatDateShort(p.paid_at || p.created_at, language)}
                  {p.failure_message ? ` · ${p.failure_message}` : ''}
                </Text>
              </View>
              <View style={styles.rowCenter}>
                <StatusBadge
                  label={p.status.toUpperCase()}
                  tone={p.status === 'paid' ? 'success' : p.status === 'failed' ? 'danger' : 'neutral'}
                />
                {p.receipt_url ? (
                  <Pressable onPress={() => void Linking.openURL(p.receipt_url!)} style={{ padding: 4 }}>
                    <ExternalLink size={15} color={colors.accent} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  heroCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
  },
  aiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  aiPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  allowancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  customStepperWrap: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    gap: spacing.xs,
  },
  planGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  planTile: {
    width: '48.5%',
    paddingHorizontal: spacing.sm,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  inlineStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  stepperBtnSm: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 4,
  },
  stepperBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    marginTop: spacing.xs,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: 10,
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
