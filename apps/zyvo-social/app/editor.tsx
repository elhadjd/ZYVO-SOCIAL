import React, { useEffect, useMemo, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Film,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import {
  PLATFORM_META,
  type ContentFormat,
  type ContentPlatform,
  type SocialPlatform,
  type SocialPublication,
} from '@zyvo/social-contracts';
import { ApiError } from '../src/api/client';
import { AiFillButton } from '../src/components/AiFillButton';
import { Button, Card, Chip, ConfirmDeleteModal, Input, RefreshIconButton, Screen, StateView, StatusBadge } from '../src/components/ui';
import { getDictionary } from '../src/i18n/translations';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { getSecureItem, setSecureItem } from '../src/store/storage';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { handleBillingErrorRedirect } from '../src/utils/walletTopup';
import { buildSmartSchedulePresets, pickLang } from '../src/utils/formatters';

const LAST_DEST_KEY = 'zyvo_social_last_destinations';
const PLATFORM_MARKS: Record<SocialPlatform, string> = {
  google_business_profile: 'G',
  facebook_page: 'f',
  instagram_professional: 'IG',
  tiktok: '♪',
};

type PublishStep = 1 | 2 | 3 | 4; // 1=Mensagem, 2=Redes, 3=Publicar/Agendar, 4=Resultado

export default function ContentEditorScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string; view?: string }>();
  const contentId = params.id ? Number(params.id) : null;
  const { language, token } = useAuthStore();
  const { colors } = useTheme();
  const t = getDictionary(language);
  const pt = language === 'pt';

  const [step, setStep] = useState<PublishStep>(
    params.view === 'destinations' ? 2 : params.view === 'results' ? 4 : 1
  );
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');
  const [cta, setCta] = useState('');
  const [platform, setPlatform] = useState<ContentPlatform>('multi');
  const [format, setFormat] = useState<ContentFormat>('post');
  const [selectedAccountIds, setSelectedAccountIds] = useState<number[]>([]);
  const [scheduledAt, setScheduledAt] = useState('');
  const [timezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const [batchResults, setBatchResults] = useState<{
    overallStatus: string;
    created: SocialPublication[];
    errors: Array<{ social_account_id: number; account_name?: string; platform: SocialPlatform; message: string }>;
  } | null>(null);

  const contentQuery = useQuery({
    queryKey: ['social-content', contentId],
    queryFn: () => apiClient.getContent(contentId as number),
    enabled: Boolean(contentId),
  });

  const accountsQuery = useQuery({
    queryKey: ['social-accounts'],
    queryFn: () => apiClient.getAccounts(),
  });

  const schedulePresets = useMemo(() => buildSmartSchedulePresets(language), [language]);

  useEffect(() => {
    const item = contentQuery.data?.data;
    if (!item) return;
    const isAlreadyPublished =
      item.status === 'published' ||
      (item.publications ?? []).some((p) => p.status === 'published');
    if (isAlreadyPublished && params.view !== 'results' && !batchResults) {
      router.replace({ pathname: '/published-post', params: { id: String(item.id) } });
      return;
    }
    const rawTitle = (item.title ?? '').trim();
    const looksLikeFilename =
      /\.(jpe?g|png|webp|heic|gif|mp4|mov)$/i.test(rawTitle) ||
      /^(IMG|DSC|VID|Screenshot|WhatsApp|PXL|PHOTO)[_\-\s]/i.test(rawTitle);
    setTitle(looksLikeFilename ? '' : rawTitle);
    setBody(item.body ?? '');
    setHashtagsText((item.hashtags ?? []).join(', '));
    setCta(item.call_to_action ?? '');
    setPlatform(item.platform);
    setFormat(item.content_format);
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

  const toggleAccount = (id: number) => {
    const next = selectedAccountIds.includes(id)
      ? selectedAccountIds.filter((x) => x !== id)
      : [...selectedAccountIds, id];
    setSelectedAccountIds(next);
    void setSecureItem(LAST_DEST_KEY, JSON.stringify(next));
  };

  const saveAndContinueMutation = useMutation({
    mutationFn: async (advanceToStep2: boolean) => {
      const hashtags = hashtagsText.split(',').map((s) => s.trim()).filter(Boolean);
      const safeTitle = title.trim() || (pt ? 'Nova Publicação' : 'New Post');
      const safeBody = body.trim();

      let savedId = contentId;
      if (contentId) {
        await apiClient.updateContent(contentId, {
          title: safeTitle,
          body: safeBody,
          hashtags,
          call_to_action: cta.trim() || undefined,
          platform,
          content_format: format,
        });
      } else {
        const res = await apiClient.createContent({
          title: safeTitle,
          body: safeBody,
          hashtags,
          call_to_action: cta.trim() || undefined,
          platform,
          content_format: format,
          language,
        });
        savedId = res.data.id;
      }
      return { savedId, advanceToStep2 };
    },
    onSuccess: ({ savedId, advanceToStep2 }) => {
      setErrorMsg(null);
      setFeedback(pt ? 'Publicação guardada.' : 'Post saved.');
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
      if (!contentId && savedId) {
        router.replace({ pathname: '/editor', params: { id: String(savedId), view: advanceToStep2 ? 'destinations' : 'compose' } });
      }
      if (advanceToStep2) {
        setStep(2);
      }
    },
    onError: (err) => {
      if (handleBillingErrorRedirect(err, router)) return;
      setErrorMsg(err instanceof ApiError ? err.message : (err as Error).message);
    },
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
      setThumbFailed(false);
      setErrorMsg(null);
      setFeedback(pt ? 'Nova imagem IA gerada e anexada.' : 'New AI image generated and attached.');
      void queryClient.invalidateQueries({ queryKey: ['social-content', contentId] });
    },
    onError: (err) => {
      if (handleBillingErrorRedirect(err, router)) return;
      setErrorMsg(err instanceof ApiError ? err.message : (err as Error).message);
    },
  });

  const autoFillFromAssetMutation = useMutation({
    mutationFn: async (assetId: number) => {
      return apiClient.generateContentFromAsset(assetId, {
        social_content_id: contentId ?? undefined,
        language,
        idempotency_key: `editor-vision-${assetId}-${Date.now()}`,
      });
    },
    onSuccess: (res) => {
      const updated = res.data;
      setTitle(updated.title ?? '');
      setBody(updated.body ?? '');
      setHashtagsText((updated.hashtags ?? []).join(', '));
      setCta(updated.call_to_action ?? '');
      setErrorMsg(null);
      setFeedback(
        pickLang(language, {
          pt: 'IA analisou a imagem e preencheu todos os campos automaticamente.',
          en: 'AI analyzed your image and filled all fields automatically.',
          fr: "L'IA a analysé l'image et rempli tous les champs automatiquement.",
          es: 'La IA analizó la imagen y completó todos los campos automáticamente.',
        })
      );
      void queryClient.invalidateQueries({ queryKey: ['social-content', contentId] });
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
    },
    onError: (err) => {
      if (handleBillingErrorRedirect(err, router)) return;
      setErrorMsg(err instanceof ApiError ? err.message : (err as Error).message);
    },
  });

  const batchPublishMutation = useMutation({
    mutationFn: async (mode: 'now' | 'schedule') => {
      if (!contentId) {
        throw new Error(pt ? 'Guarda a publicação no passo 1 primeiro.' : 'Save the post in step 1 first.');
      }
      if (selectedAccountIds.length === 0) {
        throw new Error(pt ? 'Seleciona pelo menos uma rede social no passo 2.' : 'Select at least one social network in step 2.');
      }
      if (mode === 'schedule' && !scheduledAt.trim()) {
        throw new Error(pt ? 'Escolhe um horário para agendar.' : 'Choose a schedule time.');
      }
      return apiClient.batchPublish({
        social_content_id: contentId,
        social_account_ids: selectedAccountIds,
        scheduled_at: mode === 'schedule' ? scheduledAt.trim() : null,
        timezone,
        adaptation_mode: 'auto',
        idempotency_key: `batch-${contentId}-${mode === 'schedule' ? scheduledAt : Date.now()}`,
      });
    },
    onSuccess: (res) => {
      setErrorMsg(null);
      setBatchResults({
        overallStatus: res.overall_status || (res.errors.length > 0 ? 'partial_success' : 'all_accepted'),
        created: res.data,
        errors: res.errors,
      });
      setStep(4);
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err) => {
      if (handleBillingErrorRedirect(err, router)) return;
      setErrorMsg(err instanceof ApiError ? err.message : (err as Error).message);
    },
  });

  const retrySingleMutation = useMutation({
    mutationFn: (pubId: number) => apiClient.retryPublication(pubId),
    onSuccess: () => {
      setFeedback(pt ? 'Destino reenviado para publicação.' : 'Destination requeued.');
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiClient.deleteContent(contentId as number),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
      router.back();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 404) {
        void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
        void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
        router.back();
        return;
      }
      setErrorMsg(err instanceof ApiError ? err.message : (err as Error).message);
    },
  });

  if (contentId && contentQuery.isLoading) {
    return (
      <Screen>
        <StateView kind="loading" message={t.common.loading} />
      </Screen>
    );
  }

  if (contentId && contentQuery.isError) {
    return (
      <Screen>
        <StateView
          kind="empty"
          title={pickLang(language, {
            pt: 'Publicação não encontrada',
            en: 'Post not found',
            fr: 'Publication introuvable',
            es: 'Publicación no encontrada',
          })}
          message={pickLang(language, {
            pt: 'Esta publicação já foi eliminada ou deixou de estar disponível.',
            en: 'This post was already deleted or is no longer available.',
            fr: "Cette publication a déjà été supprimée ou n'est plus disponible.",
            es: 'Esta publicación ya fue eliminada o no está disponible.',
          })}
          actionLabel={pickLang(language, { pt: 'Voltar', en: 'Go back', fr: 'Retour', es: 'Volver' })}
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const firstAsset = contentQuery.data?.data.assets?.[0];
  const isVideoAsset = firstAsset?.asset_type === 'video';
  const progressPercent = step === 1 ? '33%' : step === 2 ? '66%' : '100%';

  const isRefreshing = contentQuery.isRefetching || accountsQuery.isRefetching;
  const handleRefresh = () => {
    if (contentId) void contentQuery.refetch();
    void accountsQuery.refetch();
  };

  return (
    <Screen refreshing={isRefreshing} onRefresh={handleRefresh}>
      {/* Top Step Header */}
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => {
            if (step === 2) setStep(1);
            else if (step === 3) setStep(2);
            else router.back();
          }}
          style={[styles.backBtn, { backgroundColor: colors.surface }]}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
            {step <= 3
              ? pickLang(language, {
                  pt: `PASSO ${step} DE 3`,
                  en: `STEP ${step} OF 3`,
                  fr: `ÉTAPE ${step} SUR 3`,
                  es: `PASO ${step} DE 3`,
                })
              : pickLang(language, { pt: 'CONCLUÍDO', en: 'DONE', fr: 'TERMINÉ', es: 'LISTO' })}
          </Text>
          <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
            <View style={[styles.progressFill, { backgroundColor: colors.accent, width: progressPercent }]} />
          </View>
        </View>

        <RefreshIconButton refreshing={isRefreshing} onPress={handleRefresh} />

        {contentId && step <= 3 ? (
          <Pressable
            onPress={() =>
              router.push({ pathname: '/preview', params: { id: String(contentId), platform: 'instagram_professional' } })
            }
            style={[styles.previewPill, { backgroundColor: colors.accentSoft }]}
          >
            <Eye size={14} color={colors.accent} />
            <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
              {pt ? 'Ver' : 'Preview'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Stepper Pills (1. Mensagem · 2. Redes · 3. Publicar) */}
      {step <= 3 ? (
        <View style={[styles.stepPillBar, { backgroundColor: colors.surfaceSubtle }]}>
          {(
            [
              [1, pickLang(language, { pt: '1. Mensagem', en: '1. Message', fr: '1. Message', es: '1. Mensaje' })],
              [2, pickLang(language, { pt: '2. Redes', en: '2. Networks', fr: '2. Réseaux', es: '2. Redes' })],
              [3, pickLang(language, { pt: '3. Publicar', en: '3. Publish', fr: '3. Publier', es: '3. Publicar' })],
            ] as Array<[1 | 2 | 3, string]>
          ).map(([sNum, label]) => {
            const active = step === sNum;
            const done = step > sNum;
            return (
              <Pressable
                key={sNum}
                onPress={() => setStep(sNum)}
                style={[styles.stepPill, active && { backgroundColor: colors.surface }]}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.textPrimary : done ? colors.accent : colors.textSecondary,
                      fontWeight: active ? '700' : '600',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {feedback ? (
        <View style={[styles.banner, { backgroundColor: colors.accentSoft }]}>
          <CheckCircle2 size={15} color={colors.accent} />
          <Text style={[typography.caption, { color: colors.accent, fontWeight: '600', flex: 1 }]}>{feedback}</Text>
        </View>
      ) : null}

      {errorMsg ? (
        <View style={[styles.banner, { backgroundColor: colors.dangerBg, borderColor: colors.danger, borderWidth: 1 }]}>
          <AlertCircle size={15} color={colors.danger} />
          <Text style={[typography.caption, { color: colors.danger, flex: 1 }]}>{errorMsg}</Text>
        </View>
      ) : null}

      {/* ================================================================= */}
      {/* PASSO 1 — MENSAGEM E VISUAL                                       */}
      {/* ================================================================= */}
      {step === 1 ? (
        <View style={{ gap: spacing.md, paddingBottom: 40 }}>
          <View>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>
              {pickLang(language, {
                pt: 'Revê a tua publicação',
                en: 'Review your post',
                fr: 'Vérifiez votre publication',
                es: 'Revisa tu publicación',
              })}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
              {pickLang(language, {
                pt: 'Podes editar o texto ou clicar no botão IA para preencher automaticamente.',
                en: 'Edit the text or tap the AI button to auto-fill instantly.',
                fr: "Modifiez le texte ou utilisez le bouton IA pour remplir automatiquement.",
                es: 'Edita el texto o toca el botón IA para rellenar automáticamente.',
              })}
            </Text>
          </View>

          {/* Fast Cached Thumbnail / Video Preview of Attached Media */}
          {firstAsset && token ? (
            <View style={{ gap: 10 }}>
            <View style={[styles.heroMedia, { backgroundColor: colors.navy }]}>
              {isVideoAsset && Platform.OS === 'web' && firstAsset.signed_url ? (
                React.createElement('video', {
                  src: firstAsset.signed_url,
                  controls: true,
                  playsInline: true,
                  style: { width: '100%', height: '100%', objectFit: 'cover', backgroundColor: '#000' },
                })
              ) : !thumbFailed ? (
                <Image
                  source={{ uri: apiClient.getAssetThumbUrl(firstAsset.id), headers: { Authorization: `Bearer ${token}` } }}
                  style={styles.fillImg}
                  resizeMode="cover"
                  onError={() => setThumbFailed(true)}
                />
              ) : (
                <View style={styles.mediaPlaceholder}>
                  <Film size={28} color="#FFFFFF" />
                  <Text style={[typography.caption, { color: 'rgba(255,255,255,0.8)', marginTop: 6 }]}>
                    {isVideoAsset ? 'Vídeo anexado' : 'Imagem anexada'}
                  </Text>
                </View>
              )}
              {isVideoAsset && !(Platform.OS === 'web' && firstAsset.signed_url) ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={pickLang(language, { pt: 'Reproduzir vídeo', en: 'Play video', fr: 'Lire la vidéo', es: 'Reproducir vídeo' })}
                  onPress={() => {
                    const url = firstAsset.signed_player_url || firstAsset.signed_url;
                    if (url) {
                      void WebBrowser.openBrowserAsync(url);
                    }
                  }}
                  style={styles.videoPlayOverlay}
                >
                  <View style={styles.videoPlayPill}>
                    <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
                    <Text style={styles.videoPlayText}>
                      {pickLang(language, {
                        pt: 'Reproduzir vídeo',
                        en: 'Play video',
                        fr: 'Lire la vidéo',
                        es: 'Reproducir vídeo',
                      })}
                    </Text>
                  </View>
                </Pressable>
              ) : null}
              {contentId && !isVideoAsset ? (
                <Pressable onPress={() => regenImageMutation.mutate()} style={styles.regenBtn}>
                  <RefreshCw size={13} color="#FFFFFF" />
                  <Text style={styles.regenText}>
                    {regenImageMutation.isPending ? '...' : pt ? 'Nova imagem IA' : 'New AI image'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <Button
              label={
                autoFillFromAssetMutation.isPending
                  ? pickLang(language, {
                      pt: 'A analisar imagem com IA...',
                      en: 'Analyzing image with AI...',
                      fr: "Analyse de l'image par l'IA...",
                      es: 'Analizando imagen con IA...',
                    })
                  : pickLang(language, {
                      pt: '✦ Preencher tudo com IA (analisar imagem)',
                      en: '✦ Auto-fill all fields with AI (inspect image)',
                      fr: "✦ Tout remplir avec l'IA (analyser l'image)",
                      es: '✦ Rellenar todo con IA (analizar imagen)',
                    })
              }
              variant="spark"
              size="sm"
              loading={autoFillFromAssetMutation.isPending}
              onPress={() => autoFillFromAssetMutation.mutate(firstAsset.id)}
            />
            </View>
          ) : (
            <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {pickLang(language, { pt: 'Sem imagem anexada', en: 'No visual attached', fr: 'Aucun visuel', es: 'Sin imagen' })}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {pickLang(language, { pt: 'A IA pode gerar uma imagem em 1 toque.', en: 'AI can generate an image in 1 tap.', fr: "L'IA peut générer une image.", es: 'La IA puede generar una imagen.' })}
                </Text>
              </View>
              {contentId ? (
                <Button
                  label={regenImageMutation.isPending ? '...' : pt ? 'Gerar IA' : 'AI Image'}
                  size="sm"
                  variant="spark"
                  onPress={() => regenImageMutation.mutate()}
                />
              ) : null}
            </Card>
          )}

          <Card style={{ gap: 12 }}>
            <Input
              label={t.editor.postTitle}
              labelRight={
                <AiFillButton
                  field="title"
                  currentValue={title}
                  context={{ body, cta }}
                  language={language}
                  onFilled={setTitle}
                  onError={setErrorMsg}
                />
              }
              value={title}
              onChangeText={setTitle}
              placeholder={pt ? 'Ex: Novidade da semana' : 'E.g. Weekly highlight'}
            />

            <Input
              label={pickLang(language, { pt: 'Texto / Legenda', en: 'Caption', fr: 'Légende', es: 'Texto / Descripción' })}
              labelRight={
                <AiFillButton
                  field="body"
                  currentValue={body}
                  context={{ title, cta }}
                  language={language}
                  onFilled={setBody}
                  onError={setErrorMsg}
                />
              }
              value={body}
              onChangeText={setBody}
              multiline
              placeholder={pt ? 'Escreve a mensagem ou clica em IA acima...' : 'Write your message or tap AI above...'}
            />

            <Input
              label={pickLang(language, { pt: 'Hashtags (opcional)', en: 'Hashtags (optional)', fr: 'Hashtags (optionnel)', es: 'Hashtags (opcional)' })}
              labelRight={
                <AiFillButton
                  field="hashtags"
                  currentValue={hashtagsText}
                  context={{ title, body }}
                  language={language}
                  onFilled={setHashtagsText}
                  onError={setErrorMsg}
                />
              }
              value={hashtagsText}
              onChangeText={setHashtagsText}
              placeholder="#negocio, #novidade"
            />

            <Input
              label={pickLang(language, {
                pt: 'Chamada para ação (link automático)',
                en: 'Call to action (automatic link)',
                fr: 'Appel à l’action (lien automatique)',
                es: 'Llamada a la acción (enlace automático)',
              })}
              value={cta}
              onChangeText={setCta}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://marketplace.zyvoerp.com/..."
            />
          </Card>

          <Button
            label={
              saveAndContinueMutation.isPending
                ? pickLang(language, { pt: 'A guardar...', en: 'Saving...', fr: 'Enregistrement...', es: 'Guardando...' })
                : pickLang(language, {
                    pt: 'Guardar e Escolher Redes →',
                    en: 'Save & Choose Networks →',
                    fr: 'Enregistrer et choisir réseaux →',
                    es: 'Guardar y elegir redes →',
                  })
            }
            variant="spark"
            loading={saveAndContinueMutation.isPending}
            onPress={() => saveAndContinueMutation.mutate(true)}
          />

          {contentId ? (
            <Button
              variant="secondary"
              label={pickLang(language, { pt: 'Eliminar publicação', en: 'Delete post', fr: 'Supprimer', es: 'Eliminar publicación' })}
              icon={<Trash2 size={15} color={colors.danger} />}
              onPress={() => setConfirmDelete(true)}
            />
          ) : null}

          <ConfirmDeleteModal
            visible={confirmDelete}
            title={pickLang(language, {
              pt: 'Eliminar publicação?',
              en: 'Delete this post?',
              fr: 'Supprimer la publication ?',
              es: '¿Eliminar publicación?',
            })}
            message={pickLang(language, {
              pt: 'Esta publicação será removida permanentemente.',
              en: 'This post will be permanently deleted.',
              fr: 'Cette publication sera supprimée définitivement.',
              es: 'Esta publicación se eliminará permanentemente.',
            })}
            confirmLabel={pt ? 'Sim, eliminar' : 'Yes, delete'}
            cancelLabel={pt ? 'Cancelar' : 'Cancel'}
            loading={deleteMutation.isPending}
            onConfirm={() => deleteMutation.mutate()}
            onCancel={() => setConfirmDelete(false)}
          />
        </View>
      ) : null}

      {/* ================================================================= */}
      {/* PASSO 2 — ESCOLHER REDES SOCIAIS                                  */}
      {/* ================================================================= */}
      {step === 2 ? (
        <View style={{ gap: spacing.md, paddingBottom: 40 }}>
          <View>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>
              {pickLang(language, {
                pt: 'Onde queres publicar?',
                en: 'Where do you want to publish?',
                fr: 'Où souhaitez-vous publier ?',
                es: '¿Dónde quieres publicar?',
              })}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
              {pickLang(language, {
                pt: 'Seleciona uma ou várias contas. A IA adapta o conteúdo para cada rede.',
                en: 'Select one or more accounts. AI adapts the content for each network.',
                fr: "Sélectionnez un ou plusieurs comptes. L'IA adapte pour chaque réseau.",
                es: 'Selecciona una o varias cuentas. La IA adapta el contenido para cada red.',
              })}
            </Text>
          </View>

          {publishableAccounts.length === 0 ? (
            <StateView
              kind="empty"
              title={pickLang(language, { pt: 'Nenhuma conta ligada', en: 'No connected accounts', fr: 'Aucun compte connecté', es: 'Sin cuentas conectadas' })}
              message={pickLang(language, {
                pt: 'Liga o teu Instagram, Facebook, Google Business ou TikTok para publicar.',
                en: 'Connect Instagram, Facebook, Google Business or TikTok to publish.',
                fr: 'Connectez vos réseaux sociaux pour publier.',
                es: 'Conecta tus redes sociales para publicar.',
              })}
              actionLabel={pickLang(language, { pt: 'Ligar contas sociais', en: 'Connect accounts', fr: 'Connecter comptes', es: 'Conectar cuentas' })}
              onAction={() => router.push('/(tabs)/accounts')}
            />
          ) : (
            <View style={{ gap: spacing.sm }}>
              {publishableAccounts.map((acc) => {
                const selected = selectedAccountIds.includes(acc.id);
                const meta = PLATFORM_META[acc.platform];
                return (
                  <Pressable
                    key={acc.id}
                    onPress={() => toggleAccount(acc.id)}
                    style={[
                      styles.accountOption,
                      {
                        backgroundColor: selected ? colors.accentSoft : colors.surface,
                        borderColor: selected ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.platTile, { backgroundColor: meta.accentColor }]}>
                      <Text style={styles.platMark}>{PLATFORM_MARKS[acc.platform]}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                        {acc.account_name}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>
                        {meta.label}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.checkCircle,
                        {
                          backgroundColor: selected ? colors.accent : 'transparent',
                          borderColor: selected ? colors.accent : colors.borderStrong,
                        },
                      ]}
                    >
                      {selected ? <Check size={14} color="#FFFFFF" /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          {unavailableAccounts.length > 0 ? (
            <Card style={{ gap: 6 }}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {pickLang(language, {
                  pt: `${unavailableAccounts.length} conta(s) precisa(m) de permissões de publicação.`,
                  en: `${unavailableAccounts.length} account(s) need publishing permissions.`,
                  fr: `${unavailableAccounts.length} compte(s) nécessitent des permissions.`,
                  es: `${unavailableAccounts.length} cuenta(s) necesitan permisos.`,
                })}
              </Text>
              <Pressable onPress={() => router.push('/(tabs)/accounts')}>
                <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
                  {pickLang(language, { pt: 'Configurar contas →', en: 'Manage accounts →', fr: 'Gérer comptes →', es: 'Gestionar cuentas →' })}
                </Text>
              </Pressable>
            </Card>
          ) : null}

          <Button
            label={pickLang(language, {
              pt: 'Continuar: Publicar ou Agendar →',
              en: 'Continue: Publish or Schedule →',
              fr: 'Continuer : Publier ou Planifier →',
              es: 'Continuar: Publicar o Programar →',
            })}
            variant="spark"
            disabled={selectedAccountIds.length === 0}
            onPress={() => setStep(3)}
          />
        </View>
      ) : null}

      {/* ================================================================= */}
      {/* PASSO 3 — PUBLICAR AGORA OU AGENDAR                               */}
      {/* ================================================================= */}
      {step === 3 ? (
        <View style={{ gap: spacing.md, paddingBottom: 40 }}>
          <View>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>
              {pickLang(language, {
                pt: 'Tudo pronto para publicar!',
                en: 'Ready to publish!',
                fr: 'Prêt à publier !',
                es: '¡Listo para publicar!',
              })}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
              {pickLang(language, {
                pt: 'Escolhe se queres publicar imediatamente ou agendar para o melhor horário.',
                en: 'Choose whether to publish right now or schedule for later.',
                fr: 'Publiez maintenant ou programmez pour plus tard.',
                es: 'Elige publicar ahora mismo o programar para después.',
              })}
            </Text>
          </View>

          <Card style={{ gap: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {pt ? 'RESUMO' : 'SUMMARY'}
              </Text>
              <StatusBadge
                label={pickLang(language, {
                  pt: `${selectedAccountIds.length} rede(s)`,
                  en: `${selectedAccountIds.length} network(s)`,
                  fr: `${selectedAccountIds.length} réseau(x)`,
                  es: `${selectedAccountIds.length} red(es)`,
                })}
                tone="accent"
              />
            </View>
            <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
              {title || (pt ? 'Sem título' : 'Untitled')}
            </Text>
            {body ? (
              <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={3}>
                {body}
              </Text>
            ) : null}
          </Card>

          {/* Option A: Publish Immediately */}
          <Button
            label={
              batchPublishMutation.isPending && !scheduledAt
                ? pickLang(language, { pt: 'A publicar...', en: 'Publishing...', fr: 'Publication...', es: 'Publicando...' })
                : pickLang(language, {
                    pt: `Publicar Agora em ${selectedAccountIds.length} rede(s)`,
                    en: `Publish Now to ${selectedAccountIds.length} network(s)`,
                    fr: `Publier maintenant (${selectedAccountIds.length})`,
                    es: `Publicar ahora en ${selectedAccountIds.length} red(es)`,
                  })
            }
            variant="spark"
            icon={<Send size={16} color="#FFFFFF" />}
            loading={batchPublishMutation.isPending && !scheduledAt}
            onPress={() => {
              setScheduledAt('');
              batchPublishMutation.mutate('now');
            }}
          />

          {/* Option B: Schedule for Later with 1-Tap Presets */}
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <CalendarClock size={16} color={colors.accent} />
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {pickLang(language, { pt: 'Ou agendar para depois', en: 'Or schedule for later', fr: 'Ou programmer', es: 'O programar para después' })}
              </Text>
            </View>
            <View style={styles.chipWrap}>
              {schedulePresets.map((preset) => (
                <Chip
                  key={preset.isoValue}
                  label={preset.label}
                  selected={scheduledAt === preset.isoValue}
                  onPress={() => setScheduledAt(preset.isoValue)}
                />
              ))}
            </View>
            <Button
              variant="secondary"
              label={pickLang(language, { pt: 'Confirmar Agendamento', en: 'Confirm Schedule', fr: 'Confirmer', es: 'Confirmar programación' })}
              icon={<Clock size={15} color={colors.textPrimary} />}
              disabled={!scheduledAt}
              loading={batchPublishMutation.isPending && Boolean(scheduledAt)}
              onPress={() => batchPublishMutation.mutate('schedule')}
            />
          </Card>
        </View>
      ) : null}

      {/* ================================================================= */}
      {/* PASSO 4 — RESULTADO POR REDE                                      */}
      {/* ================================================================= */}
      {step === 4 ? (
        <View style={{ gap: spacing.md, paddingBottom: 40 }}>
          <View style={[styles.resultHero, { backgroundColor: colors.navy }]}>
            <Sparkles size={20} color="#C4BAFF" />
            <Text style={[typography.h2, { color: '#FFFFFF', marginTop: 8 }]}>
              {batchResults?.errors.length
                ? pickLang(language, { pt: 'Publicação parcialmente enviada', en: 'Partially sent', fr: 'Partiellement envoyé', es: 'Parcialmente enviado' })
                : pickLang(language, { pt: 'Publicação enviada com sucesso!', en: 'Post sent successfully!', fr: 'Publication envoyée !', es: '¡Publicación enviada!' })}
            </Text>
            <Text style={[typography.caption, { color: 'rgba(255,255,255,0.75)', marginTop: 4 }]}>
              {pickLang(language, {
                pt: 'Acompanha o estado de cada destino abaixo ou na aba Publicações.',
                en: 'Track each destination status below or in the Publications tab.',
                fr: 'Suivez chaque destination ci-dessous.',
                es: 'Sigue el estado de cada destino abajo.',
              })}
            </Text>
          </View>

          {(batchResults?.created ?? []).map((pub) => {
            const meta = PLATFORM_META[pub.platform];
            const isFailed = pub.status === 'failed';
            return (
              <Card key={pub.id} style={{ gap: 8 }}>
                <View style={styles.rowBetween}>
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>{meta.label}</Text>
                  <StatusBadge
                    label={pub.status}
                    tone={pub.status === 'published' ? 'success' : isFailed ? 'danger' : 'info'}
                  />
                </View>
                {pub.last_error ? (
                  <Text style={[typography.caption, { color: colors.danger }]}>{pub.last_error}</Text>
                ) : null}
                {isFailed ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    label={pt ? 'Tentar novamente' : 'Retry'}
                    icon={<RefreshCw size={14} color={colors.textPrimary} />}
                    loading={retrySingleMutation.isPending}
                    onPress={() => retrySingleMutation.mutate(pub.id)}
                  />
                ) : null}
              </Card>
            );
          })}

          {(batchResults?.errors ?? []).map((err, idx) => (
            <Card key={idx} style={{ backgroundColor: colors.dangerBg, borderColor: colors.danger, borderWidth: 1 }}>
              <Text style={[typography.h3, { color: colors.danger }]}>
                {err.account_name || PLATFORM_META[err.platform].label}
              </Text>
              <Text style={[typography.caption, { color: colors.danger }]}>{err.message}</Text>
            </Card>
          ))}

          <Button
            label={pickLang(language, { pt: 'Ver as minhas publicações', en: 'View my publications', fr: 'Voir mes publications', es: 'Ver mis publicaciones' })}
            onPress={() => router.replace('/(tabs)/calendar')}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  progressTrack: { height: 5, borderRadius: 3, overflow: 'hidden', marginTop: 6 },
  progressFill: { height: 5, borderRadius: 3 },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  stepPillBar: { flexDirection: 'row', borderRadius: radius.md, padding: 4, gap: 4 },
  stepPill: { flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  heroMedia: {
    height: 200,
    borderRadius: radius.xl,
    overflow: 'hidden',
    position: 'relative',
  },
  fillImg: { width: '100%', height: '100%' },
  mediaPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  videoPlayOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(9, 9, 15, 0.34)',
  },
  videoPlayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: radius.full,
    backgroundColor: 'rgba(18, 18, 28, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  videoPlayText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  regenBtn: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(18,18,22,0.78)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  regenText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  accountOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  platTile: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platMark: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  resultHero: { padding: spacing.lg, borderRadius: radius.xl },
});
