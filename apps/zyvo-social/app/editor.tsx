import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react-native';
import {
  PLATFORM_META,
  type AdaptationMode,
  type ContentFormat,
  type ContentPlatform,
  type DestinationValidationItem,
  type PlatformAdaptation,
  type SocialPlatform,
  type SocialPublication,
} from '@zyvo/social-contracts';
import { ApiError } from '../src/api/client';
import { AiFillButton } from '../src/components/AiFillButton';
import { Button, Card, Chip, Input, PageHeader, Screen, StateView, StatusBadge } from '../src/components/ui';
import { getDictionary } from '../src/i18n/translations';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { getSecureItem, setSecureItem } from '../src/store/storage';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { buildSmartSchedulePresets, pickLang } from '../src/utils/formatters';

const LAST_DEST_KEY = 'zyvo_social_last_destinations';
const SOCIAL_PLATFORMS: SocialPlatform[] = [
  'instagram_professional',
  'facebook_page',
  'google_business_profile',
  'tiktok',
];
const PLATFORM_MARKS: Record<SocialPlatform, string> = {
  google_business_profile: 'G',
  facebook_page: 'f',
  instagram_professional: 'IG',
  tiktok: '♪',
};
const FALLBACK_HERO = require('../assets/demo/espresso.jpg');

type EditorView = 'compose' | 'destinations' | 'validation' | 'results';

