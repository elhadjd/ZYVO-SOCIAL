import React from 'react';
import { Modal, Platform, Pressable, ScrollView, StatusBar as RNStatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, Check, Sparkles, X } from 'lucide-react-native';
import type {
  DailySubscriptionAccess,
  DailySubscriptionPlanTier,
  SupportedLanguage,
} from '@zyvo/social-contracts';
import { Button, StatusBadge } from './ui';
import { radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { pickLang } from '../utils/formatters';

interface Props {
  visible: boolean;
  access?: DailySubscriptionAccess;
  plans?: DailySubscriptionPlanTier[];
  language: SupportedLanguage;
  onClose: () => void;
  onSelectPlan: (dailyPosts?: number) => void;
}

const DEFAULT_PLANS: DailySubscriptionPlanTier[] = [
  {
    code: 'starter',
    name: 'Starter',
    daily_posts: 1,
    daily_price_cents: 103,
    daily_price_dollars: 1.03,
    currency: 'USD',
    recommended: false,
    daily_replies_limit: 25,
    included_features: ['ai_content_creation', 'automatic_social_publishing', 'facebook_comment_replies', 'instagram_comment_replies', 'google_review_replies'],
    supported_networks: ['facebook_page', 'instagram_professional', 'google_business_profile', 'tiktok'],
  },
  {
    code: 'growth',
    name: 'Growth',
    daily_posts: 2,
    daily_price_cents: 206,
    daily_price_dollars: 2.06,
    currency: 'USD',
    recommended: true,
    daily_replies_limit: 50,
    included_features: ['ai_content_creation', 'automatic_social_publishing', 'facebook_comment_replies', 'instagram_comment_replies', 'google_review_replies'],
    supported_networks: ['facebook_page', 'instagram_professional', 'google_business_profile', 'tiktok'],
  },
  {
    code: 'professional',
    name: 'Professional',
    daily_posts: 3,
    daily_price_cents: 309,
    daily_price_dollars: 3.09,
    currency: 'USD',
    recommended: false,
    daily_replies_limit: 75,
    included_features: ['ai_content_creation', 'automatic_social_publishing', 'facebook_comment_replies', 'instagram_comment_replies', 'google_review_replies'],
    supported_networks: ['facebook_page', 'instagram_professional', 'google_business_profile', 'tiktok'],
  },
  {
    code: 'business',
    name: 'Business',
    daily_posts: 5,
    daily_price_cents: 515,
    daily_price_dollars: 5.15,
    currency: 'USD',
    recommended: false,
    daily_replies_limit: 125,
    included_features: ['ai_content_creation', 'automatic_social_publishing', 'facebook_comment_replies', 'instagram_comment_replies', 'google_review_replies'],
    supported_networks: ['facebook_page', 'instagram_professional', 'google_business_profile', 'tiktok'],
  },
];

export function SubscriptionPlansModal({
  visible,
  access,
  plans,
  language,
  onClose,
  onSelectPlan,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  // Never show acquisition modal when subscription is already active
  if (!visible || access?.has_active_subscription) {
    return null;
  }

  const isPastDue = Boolean(access?.requires_payment_action);
  const displayPlans = plans && plans.length > 0 ? plans : DEFAULT_PLANS;

  const benefits = [
    pickLang(language, { pt: 'Criação de conteúdo com IA', en: 'AI content creation', fr: 'Création de contenu IA', es: 'Creación de contenido con IA' }),
    pickLang(language, { pt: 'Publicação automática multi-rede', en: 'Automatic social publishing', fr: 'Publication sociale automatique', es: 'Publicación social automática' }),
    pickLang(language, { pt: 'Respostas a comentários do Facebook', en: 'Facebook comment replies', fr: 'Réponses commentaires Facebook', es: 'Respuestas a comentarios de Facebook' }),
    pickLang(language, { pt: 'Respostas a comentários do Instagram', en: 'Instagram comment replies', fr: 'Réponses commentaires Instagram', es: 'Respuestas a comentarios de Instagram' }),
    pickLang(language, { pt: 'Respostas a avaliações Google Reviews', en: 'Google customer review replies', fr: 'Réponses aux avis Google', es: 'Respuestas a reseñas de Google' }),
    pickLang(language, { pt: 'Sincronização centralizada com ZYVO ERP', en: 'Centralized social management', fr: 'Gestion sociale centralisée', es: 'Gestión social centralizada' }),
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View
        style={[
          styles.backdrop,
          {
            paddingTop: Math.max(insets.top + 12, Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) + 12 : 36),
          },
        ]}
      >
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              paddingBottom: Math.max(insets.bottom + 16, 28),
            },
          ]}
        >
          <View style={styles.topRow}>
            <View style={[styles.badge, { backgroundColor: isPastDue ? colors.dangerBg : colors.accentSoft }]}>
              {isPastDue ? (
                <AlertTriangle size={14} color={colors.danger} />
              ) : (
                <Sparkles size={14} color={colors.accent} />
              )}
              <Text style={[typography.micro, { color: isPastDue ? colors.danger : colors.accent }]}>
                {isPastDue ? 'PAYMENT ACTION REQUIRED' : 'ZYVO SOCIAL PLANS'}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceSubtle }]}
              accessibilityLabel="Close"
            >
              <X size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.md }}>
            {isPastDue ? (
              <>
                <Text style={[typography.h1, { color: colors.textPrimary }]}>
                  {pickLang(language, {
                    pt: 'Regularize o pagamento da sua assinatura.',
                    en: 'Update your payment method to resume service.',
                    fr: 'Régularisez votre paiement pour reprendre.',
                    es: 'Actualiza tu pago para reanudar el servicio.',
                  })}
                </Text>
                <Text style={[typography.body, { color: colors.textSecondary }]}>
                  {pickLang(language, {
                    pt: 'A última cobrança diária foi recusada. Atualize o seu cartão para reativar imediatamente as publicações automáticas e respostas inteligentes.',
                    en: 'Your latest daily payment was declined. Update your card to immediately restore automatic publishing and AI replies.',
                    fr: 'Votre dernier paiement quotidien a été refusé. Mettez à jour votre carte pour réactiver le service.',
                    es: 'Tu último cobro diario fue rechazado. Actualiza tu tarjeta para reanudar tus publicaciones y respuestas IA.',
                  })}
                </Text>
                <Button
                  label={pickLang(language, { pt: 'Atualizar Cartão Agora', en: 'Update Payment Method', fr: 'Mettre à jour la carte', es: 'Actualizar Tarjeta' })}
                  onPress={() => {
                    onClose();
                    onSelectPlan();
                  }}
                />
              </>
            ) : (
              <>
                <View style={{ gap: 6 }}>
                  <Text style={[typography.h1, { color: colors.textPrimary }]}>
                    Your business deserves to stay active online.
                  </Text>
                  <Text style={[typography.body, { color: colors.textSecondary }]}>
                    Create content, publish across your social networks and let AI help you respond to customers and reviews — automatically.
                  </Text>
                </View>

                <View style={[styles.benefitsBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  {benefits.map((item) => (
                    <View key={item} style={styles.benefitRow}>
                      <Check size={15} color={colors.success} />
                      <Text style={[typography.caption, { color: colors.textPrimary, flex: 1 }]}>{item}</Text>
                    </View>
                  ))}
                </View>

                <View style={{ gap: spacing.xs }}>
                  {displayPlans.map((plan) => (
                    <Pressable
                      key={plan.code}
                      onPress={() => {
                        onClose();
                        onSelectPlan(plan.daily_posts);
                      }}
                      style={[
                        styles.planCard,
                        {
                          backgroundColor: plan.recommended ? colors.accentSoft : colors.surface,
                          borderColor: plan.recommended ? colors.accent : colors.border,
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <View style={styles.planTitleRow}>
                          <Text style={[typography.h3, { color: colors.textPrimary }]}>{plan.name}</Text>
                          {plan.recommended ? <StatusBadge label="POPULAR" tone="info" /> : null}
                        </View>
                        <Text style={[typography.caption, { color: colors.textSecondary }]}>
                          {plan.daily_posts} {plan.daily_posts === 1 ? 'post/day' : 'posts/day'} · Up to {plan.daily_replies_limit} AI replies/day
                        </Text>
                        <Text style={[typography.micro, { color: colors.textMuted, marginTop: 2 }]}>
                          IG · FB · Google Reviews · TikTok
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[typography.h2, { color: colors.accent }]}>
                          ${plan.daily_price_dollars.toFixed(2)}
                        </Text>
                        <Text style={[typography.micro, { color: colors.textSecondary }]}>/day</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>

                <Button
                  label={pickLang(language, { pt: 'Ativar Plano Diário', en: 'Choose My Plan', fr: 'Activer mon forfait', es: 'Elegir Mi Plan' })}
                  onPress={() => {
                    onClose();
                    onSelectPlan(2);
                  }}
                />

                <Pressable onPress={onClose} style={{ alignItems: 'center', paddingVertical: 6 }}>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {pickLang(language, { pt: 'Continuar sem ativar agora', en: 'Not now', fr: 'Plus tard', es: 'Ahora no' })}
                  </Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitsBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 7,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  planTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
