import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Star,
  XCircle,
} from 'lucide-react-native';
import type {
  EngagementReplyMode,
  EngagementTone,
  NegativeReviewPolicy,
} from '@zyvo/social-contracts';
import { Button, Card, Chip, RefreshIconButton, Screen, StateView, StatusBadge } from '../src/components/ui';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { pickLang } from '../src/utils/formatters';

const TONES: Array<{ key: EngagementTone; label: string }> = [
  { key: 'professional', label: 'Professional' },
  { key: 'friendly', label: 'Friendly' },
  { key: 'elegant', label: 'Elegant' },
  { key: 'casual', label: 'Casual' },
  { key: 'premium', label: 'Premium' },
  { key: 'custom', label: 'Custom' },
];

const LANGUAGES = [
  { key: 'auto', label: 'Auto' },
  { key: 'en', label: 'EN' },
  { key: 'pt', label: 'PT' },
  { key: 'es', label: 'ES' },
  { key: 'fr', label: 'FR' },
];

export default function AiEngagementScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { language } = useAuthStore();
  const { colors } = useTheme();

  const [tab, setTab] = useState<'settings' | 'pending' | 'history'>('settings');
  const [enabled, setEnabled] = useState(false);
  const [facebookEnabled, setFacebookEnabled] = useState(true);
  const [instagramEnabled, setInstagramEnabled] = useState(true);
  const [googleEnabled, setGoogleEnabled] = useState(true);
  const [replyMode, setReplyMode] = useState<EngagementReplyMode>('manual_approval');
  const [tone, setTone] = useState<EngagementTone>('friendly');
  const [replyLang, setReplyLang] = useState<string>('auto');
  const [instructions, setInstructions] = useState<string>('');
  const [negPolicy, setNegPolicy] = useState<NegativeReviewPolicy>('manual_approval');
  const [editingReply, setEditingReply] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const settingsQuery = useQuery({
    queryKey: ['social-engagement-settings'],
    queryFn: () => apiClient.getEngagementSettings(),
  });

  const interactionsQuery = useQuery({
    queryKey: ['social-engagement-interactions', tab],
    queryFn: () =>
      apiClient.listEngagementInteractions(
        tab === 'pending'
          ? { status: 'awaiting_approval' }
          : tab === 'history'
            ? {}
            : { unanswered_only: true }
      ),
  });

  const payload = settingsQuery.data?.data;
  const settings = payload?.settings;
  const entitlements = payload?.entitlements;
  const metrics = payload?.metrics;

  useEffect(() => {
    if (!settings) return;
    setEnabled(settings.enabled);
    setFacebookEnabled(settings.facebook_enabled);
    setInstagramEnabled(settings.instagram_enabled);
    setGoogleEnabled(settings.google_reviews_enabled);
    setReplyMode(settings.reply_mode);
    setTone(settings.tone);
    setReplyLang(settings.language || 'auto');
    setInstructions(settings.custom_instructions ?? '');
    setNegPolicy(settings.negative_review_policy);
  }, [settings?.version]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiClient.updateEngagementSettings({
        enabled,
        facebook_enabled: facebookEnabled,
        instagram_enabled: instagramEnabled,
        google_reviews_enabled: googleEnabled,
        reply_mode: replyMode,
        tone,
        language: replyLang,
        custom_instructions: instructions.trim() || null,
        negative_review_policy: negPolicy,
        expected_version: settings?.version,
      }),
    onSuccess: async (res) => {
      setFeedback({ tone: 'success', text: res.message });
      await queryClient.invalidateQueries({ queryKey: ['social-engagement-settings'] });
      await queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err: Error) => {
      setFeedback({ tone: 'danger', text: err.message });
    },
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, text }: { id: number; text?: string }) =>
      apiClient.approveEngagementInteraction(id, text),
    onSuccess: async (res) => {
      setFeedback({ tone: 'success', text: res.message });
      await queryClient.invalidateQueries({ queryKey: ['social-engagement-interactions'] });
      await queryClient.invalidateQueries({ queryKey: ['social-engagement-settings'] });
    },
    onError: (err: Error) => setFeedback({ tone: 'danger', text: err.message }),
  });

  const ignoreMutation = useMutation({
    mutationFn: (id: number) => apiClient.ignoreEngagementInteraction(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['social-engagement-interactions'] });
      await queryClient.invalidateQueries({ queryKey: ['social-engagement-settings'] });
    },
  });

  const retryMutation = useMutation({
    mutationFn: (id: number) => apiClient.retryEngagementInteraction(id),
    onSuccess: async (res) => {
      setFeedback({ tone: 'success', text: res.message });
      await queryClient.invalidateQueries({ queryKey: ['social-engagement-interactions'] });
    },
    onError: (err: Error) => setFeedback({ tone: 'danger', text: err.message }),
  });

  const isRefreshing = settingsQuery.isRefetching || interactionsQuery.isRefetching;
  const handleRefresh = () => {
    void settingsQuery.refetch();
    void interactionsQuery.refetch();
  };

  if (settingsQuery.isLoading) {
    return (
      <Screen>
        <StateView kind="loading" message={pickLang(language, { pt: 'A carregar...', en: 'Loading...', fr: 'Chargement...', es: 'Cargando...' })} />
      </Screen>
    );
  }

  if (settingsQuery.isError || !payload || !settings) {
    return (
      <Screen>
        <StateView
          kind="error"
          title="AI Engagement & Auto Replies"
          message={(settingsQuery.error as Error | undefined)?.message}
          actionLabel="Retry"
          onAction={handleRefresh}
        />
      </Screen>
    );
  }

  const interactions = interactionsQuery.data?.data ?? [];
  const hasActiveSub = Boolean(payload.subscription_access?.has_active_subscription);
  const requiresPayment = Boolean(payload.subscription_access?.requires_payment_action);
  const connectedNetworks = payload.connected_networks ?? [];
  const dailyLimitReached =
    Boolean(entitlements && entitlements.daily_replies_limit > 0) &&
    (metrics?.auto_replies_today ?? 0) >= (entitlements?.daily_replies_limit ?? 0);

  return (
    <Screen refreshing={isRefreshing} onRefresh={handleRefresh}>
      {/* Top Bar */}
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.micro, { color: colors.accent }]}>SYNCED WITH ZYVO ERP</Text>
          <Text style={[typography.h2, { color: colors.textPrimary }]}>AI Engagement & Auto Replies</Text>
        </View>
        <RefreshIconButton refreshing={isRefreshing} onPress={handleRefresh} />
      </View>

      {requiresPayment ? (
        <Card style={{ backgroundColor: colors.dangerBg, borderColor: colors.danger }}>
          <Text style={[typography.h3, { color: colors.danger }]}>
            {pickLang(language, {
              pt: 'Pagamento pendente — respostas IA em pausa',
              en: 'Payment past due — AI Replies paused',
              fr: 'Paiement en retard — réponses IA en pause',
              es: 'Pago pendiente — respuestas IA en pausa',
            })}
          </Text>
          <Button label="Update Payment Method" onPress={() => router.push('/subscription')} />
        </Card>
      ) : !hasActiveSub ? (
        <Card style={{ backgroundColor: colors.warningBg, borderColor: colors.warning }}>
          <Text style={[typography.h3, { color: colors.warning }]}>
            {pickLang(language, {
              pt: 'Ative um plano diário para respostas inteligentes',
              en: 'Activate a daily plan to enable AI Replies',
              fr: 'Activez un forfait quotidien pour les réponses IA',
              es: 'Activa un plan diario para respuestas con IA',
            })}
          </Text>
          <Button label="View Daily Plans" onPress={() => router.push('/subscription')} />
        </Card>
      ) : null}

      {hasActiveSub && connectedNetworks.length === 0 ? (
        <Card style={{ backgroundColor: colors.surfaceSubtle, borderColor: colors.border }}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>
            {pickLang(language, {
              pt: 'Nenhuma rede social conectada',
              en: 'No social accounts connected',
              fr: 'Aucun réseau social connecté',
              es: 'Ninguna red social conectada',
            })}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {pickLang(language, {
              pt: 'Ligue Facebook, Instagram ou Google Business Profile para começar a responder automaticamente.',
              en: 'Connect Facebook, Instagram, or Google Business Profile to start replying to customers.',
              fr: 'Connectez Facebook, Instagram ou Google Business Profile pour répondre aux clients.',
              es: 'Conecta Facebook, Instagram o Google Business Profile para responder a clientes.',
            })}
          </Text>
          <Button label="Connect Social Accounts" variant="secondary" onPress={() => router.push('/(tabs)/accounts')} />
        </Card>
      ) : null}

      {dailyLimitReached ? (
        <Card style={{ backgroundColor: colors.warningBg, borderColor: colors.warning }}>
          <Text style={[typography.caption, { color: colors.warning, fontWeight: '700' }]}>
            Daily AI reply limit reached ({entitlements?.daily_replies_limit}/day). Upgrade your daily plan for higher volume.
          </Text>
        </Card>
      ) : null}

      {feedback ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: feedback.tone === 'success' ? colors.successBg : colors.dangerBg },
          ]}
        >
          {feedback.tone === 'success' ? (
            <CheckCircle2 size={17} color={colors.success} />
          ) : (
            <XCircle size={17} color={colors.danger} />
          )}
          <Text
            style={[
              typography.caption,
              { flex: 1, color: feedback.tone === 'success' ? colors.success : colors.danger, fontWeight: '600' },
            ]}
          >
            {feedback.text}
          </Text>
        </View>
      ) : null}

      {/* KPI Strip */}
      {metrics ? (
        <View style={styles.kpiRow}>
          <View style={[styles.kpiTile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[typography.h2, { color: colors.accent }]}>{metrics.pending_approval}</Text>
            <Text style={[typography.micro, { color: colors.textSecondary }]}>PENDING</Text>
          </View>
          <View style={[styles.kpiTile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[typography.h2, { color: colors.success }]}>{metrics.auto_replies_today}</Text>
            <Text style={[typography.micro, { color: colors.textSecondary }]}>AUTO TODAY</Text>
          </View>
          <View style={[styles.kpiTile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>{metrics.new_reviews}</Text>
            <Text style={[typography.micro, { color: colors.textSecondary }]}>NEW REVIEWS</Text>
          </View>
        </View>
      ) : null}

      {/* Tabs */}
      <View style={styles.chipRow}>
        <Chip label="Settings" selected={tab === 'settings'} onPress={() => setTab('settings')} />
        <Chip
          label={`Pending (${metrics?.pending_approval ?? 0})`}
          selected={tab === 'pending'}
          onPress={() => setTab('pending')}
        />
        <Chip label="History" selected={tab === 'history'} onPress={() => setTab('history')} />
      </View>

      {/* TAB 1: SETTINGS */}
      {tab === 'settings' ? (
        <>
          <Card>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>Enable AI Engagement</Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Automatically synced with Facebook & Google Marketing in ZYVO ERP (v{settings.version})
                </Text>
              </View>
              <Switch value={enabled} onValueChange={setEnabled} />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.switchRow}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>Facebook Page Comments</Text>
              <Switch value={facebookEnabled} onValueChange={setFacebookEnabled} disabled={!entitlements?.facebook_replies} />
            </View>
            <View style={styles.switchRow}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>Instagram Comments</Text>
              <Switch value={instagramEnabled} onValueChange={setInstagramEnabled} disabled={!entitlements?.instagram_replies} />
            </View>
            <View style={styles.switchRow}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>Google Business Reviews</Text>
              <Switch value={googleEnabled} onValueChange={setGoogleEnabled} disabled={!entitlements?.google_reviews_replies} />
            </View>
          </Card>

          <Card>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>Reply Mode</Text>
            <View style={styles.chipRow}>
              <Chip
                label="Manual Approval"
                selected={replyMode === 'manual_approval'}
                onPress={() => setReplyMode('manual_approval')}
              />
              <Chip
                label="Automatic"
                selected={replyMode === 'automatic'}
                onPress={() => setReplyMode('automatic')}
              />
            </View>

            <Text style={[typography.h3, { color: colors.textPrimary, marginTop: spacing.xs }]}>
              Negative Reviews (1–3 Stars)
            </Text>
            <View style={styles.chipRow}>
              <Chip
                label="Always Manual Approval"
                selected={negPolicy === 'manual_approval'}
                onPress={() => setNegPolicy('manual_approval')}
              />
              <Chip
                label="Auto Empathetic"
                selected={negPolicy === 'auto_empathetic'}
                onPress={() => setNegPolicy('auto_empathetic')}
              />
            </View>

            <Text style={[typography.h3, { color: colors.textPrimary, marginTop: spacing.xs }]}>Brand Tone</Text>
            <View style={styles.chipRow}>
              {TONES.map((item) => (
                <Chip
                  key={item.key}
                  label={item.label}
                  selected={tone === item.key}
                  onPress={() => setTone(item.key)}
                />
              ))}
            </View>

            <Text style={[typography.h3, { color: colors.textPrimary, marginTop: spacing.xs }]}>Reply Language</Text>
            <View style={styles.chipRow}>
              {LANGUAGES.map((l) => (
                <Chip
                  key={l.key}
                  label={l.label}
                  selected={replyLang === l.key}
                  onPress={() => setReplyLang(l.key)}
                />
              ))}
            </View>

            <Text style={[typography.h3, { color: colors.textPrimary, marginTop: spacing.xs }]}>
              Custom AI Instructions
            </Text>
            <TextInput
              value={instructions}
              onChangeText={setInstructions}
              multiline
              placeholder="e.g. Mention our support email support@mybusiness.com for complaints."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { color: colors.textPrimary, backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              ]}
            />

            <Button
              label="Save & Sync with ZYVO ERP"
              loading={saveMutation.isPending}
              onPress={() => saveMutation.mutate()}
            />
          </Card>
        </>
      ) : null}

      {/* TAB 2 & 3: PENDING APPROVALS & HISTORY */}
      {tab !== 'settings' ? (
        interactions.length === 0 ? (
          <Card>
            <View style={{ alignItems: 'center', gap: 6, paddingVertical: spacing.md }}>
              <MessageSquare size={24} color={colors.textMuted} />
              <Text style={[typography.h3, { color: colors.textPrimary }]}>No interactions yet</Text>
              <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center' }]}>
                New Facebook comments, Instagram comments, and Google Business reviews will appear here automatically.
              </Text>
            </View>
          </Card>
        ) : (
          interactions.map((item) => {
            const draft = editingReply[item.id] ?? item.ai_suggested_reply ?? item.final_reply_text ?? '';
            return (
              <Card key={item.id}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowCenter}>
                    <StatusBadge
                      label={item.platform.replace('_', ' ').toUpperCase()}
                      tone="info"
                    />
                    {item.star_rating ? (
                      <View style={styles.rowCenter}>
                        <Star size={13} color={colors.warning} />
                        <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>
                          {item.star_rating}/5
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <StatusBadge
                    label={item.status.replace('_', ' ').toUpperCase()}
                    tone={
                      item.status === 'published'
                        ? 'success'
                        : item.status === 'failed'
                          ? 'danger'
                          : 'warning'
                    }
                  />
                </View>

                <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 14 }]}>
                  {item.author_name || 'Customer'}
                </Text>
                <Text style={[typography.body, { color: colors.textSecondary }]}>
                  {item.content_text || '(No text)'}
                </Text>

                {item.is_sensitive ? (
                  <View style={[styles.rowCenter, { backgroundColor: colors.warningBg, padding: 8, borderRadius: radius.sm }]}>
                    <ShieldAlert size={14} color={colors.warning} />
                    <Text style={[typography.micro, { color: colors.warning }]}>
                      FLAGGED FOR MANUAL REVIEW
                    </Text>
                  </View>
                ) : null}

                {item.status === 'awaiting_approval' ? (
                  <>
                    <View style={styles.rowCenter}>
                      <Sparkles size={14} color={colors.accent} />
                      <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
                        AI Suggested Reply (editable)
                      </Text>
                    </View>
                    <TextInput
                      value={draft}
                      onChangeText={(txt) => setEditingReply((prev) => ({ ...prev, [item.id]: txt }))}
                      multiline
                      style={[
                        styles.input,
                        { color: colors.textPrimary, backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                      ]}
                    />
                    <View style={styles.actionRow}>
                      <View style={{ flex: 1 }}>
                        <Button
                          label="Approve & Publish"
                          loading={approveMutation.isPending}
                          onPress={() => approveMutation.mutate({ id: item.id, text: draft })}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Button
                          label="Ignore"
                          variant="secondary"
                          onPress={() => ignoreMutation.mutate(item.id)}
                        />
                      </View>
                    </View>
                  </>
                ) : item.final_reply_text ? (
                  <View style={[styles.replyBox, { backgroundColor: colors.surfaceSubtle }]}>
                    <Text style={[typography.caption, { color: colors.textPrimary }]}>{item.final_reply_text}</Text>
                  </View>
                ) : null}

                {item.status === 'failed' ? (
                  <View style={{ gap: 6 }}>
                    {item.last_error ? (
                      <Text style={[typography.caption, { color: colors.danger }]}>{item.last_error}</Text>
                    ) : null}
                    <Button
                      label="Retry Publishing Reply"
                      variant="secondary"
                      icon={<RefreshCw size={15} color={colors.textPrimary} />}
                      loading={retryMutation.isPending}
                      onPress={() => retryMutation.mutate(item.id)}
                    />
                  </View>
                ) : null}
              </Card>
            );
          })
        )
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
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
    gap: 8,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  kpiRow: { flexDirection: 'row', gap: spacing.sm },
  kpiTile: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  divider: { height: 1, marginVertical: 4 },
  input: {
    minHeight: 74,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  replyBox: { padding: spacing.sm, borderRadius: radius.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