export default function ContentEditorScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string; view?: string }>();
  const contentId = params.id ? Number(params.id) : null;
  const { language, token } = useAuthStore();
  const { colors, isDark } = useTheme();
  const t = getDictionary(language);
  const pt = language === 'pt';

  const [view, setView] = useState<EditorView>(
    params.view === 'destinations' || params.view === 'validation' || params.view === 'results'
      ? params.view
      : 'compose'
  );
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');
  const [cta, setCta] = useState('');
  const [platform, setPlatform] = useState<ContentPlatform>('multi');
  const [format, setFormat] = useState<ContentFormat>('post');
  const [adaptationMode, setAdaptationMode] = useState<AdaptationMode>('auto');
  const [adaptations, setAdaptations] = useState<Partial<Record<SocialPlatform, PlatformAdaptation>>>({});
  const [activeTab, setActiveTab] = useState<'master' | SocialPlatform>('master');
  const [selectedAccountIds, setSelectedAccountIds] = useState<number[]>([]);
  const [scheduledAt, setScheduledAt] = useState('');
  const [timezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [validationResults, setValidationResults] = useState<DestinationValidationItem[]>([]);
  const [batchResults, setBatchResults] = useState<{
    overallStatus: string;
    created: SocialPublication[];
    errors: Array<{ social_account_id: number; account_name?: string; platform: SocialPlatform; message: string }>;
  } | null>(null);

  useEffect(() => {
    if (params.view === 'compose' || params.view === 'destinations' || params.view === 'validation' || params.view === 'results') {
      setView(params.view);
    }
  }, [params.view]);

  const contentQuery = useQuery({
    queryKey: ['social-content', contentId],
    queryFn: () => apiClient.getContent(contentId as number),
    enabled: Boolean(contentId),
  });

  const accountsQuery = useQuery({
    queryKey: ['social-accounts'],
    queryFn: () => apiClient.getAccounts(),
  });

  const pubsQuery = useQuery({
    queryKey: ['social-publications', 'results-view'],
    queryFn: () => apiClient.listPublications(),
    enabled: view === 'results',
  });

  useEffect(() => {
    const item = contentQuery.data?.data;
    if (!item) return;
    setTitle(item.title);
    setBody(item.body);
    setHashtagsText((item.hashtags ?? []).join(', '));
    setCta(item.call_to_action ?? '');
    setPlatform(item.platform);
    setFormat(item.content_format);
    setAdaptations(item.platform_adaptations ?? {});
  }, [contentQuery.data]);

  const allAccounts = accountsQuery.data?.accounts ?? [];
  const publishableAccounts = useMemo(
    () => allAccounts.filter((a) => a.publishing_enabled && a.connection_status === 'publishing_enabled'),
    [allAccounts]
  );
  const unavailableAccounts = useMemo(
    () => allAccounts.filter((a) => !(a.publishing_enabled && a.connection_status === 'publishing_enabled')),
    [allAccounts]
  );

  // Restore last selected destinations (convenience memory) without ever auto-publishing
  useEffect(() => {
    if (publishableAccounts.length === 0 || selectedAccountIds.length > 0) return;
    getSecureItem(LAST_DEST_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as number[];
          const validIds = parsed.filter((id) => publishableAccounts.some((a) => a.id === id));
          if (validIds.length > 0) {
            setSelectedAccountIds(validIds);
            return;
          }
        }
        setSelectedAccountIds(publishableAccounts.map((a) => a.id));
      })
      .catch(() => setSelectedAccountIds(publishableAccounts.map((a) => a.id)));
  }, [publishableAccounts.length]);

  const updateSelection = (next: number[]) => {
    setSelectedAccountIds(next);
    void setSecureItem(LAST_DEST_KEY, JSON.stringify(next));
  };

  const toggleAccount = (id: number) => {
    updateSelection(
      selectedAccountIds.includes(id)
        ? selectedAccountIds.filter((x) => x !== id)
        : [...selectedAccountIds, id]
    );
  };

  const selectByPlatform = (p: SocialPlatform) => {
    const ids = publishableAccounts.filter((a) => a.platform === p).map((a) => a.id);
    if (ids.length === 0) return;
    const allSelected = ids.every((id) => selectedAccountIds.includes(id));
    if (allSelected) {
      updateSelection(selectedAccountIds.filter((id) => !ids.includes(id)));
    } else {
      updateSelection(Array.from(new Set([...selectedAccountIds, ...ids])));
    }
  };

  const validateMutation = useMutation({
    mutationFn: async () => {
      if (!contentId) throw new Error('Save content first.');
      const targetIds = selectedAccountIds.length > 0 ? selectedAccountIds : allAccounts.map((a) => a.id);
      return apiClient.validateDestinations({
        social_content_id: contentId,
        social_account_ids: targetIds,
        adaptation_mode: adaptationMode,
      });
    },
    onSuccess: (res) => {
      setValidationResults(res.destinations);
    },
  });

  useEffect(() => {
    if (view === 'validation' && contentId && allAccounts.length > 0 && validationResults.length === 0 && !validateMutation.isPending) {
      validateMutation.mutate();
    }
  }, [view, contentId, allAccounts.length]);

  const updateAdaptationBody = (plat: SocialPlatform, text: string) => {
    setAdaptations((prev) => ({
      ...prev,
      [plat]: {
        body: text,
        hashtags: prev[plat]?.hashtags ?? hashtagsText.split(',').map((s) => s.trim()).filter(Boolean),
        call_to_action: prev[plat]?.call_to_action ?? cta,
      },
    }));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const hashtags = hashtagsText.split(',').map((s) => s.trim()).filter(Boolean);
      if (contentId) {
        return apiClient.updateContent(contentId, {
          title: title.trim(),
          body: body.trim(),
          hashtags,
          call_to_action: cta.trim() || undefined,
          platform,
          content_format: format,
          platform_adaptations: adaptations,
        });
      }
      return apiClient.createContent({
        title: title.trim(),
        body: body.trim(),
        hashtags,
        call_to_action: cta.trim() || undefined,
        platform,
        content_format: format,
        language,
      });
    },
    onSuccess: (res) => {
      setFeedback(pt ? 'Alterações guardadas.' : 'Changes saved.');
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
      if (!contentId) {
        router.replace({ pathname: '/editor', params: { id: String(res.data.id) } });
      }
    },
    onError: (err) => setFeedback(err instanceof ApiError ? err.message : (err as Error).message),
  });

  const regenImageMutation = useMutation({
    mutationFn: () => {
      const prompt =
        contentQuery.data?.data.metadata?.suggested_image_prompt ||
        `Marketing visual for ${title || 'business campaign'}: ${body.slice(0, 180)}`;
      return apiClient.generateImage({
        prompt,
        social_content_id: contentId,
        idempotency_key: `regen-img-${contentId}-${Date.now()}`,
      });
    },
    onSuccess: () => {
      setFeedback(pt ? 'Nova imagem gerada e anexada.' : 'New image generated and attached.');
      void queryClient.invalidateQueries({ queryKey: ['social-content', contentId] });
    },
    onError: (err) => setFeedback(err instanceof ApiError ? err.message : (err as Error).message),
  });

  const batchPublishMutation = useMutation({
    mutationFn: async (mode: 'now' | 'schedule') => {
      if (!contentId || selectedAccountIds.length === 0) {
        throw new Error(pt ? 'Selecione pelo menos um destino elegível.' : 'Select at least one eligible destination.');
      }
      return apiClient.batchPublish({
        social_content_id: contentId,
        social_account_ids: selectedAccountIds,
        scheduled_at: mode === 'schedule' ? scheduledAt.trim() : null,
        timezone,
        adaptation_mode: adaptationMode,
        idempotency_key: `batch-${contentId}-${mode === 'schedule' ? scheduledAt : Date.now()}`,
      });
    },
    onSuccess: (res) => {
      setBatchResults({
        overallStatus: res.overall_status || (res.errors.length > 0 ? 'partial_success' : 'all_accepted'),
        created: res.data,
        errors: res.errors,
      });
      setView('results');
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err) => setFeedback(err instanceof ApiError ? err.message : (err as Error).message),
  });

  const retrySingleMutation = useMutation({
    mutationFn: (pubId: number) => apiClient.retryPublication(pubId),
    onSuccess: () => {
      setFeedback(pt ? 'Destino reenviado para fila sem duplicar os restantes.' : 'Failed destination requeued without duplicating others.');
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiClient.deleteContent(contentId as number),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      router.back();
    },
  });

  if (contentId && contentQuery.isLoading) {
    return (
      <Screen>
        <StateView kind="loading" message={t.common.loading} />
      </Screen>
    );
  }

  const firstAsset = contentQuery.data?.data.assets?.[0];
  const variations = contentQuery.data?.data.variations ?? [];
  const displayedPublications = batchResults?.created ?? pubsQuery.data?.data ?? [];

  return (
    <Screen>
      <PageHeader
        title={pickLang(language, { pt: 'Editar Publicação', en: 'Edit Post', fr: 'Modifier le post', es: 'Editar publicación' })}
        subtitle={
          pt
            ? `${selectedAccountIds.length} destino(s) · ${adaptationMode === 'auto' ? 'IA adapta cada rede' : 'Mesmo texto'}`
            : `${selectedAccountIds.length} target(s) · ${adaptationMode === 'auto' ? 'AI auto-adapts' : 'Same copy'}`
        }
        onBack={() => router.back()}
        right={
          contentId ? (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/preview', params: { id: String(contentId), platform: 'instagram_professional' } })
              }
              style={[styles.previewPill, { backgroundColor: colors.accentSoft }]}
            >
              <Eye size={14} color={colors.accent} />
              <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>Preview</Text>
            </Pressable>
          ) : null
        }
      />

      {/* 4-Step Progressive Disclosure Bar */}
      <View style={[styles.segmentBar, { backgroundColor: colors.surfaceSubtle }]}>
        {(
          [
            ['compose', pt ? 'Conteúdo' : 'Copy'],
            ['destinations', pt ? `Destinos (${selectedAccountIds.length})` : `Targets (${selectedAccountIds.length})`],
            ['validation', pt ? 'Validar' : 'Validate'],
            ['results', pt ? 'Resultados' : 'Results'],
          ] as Array<[EditorView, string]>
        ).map(([key, label]) => {
          const active = view === key;
          return (
            <Pressable
              key={key}
              onPress={() => setView(key)}
              style={[styles.segmentItem, active && { backgroundColor: isDark ? colors.surfaceElevated : colors.surface }]}
            >
              <Text
                style={[
                  typography.micro,
                  { color: active ? colors.textPrimary : colors.textSecondary, fontWeight: active ? '700' : '600' },
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {feedback ? (
        <Card style={{ backgroundColor: colors.accentSoft }}>
          <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>{feedback}</Text>
        </Card>
      ) : null}

      {/* VIEW 1: COMPOSE + ADAPTATION MODE */}
      {view === 'compose' && (
        <View style={{ gap: 14 }}>
          {firstAsset && token ? (
            <View style={styles.heroMedia}>
              <Image
                source={{ uri: apiClient.getAssetFileUrl(firstAsset.id), headers: { Authorization: `Bearer ${token}` } }}
                style={styles.fillImg}
                resizeMode="cover"
              />
              {contentId ? (
                <Pressable onPress={() => regenImageMutation.mutate()} style={styles.regenBtn}>
                  <RefreshCw size={13} color="#FFFFFF" />
                  <Text style={styles.regenText}>
                    {regenImageMutation.isPending ? '...' : pt ? 'Regenerar Imagem IA' : 'Regenerate Image'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {pickLang(language, { pt: 'Sem imagem associada', en: 'No visual attached yet', fr: 'Aucun visuel associé', es: 'Sin imagen adjunta' })}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {pickLang(language, { pt: 'Gera um visual profissional em 1 toque com IA.', en: 'Generate a studio visual in 1 tap with AI.', fr: 'Générez un visuel pro en 1 clic.', es: 'Genera una imagen profesional en 1 toque.' })}
                </Text>
              </View>
              {contentId ? (
                <Button
                  label={regenImageMutation.isPending ? '...' : pickLang(language, { pt: 'Gerar IA', en: 'AI Image', fr: 'Image IA', es: 'Imagen IA' })}
                  size="sm"
                  variant="spark"
                  onPress={() => regenImageMutation.mutate()}
                />
              ) : null}
            </Card>
          )}

          <Card style={{ gap: 12 }}>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {pt ? 'MODO DE DISTRIBUIÇÃO' : 'DISTRIBUTION MODE'}
            </Text>
            <View style={styles.chipWrap}>
              <Chip
                label={pt ? '✦ Adaptação automática IA' : '✦ AI Auto-Adapt'}
                selected={adaptationMode === 'auto'}
                onPress={() => setAdaptationMode('auto')}
              />
              <Chip
                label={pt ? 'Mesmo texto em todas' : 'Same content everywhere'}
                selected={adaptationMode === 'same_content'}
                onPress={() => setAdaptationMode('same_content')}
              />
            </View>

            <Input
              label={t.editor.postTitle}
              labelRight={
                <AiFillButton
                  field="title"
                  currentValue={title}
                  context={{ body, cta }}
                  language={language}
                  onFilled={setTitle}
                  onError={setFeedback}
                />
              }
              value={title}
              onChangeText={setTitle}
              placeholder={pt ? 'Título da campanha' : 'Campaign headline'}
            />

            <View style={styles.chipWrap}>
              <Chip label="Master" selected={activeTab === 'master'} onPress={() => setActiveTab('master')} />
              {SOCIAL_PLATFORMS.map((p) => (
                <Chip
                  key={p}
                  label={PLATFORM_META[p].shortLabel}
                  selected={activeTab === p}
                  onPress={() => setActiveTab(p)}
                />
              ))}
            </View>

            {activeTab === 'master' ? (
              <Input
                label={t.editor.body}
                labelRight={
                  <AiFillButton
                    field="body"
                    currentValue={body}
                    context={{ title, cta }}
                    language={language}
                    onFilled={setBody}
                    onError={setFeedback}
                  />
                }
                value={body}
                onChangeText={setBody}
                multiline
                placeholder={pt ? 'Escreva a legenda da publicação...' : 'Write your post copy...'}
              />
            ) : (
              <Input
                label={`${PLATFORM_META[activeTab].label} · ${(adaptations[activeTab]?.body ?? body).length}/${PLATFORM_META[activeTab].maxChars}`}
                labelRight={
                  <AiFillButton
                    field="body"
                    currentValue={adaptations[activeTab]?.body ?? body}
                    context={{ title, platform: activeTab, cta }}
                    language={language}
                    onFilled={(v) => updateAdaptationBody(activeTab, v)}
                    onError={setFeedback}
                  />
                }
                value={adaptations[activeTab]?.body ?? body}
                onChangeText={(txt) => updateAdaptationBody(activeTab, txt)}
                multiline
              />
            )}

            <Input
              label={t.editor.hashtags}
              labelRight={
                <AiFillButton
                  field="hashtags"
                  currentValue={hashtagsText}
                  context={{ title, body }}
                  language={language}
                  onFilled={(v) => setHashtagsText(v.split(/\s+/).join(', '))}
                  onError={setFeedback}
                />
              }
              value={hashtagsText}
              onChangeText={setHashtagsText}
              placeholder="#brand, #offer"
            />
            <Input
              label={t.editor.cta}
              labelRight={
                <AiFillButton
                  field="cta"
                  currentValue={cta}
                  context={{ title, body }}
                  language={language}
                  onFilled={setCta}
                  onError={setFeedback}
                />
              }
              value={cta}
              onChangeText={setCta}
              placeholder={pt ? 'Saiba mais' : 'Learn more'}
            />

            {variations.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  {pt ? 'VARIAÇÕES IA (TOQUE PARA APLICAR)' : 'AI VARIATIONS (TAP TO APPLY)'}
                </Text>
                <View style={styles.chipWrap}>
                  {variations.map((v, i) => (
                    <Chip
                      key={i}
                      label={v.angle || `Variation ${i + 1}`}
                      onPress={() => {
                        if (v.title) setTitle(v.title);
                        setBody(v.body);
                        setActiveTab('master');
                      }}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Button
                  label={saveMutation.isPending ? t.editor.saving : t.editor.save}
                  variant="secondary"
                  loading={saveMutation.isPending}
                  disabled={!title.trim() || !body.trim()}
                  onPress={() => saveMutation.mutate()}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label={pt ? 'Escolher destinos →' : 'Choose targets →'}
                  variant="spark"
                  onPress={() => setView('destinations')}
                />
              </View>
            </View>
          </Card>

          {contentId ? (
            <Button
              label={t.editor.delete}
              variant="danger"
              icon={<Trash2 size={15} color={colors.danger} />}
              loading={deleteMutation.isPending}
              onPress={() => deleteMutation.mutate()}
            />
          ) : null}
        </View>
      )}

      {/* VIEW 2: SMART MULTI-DESTINATION SELECTOR */}
      {view === 'destinations' && (
        <View style={{ gap: 14 }}>
          <Card style={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <Text style={[typography.h2, { color: colors.textPrimary }]}>
                {pt ? 'Selecionar destinos' : 'Select destinations'}
              </Text>
              <StatusBadge label={`${selectedAccountIds.length}/${publishableAccounts.length}`} tone="accent" />
            </View>

            <View style={styles.chipWrap}>
              <Chip
                label={pt ? 'Todos elegíveis' : 'All eligible'}
                selected={selectedAccountIds.length === publishableAccounts.length && publishableAccounts.length > 0}
                onPress={() => updateSelection(publishableAccounts.map((a) => a.id))}
              />
              {SOCIAL_PLATFORMS.map((p) => {
                const count = publishableAccounts.filter((a) => a.platform === p).length;
                if (count === 0) return null;
                return (
                  <Chip
                    key={p}
                    label={`${PLATFORM_META[p].shortLabel} (${count})`}
                    selected={publishableAccounts
                      .filter((a) => a.platform === p)
                      .every((a) => selectedAccountIds.includes(a.id))}
                    onPress={() => selectByPlatform(p)}
                  />
                );
              })}
              <Chip label={pt ? 'Limpar' : 'Clear'} selected={false} onPress={() => updateSelection([])} />
            </View>

            <View style={{ gap: 10 }}>
              {publishableAccounts.map((acc) => {
                const selected = selectedAccountIds.includes(acc.id);
                const meta = PLATFORM_META[acc.platform];
                return (
                  <Pressable
                    key={acc.id}
                    onPress={() => toggleAccount(acc.id)}
                    style={[
                      styles.destCard,
                      {
                        backgroundColor: selected
                          ? isDark
                            ? 'rgba(123,105,255,0.16)'
                            : '#F5F3FF'
                          : colors.surfaceSubtle,
                        borderColor: selected ? colors.accent : 'transparent',
                        borderWidth: 1.5,
                      },
                    ]}
                  >
                    <View style={[styles.platBadgeSm, { backgroundColor: meta.accentColor }]}>
                      <Text style={styles.platMarkSm}>{PLATFORM_MARKS[acc.platform]}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                        {acc.account_name ?? acc.external_account_id}
                      </Text>
                      <Text style={[typography.micro, { color: colors.textSecondary }]}>
                        {meta.shortLabel} {acc.account_handle ? `· ${acc.account_handle}` : ''}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.checkDot,
                        {
                          backgroundColor: selected ? colors.accent : 'transparent',
                          borderColor: selected ? colors.accent : colors.borderStrong,
                        },
                      ]}
                    >
                      {selected ? <Check size={13} color="#FFFFFF" strokeWidth={3} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {unavailableAccounts.length > 0 ? (
              <View style={{ gap: 8, marginTop: 6 }}>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  {pt ? 'INDISPONÍVEIS PARA PUBLICAÇÃO' : 'UNAVAILABLE DESTINATIONS'}
                </Text>
                {unavailableAccounts.map((acc) => {
                  const meta = PLATFORM_META[acc.platform];
                  return (
                    <View key={acc.id} style={[styles.destCard, { backgroundColor: colors.surfaceSubtle, opacity: 0.7 }]}>
                      <View style={[styles.platBadgeSm, { backgroundColor: meta.accentColor }]}>
                        <Text style={styles.platMarkSm}>{PLATFORM_MARKS[acc.platform]}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                          {acc.account_name ?? acc.external_account_id}
                        </Text>
                        <Text style={[typography.micro, { color: colors.danger }]}>
                          {acc.last_error || t.accounts.statuses[acc.connection_status]}
                        </Text>
                      </View>
                      <AlertCircle size={16} color={colors.warning} />
                    </View>
                  );
                })}
              </View>
            ) : null}
          </Card>

          <Card style={{ gap: 12 }}>
            <View style={{ gap: 6 }}>
              <Text style={[typography.label, { color: colors.textSecondary }]}>
                {pickLang(language, {
                  pt: 'Quando publicar? (1 toque)',
                  en: 'When to publish? (1 tap)',
                  fr: 'Quand publier ? (1 clic)',
                  es: '¿Cuándo publicar? (1 toque)',
                })}
              </Text>
              <View style={styles.chipWrap}>
                <Chip
                  label={pickLang(language, { pt: 'Publicar agora', en: 'Publish now', fr: 'Maintenant', es: 'Ahora' })}
                  selected={!scheduledAt.trim()}
                  onPress={() => setScheduledAt('')}
                />
                {buildSmartSchedulePresets(language).map((preset) => (
                  <Chip
                    key={preset.id}
                    label={preset.label}
                    selected={scheduledAt === preset.isoValue}
                    onPress={() => setScheduledAt(preset.isoValue)}
                  />
                ))}
              </View>
            </View>
            {scheduledAt.trim() !== '' ? (
              <Input
                label={t.editor.scheduleDate}
                value={scheduledAt}
                onChangeText={setScheduledAt}
                placeholder="2026-12-30T14:00:00"
              />
            ) : null}
            <Button
              label={
                scheduledAt.trim()
                  ? pickLang(language, {
                      pt: `Validar e agendar (${selectedAccountIds.length})`,
                      en: `Validate & schedule (${selectedAccountIds.length})`,
                      fr: `Valider et planifier (${selectedAccountIds.length})`,
                      es: `Validar y programar (${selectedAccountIds.length})`,
                    })
                  : pickLang(language, {
                      pt: `Validar e publicar agora (${selectedAccountIds.length})`,
                      en: `Validate & publish now (${selectedAccountIds.length})`,
                      fr: `Valider et publier (${selectedAccountIds.length})`,
                      es: `Validar y publicar ahora (${selectedAccountIds.length})`,
                    })
              }
              variant="spark"
              icon={<ShieldCheck size={16} color="#FFFFFF" />}
              disabled={selectedAccountIds.length === 0}
              onPress={() => {
                setView('validation');
                validateMutation.mutate();
              }}
            />
          </Card>
        </View>
      )}

      {/* VIEW 3: INTELLIGENT PER-DESTINATION MEDIA VALIDATION */}
      {view === 'validation' && (
        <View style={{ gap: 14 }}>
          <View style={[styles.darkBanner, { backgroundColor: colors.navy }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} color="#C4BAFF" />
              <Text style={styles.sparkLabel}>
                {pt ? 'VALIDAÇÃO INTELIGENTE POR DESTINO' : 'INTELLIGENT PER-DESTINATION VALIDATION'}
              </Text>
            </View>
            <Text style={[typography.h2, { color: '#FAF9F6', marginTop: 8 }]}>
              {pt ? 'Verificação de formatos, proporções e permissões' : 'Aspect ratios, file sizes & permissions check'}
            </Text>
          </View>

          {validateMutation.isPending ? (
            <StateView kind="loading" message={pt ? 'A validar cada destino...' : 'Validating each destination...'} />
          ) : (
            <View style={{ gap: 10 }}>
              {validationResults.map((item) => {
                const meta = PLATFORM_META[item.platform];
                return (
                  <Card key={item.social_account_id} style={{ gap: 8 }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                        <View style={[styles.platBadgeSm, { backgroundColor: meta.accentColor }]}>
                          <Text style={styles.platMarkSm}>{PLATFORM_MARKS[item.platform]}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                            {item.account_name}
                          </Text>
                          <Text style={[typography.micro, { color: colors.textMuted }]}>{meta.label}</Text>
                        </View>
                      </View>
                      <StatusBadge
                        label={item.valid ? (pt ? 'PRONTO' : 'READY') : pt ? 'BLOQUEADO' : 'BLOCKED'}
                        tone={item.valid ? 'success' : 'danger'}
                      />
                    </View>
                    {item.errors.map((e, i) => (
                      <Text key={i} style={[typography.caption, { color: colors.danger }]}>
                        • {e}
                      </Text>
                    ))}
                    {item.warnings.map((w, i) => (
                      <Text key={i} style={[typography.caption, { color: colors.warning }]}>
                        ⚠ {w}
                      </Text>
                    ))}
                  </Card>
                );
              })}
            </View>
          )}

          <Button
            label={`${t.editor.publishNow} (${selectedAccountIds.length})`}
            variant="spark"
            icon={<Send size={15} color="#FFFFFF" />}
            disabled={selectedAccountIds.length === 0}
            loading={batchPublishMutation.isPending}
            onPress={() => batchPublishMutation.mutate('now')}
          />
          {scheduledAt.trim() ? (
            <Button
              label={`${t.editor.schedule} (${selectedAccountIds.length})`}
              variant="primary"
              disabled={selectedAccountIds.length === 0}
              loading={batchPublishMutation.isPending}
              onPress={() => batchPublishMutation.mutate('schedule')}
            />
          ) : null}
        </View>
      )}

      {/* VIEW 4: INDEPENDENT PER-DESTINATION PUBLICATION RESULTS & PARTIAL FAILURE RETRY */}
      {view === 'results' && (
        <View style={{ gap: 14 }}>
          <Card style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={[typography.h2, { color: colors.textPrimary }]}>
                {pt ? 'Resultados por Destino' : 'Per-Destination Results'}
              </Text>
              <StatusBadge
                label={
                  displayedPublications.some((p) => p.status === 'failed') || (batchResults?.errors.length ?? 0) > 0
                    ? pt
                      ? 'SUCESSO PARCIAL'
                      : 'PARTIAL SUCCESS'
                    : pt
                      ? 'EM PROCESSAMENTO'
                      : 'DISPATCHED'
                }
                tone={
                  displayedPublications.some((p) => p.status === 'failed') || (batchResults?.errors.length ?? 0) > 0
                    ? 'warning'
                    : 'success'
                }
              />
            </View>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {pt
                ? 'Cada destino é processado com job, logs e idempotência independentes. Reenviar falhas nunca duplica publicações já confirmadas.'
                : 'Each destination runs with independent jobs, logs, and idempotency. Retrying failed targets never duplicates succeeded posts.'}
            </Text>
          </Card>

          {displayedPublications.map((pub) => {
            const meta = PLATFORM_META[pub.platform];
            const isPub = pub.status === 'published';
            const isFailed = pub.status === 'failed';
            return (
              <Card key={pub.id} style={{ gap: 10 }}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    {isPub ? (
                      <CheckCircle2 size={20} color={colors.success} />
                    ) : isFailed ? (
                      <XCircle size={20} color={colors.danger} />
                    ) : (
                      <Clock size={20} color={colors.accent} />
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                        {pub.account?.account_name ?? meta.label}
                      </Text>
                      <Text style={[typography.micro, { color: colors.textSecondary }]}>{meta.label}</Text>
                    </View>
                  </View>
                  <StatusBadge
                    label={pub.status}
                    tone={isPub ? 'success' : isFailed ? 'danger' : 'accent'}
                  />
                </View>

                {pub.external_post_id ? (
                  <Text style={[typography.micro, { color: colors.success }]}>
                    ID oficial: {pub.external_post_id}
                  </Text>
                ) : null}

                {pub.last_error ? (
                  <Text style={[typography.caption, { color: colors.danger }]}>{pub.last_error}</Text>
                ) : null}

                {isFailed ? (
                  <Button
                    label={pt ? 'Tentar apenas este destino novamente' : 'Retry only this destination'}
                    variant="secondary"
                    size="sm"
                    icon={<RefreshCw size={14} color={colors.textPrimary} />}
                    loading={retrySingleMutation.isPending}
                    onPress={() => retrySingleMutation.mutate(pub.id)}
                  />
                ) : null}
              </Card>
            );
          })}

          {(batchResults?.errors ?? []).map((err, idx) => (
            <Card key={idx} style={{ gap: 6, borderColor: colors.danger, borderWidth: 1 }}>
              <View style={styles.rowBetween}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {err.account_name || PLATFORM_META[err.platform].label}
                </Text>
                <StatusBadge label={pt ? 'REJEITADO' : 'REJECTED'} tone="danger" />
              </View>
              <Text style={[typography.caption, { color: colors.danger }]}>{err.message}</Text>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  segmentBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.full,
    marginBottom: spacing.sm,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.full,
    alignItems: 'center',
  },
  heroMedia: {
    width: '100%',
    height: 184,
    borderRadius: radius.lg,
    overflow: 'hidden',
    position: 'relative',
    ...shadows.card,
  },
  fillImg: { width: '100%', height: '100%' },
  regenBtn: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(18,18,22,0.78)',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  regenText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  destCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: radius.md,
  },
  platBadgeSm: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platMarkSm: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  checkDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkBanner: {
    borderRadius: 24,
    padding: 20,
  },
  sparkLabel: {
    color: '#D5CEFF',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
});
