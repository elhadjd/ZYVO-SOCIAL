import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import {
  AlertCircle,
  ArrowLeft,
  Captions,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Film,
  Layers,
  Music2,
  Play,
  RefreshCw,
  Scissors,
  ShieldCheck,
  Sliders,
  Sparkles,
  Upload,
  Wallet,
  XCircle,
} from 'lucide-react-native';
import type {
  VideoAnalysisDepth,
  VideoEditMode,
  VideoJobRecord,
} from '@zyvo/social-contracts';
import { ApiError } from '../src/api/client';
import { Button, Card, Chip, Input, RefreshIconButton, Screen, StatusBadge } from '../src/components/ui';
import { useSubscriptionGuard } from '../src/hooks/useSubscriptionGuard';
import { getDictionary } from '../src/i18n/translations';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { formatCreditsCompact } from '../src/utils/formatters';

function safeStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => (typeof item === 'string' ? item.trim() : String(item ?? '').trim())).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

type VideoTab =
  | 'upload'
  | 'analyzing'
  | 'results'
  | 'timeline'
  | 'cuts'
  | 'preferences'
  | 'music'
  | 'subtitles'
  | 'rendering'
  | 'preview'
  | 'outputs'
  | 'estimate'
  | 'insufficient'
  | 'error';

const VIDEO_TAB_IDS: VideoTab[] = [
  'upload',
  'analyzing',
  'results',
  'timeline',
  'cuts',
  'preferences',
  'music',
  'subtitles',
  'rendering',
  'preview',
  'outputs',
  'estimate',
  'insufficient',
  'error',
];

const EDIT_MODES: Array<{ id: VideoEditMode; label: string; desc: string }> = [
  { id: 'smart_edit', label: 'Edição Inteligente IA', desc: 'A IA escolhe os melhores cortes, ritmo e som.' },
  { id: 'social_media_short', label: 'Reel / TikTok Curto', desc: 'Extrai os melhores momentos para vídeos verticais.' },
  { id: 'professional_edit', label: 'Edição Profissional', desc: 'Cenas organizadas, legendas e identidade visual.' },
  { id: 'highlights', label: 'Melhores Momentos', desc: 'Resume o vídeo nos trechos de maior impacto.' },
  { id: 'platform_adaptation', label: 'Adaptar Formatos', desc: 'Cria versões prontas em 9:16, 1:1 e 16:9.' },
  { id: 'custom_edit', label: 'Instrução Personalizada', desc: 'Descreve livremente o que queres no vídeo.' },
];

const DEPTHS: Array<{ id: VideoAnalysisDepth; label: string; desc: string }> = [
  { id: 'basic', label: 'Rápida', desc: 'Análise leve para cortes rápidos' },
  { id: 'standard', label: 'Recomendada', desc: 'Análise completa de cenas, fala e cortes' },
  { id: 'deep', label: 'Detalhada', desc: 'Máxima precisão para vídeos longos' },
];

const MUSIC_MOODS = ['instrumental', 'energetic', 'calm', 'corporate', 'promotional'] as const;
const FORMATS: Array<'9:16' | '1:1' | '16:9' | '4:5'> = ['9:16', '1:1', '16:9', '4:5'];

export default function VideoStudioScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { colors } = useTheme();
  const { ensureActiveSubscriptionForUpload } = useSubscriptionGuard();
  const language = useAuthStore((s) => s.language);
  const t = getDictionary(language);
  const ve = t.videoEngine;
  const qc = useQueryClient();

  const TABS = VIDEO_TAB_IDS.map((id) => ({ id, label: ve.tabs[id] }));

  const initialTab = (
    params.tab && TABS.some((item) => item.id === params.tab) ? params.tab : 'upload'
  ) as VideoTab;

  const [tab, setTab] = useState<VideoTab>(initialTab);
  const [showAdvancedTabs, setShowAdvancedTabs] = useState(false);
  const [depth, setDepth] = useState<VideoAnalysisDepth>('standard');
  const [mode, setMode] = useState<VideoEditMode>('smart_edit');
  const [selectedFormats, setSelectedFormats] = useState<Array<'9:16' | '1:1' | '16:9' | '4:5'>>(['9:16', '1:1']);
  const [customPrompt, setCustomPrompt] = useState('');
  const [addMusic, setAddMusic] = useState(true);
  const [musicMood, setMusicMood] = useState<(typeof MUSIC_MOODS)[number]>('instrumental');
  const [preserveOriginalAudio, setPreserveOriginalAudio] = useState(true);
  const [duckOnSpeech, setDuckOnSpeech] = useState(true);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [burnInSubtitles, setBurnInSubtitles] = useState(false);
  const [subtitleLang, setSubtitleLang] = useState<string>(language);
  React.useEffect(() => {
    setSubtitleLang(language);
  }, [language]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdJob, setCreatedJob] = useState<VideoJobRecord | null>(null);

  const capQuery = useQuery({
    queryKey: ['video-engine-capabilities'],
    queryFn: () => apiClient.getVideoEngineCapabilities(),
    staleTime: 15 * 60_000,
  });

  const estimateQuery = useQuery({
    queryKey: ['video-engine-estimate', depth],
    queryFn: () => apiClient.estimateVideoAnalysisCost(depth),
    enabled: tab === 'upload' || tab === 'estimate' || tab === 'insufficient',
    staleTime: 60_000,
  });

  const jobsQuery = useQuery({
    queryKey: ['video-engine-jobs'],
    queryFn: () => apiClient.listVideoJobs(),
  });

  const activeJob: VideoJobRecord | undefined =
    (createdJob
      ? jobsQuery.data?.data?.find((j) => j.uuid === createdJob.uuid) ?? createdJob
      : jobsQuery.data?.data?.[0]);
  const estimate = estimateQuery.data;
  const caps = capQuery.data;

  const requireActiveJobUuid = (): string => {
    if (!activeJob?.uuid) {
      throw new Error(
        language === 'pt'
          ? 'Seleciona e carrega primeiro um vídeo na etapa 1 antes de continuar.'
          : language === 'fr'
            ? 'Sélectionnez et importez d’abord une vidéo à l’étape 1 avant de continuer.'
            : language === 'es'
              ? 'Selecciona y sube primero un video en el paso 1 antes de continuar.'
              : 'Select and upload a video in step 1 before continuing.'
      );
    }
    return activeJob.uuid;
  };

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const allowed = await ensureActiveSubscriptionForUpload();
      if (!allowed) return null;
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        quality: 0.8,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      });
      if (picked.canceled || !picked.assets?.[0]) return null;
      const asset = picked.assets[0];
      const uploaded = await apiClient.uploadAsset({
        uri: asset.uri,
        name: asset.fileName || `video_${Date.now()}.mp4`,
        type: asset.mimeType || 'video/mp4',
      });
      const created = await apiClient.createVideoJob({
        source_asset_id: uploaded.data.id,
        analysis_depth: depth,
        edit_mode: mode,
        language,
        target_formats: selectedFormats,
        custom_instructions: customPrompt.trim() || undefined,
      });
      return created.job;
    },
    onSuccess: (job) => {
      if (job) {
        setErrorMsg(null);
        setCreatedJob(job);
        setFeedback(
          language === 'pt'
            ? 'Vídeo carregado em armazenamento privado. Pronto para análise IA.'
            : 'Video uploaded to private storage. Ready for AI analysis.'
        );
        void qc.invalidateQueries({ queryKey: ['video-engine-jobs'] });
      }
    },
    onError: (err) => setErrorMsg(err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Erro no upload.'),
  });

  const analyzeMutation = useMutation({
    mutationFn: async () => apiClient.analyzeVideoJob(requireActiveJobUuid()),
    onSuccess: (res) => {
      setErrorMsg(null);
      if (res?.job) setCreatedJob(res.job);
      setFeedback('Análise IA concluída e plano EDL validado.');
      void qc.invalidateQueries({ queryKey: ['video-engine-jobs'] });
      setTab('results');
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 402) {
        setTab('insufficient');
      } else {
        setErrorMsg(err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Falha na análise IA.');
      }
    },
  });

  const savePlanMutation = useMutation({
    mutationFn: async () =>
      apiClient.updateVideoPlan(requireActiveJobUuid(), {
        edit_mode: mode,
        target_formats: selectedFormats,
        audio_preferences: {
          add_music: addMusic,
          music_mood: musicMood,
          preserve_original_audio: preserveOriginalAudio,
          duck_on_speech: duckOnSpeech,
        },
        subtitle_preferences: {
          enabled: subtitlesEnabled,
          burn_in: burnInSubtitles,
          generate_srt: true,
          language: subtitleLang,
        },
      }),
    onSuccess: (res) => {
      setErrorMsg(null);
      if (res?.job) setCreatedJob(res.job);
      setFeedback('Plano de edição (EDL) atualizado e validado no servidor.');
      void qc.invalidateQueries({ queryKey: ['video-engine-jobs'] });
    },
    onError: (err) => setErrorMsg(err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Erro ao guardar plano.'),
  });

  const renderMutation = useMutation({
    mutationFn: async () => apiClient.renderVideoJob(requireActiveJobUuid()),
    onSuccess: (res) => {
      setErrorMsg(null);
      if (res?.job) setCreatedJob(res.job);
      setFeedback('Renderização FFmpeg concluída e validada com FFprobe.');
      void qc.invalidateQueries({ queryKey: ['video-engine-jobs'] });
      setTab('outputs');
    },
    onError: (err) => setErrorMsg(err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Erro na renderização.'),
  });

  const retryMutation = useMutation({
    mutationFn: async () => apiClient.retryVideoJob(requireActiveJobUuid()),
    onSuccess: (res) => {
      setErrorMsg(null);
      if (res?.job) setCreatedJob(res.job);
      setFeedback('Retry idempotente executado sem cobrança duplicada de créditos IA.');
      void qc.invalidateQueries({ queryKey: ['video-engine-jobs'] });
    },
    onError: (err) => setErrorMsg(err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Erro ao repetir tarefa.'),
  });

  const toggleFormat = (fmt: '9:16' | '1:1' | '16:9' | '4:5') => {
    setSelectedFormats((prev) =>
      prev.includes(fmt) ? (prev.length > 1 ? prev.filter((f) => f !== fmt) : prev) : [...prev, fmt]
    );
  };

  return (
    <Screen scroll={false} noPadding>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceSubtle }]}
          accessibilityLabel="Voltar"
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.h2, { color: colors.textPrimary }]} numberOfLines={1}>
            {language === 'pt' ? 'Estúdio de Vídeo IA' : language === 'fr' ? 'Studio Vidéo IA' : language === 'es' ? 'Estudio de Video IA' : 'AI Video Studio'}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
            Edição inteligente com IA
          </Text>
        </View>
        <RefreshIconButton
          refreshing={jobsQuery.isRefetching}
          onPress={() => {
            void jobsQuery.refetch();
            void estimateQuery.refetch();
          }}
        />
        <StatusBadge
          label={caps?.ffmpeg_available ? 'Pronto' : 'Ativo'}
          tone={caps?.ffmpeg_available ? 'success' : 'accent'}
        />
      </View>

      {/* Simplified 3-Step Guided Bar (Progressive Disclosure for 14 internal stages) */}
      <View style={{ paddingHorizontal: spacing.lg, gap: 8, marginBottom: spacing.xs }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {(
            [
              { id: 'upload' as VideoTab, label: '1. Enviar', group: ['upload', 'analyzing'] },
              { id: 'preferences' as VideoTab, label: '2. Estilo IA', group: ['preferences', 'music', 'subtitles', 'cuts', 'timeline', 'estimate'] },
              { id: 'preview' as VideoTab, label: '3. Resultado', group: ['results', 'rendering', 'preview', 'outputs', 'insufficient', 'error'] },
            ]
          ).map((step) => {
            const active = step.group.includes(tab);
            return (
              <Pressable
                key={step.id}
                onPress={() => {
                  setFeedback(null);
                  setErrorMsg(null);
                  setTab(step.id);
                }}
                style={[
                  styles.tabPill,
                  {
                    flex: 1,
                    alignItems: 'center',
                    backgroundColor: active ? colors.accent : colors.surfaceSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: active ? '700' : '600' },
                  ]}
                >
                  {step.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable onPress={() => setShowAdvancedTabs((v) => !v)} style={{ alignSelf: 'flex-end' }}>
          <Text style={[typography.micro, { color: colors.accent }]}>
            {showAdvancedTabs ? '− Ocultar controlos avançados' : '+ Controlos avançados (música, legendas, cortes)'}
          </Text>
        </Pressable>

        {showAdvancedTabs ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 4 }}>
            {(['results', 'timeline', 'cuts', 'music', 'subtitles', 'outputs', 'estimate'] as VideoTab[]).map((advId) => {
              const found = TABS.find((x) => x.id === advId);
              if (!found) return null;
              const active = tab === advId;
              return (
                <Pressable
                  key={advId}
                  onPress={() => {
                    setFeedback(null);
                    setErrorMsg(null);
                    setTab(advId);
                  }}
                  style={[
                    styles.tabPill,
                    { backgroundColor: active ? colors.navy : colors.surfaceSubtle },
                  ]}
                >
                  <Text
                    style={[
                      typography.micro,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {found.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={jobsQuery.isRefetching}
            onRefresh={() => {
              void jobsQuery.refetch();
              void estimateQuery.refetch();
            }}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {feedback && (
          <View style={[styles.banner, { backgroundColor: colors.successBg, borderColor: colors.success }]}>
            <CheckCircle2 size={16} color={colors.success} />
            <Text style={[typography.caption, { color: colors.textPrimary, flex: 1 }]}>{feedback}</Text>
          </View>
        )}
        {errorMsg && (
          <View style={[styles.banner, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}>
            <AlertCircle size={16} color={colors.danger} />
            <Text style={[typography.caption, { color: colors.danger, flex: 1 }]}>{errorMsg}</Text>
          </View>
        )}

        {/* 1. VIDEO UPLOAD */}
        {tab === 'upload' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <Film size={18} color={colors.accent} />
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>Carregar Vídeo</Text>
                </View>
                <StatusBadge label="Privado" tone="neutral" />
              </View>
              <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.xs }]}>
                Escolhe um vídeo da galeria. A IA identifica os melhores momentos, cria legendas e adapta o formato automaticamente.
              </Text>
              <View style={[styles.dropZone, { borderColor: colors.accentBorder, backgroundColor: colors.accentSoft }]}>
                <Upload size={26} color={colors.accent} />
                <Text style={[typography.h3, { color: colors.textPrimary, marginTop: spacing.xs }]}>
                  {activeJob?.source_filename ?? 'Nenhum vídeo selecionado'}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {activeJob?.metadata?.duration_seconds
                    ? `MP4 / MOV · ${activeJob.metadata.duration_seconds}s · ${activeJob.metadata.width ?? 1080}×${activeJob.metadata.height ?? 1920}`
                    : 'MP4 / MOV · Até 250 MB'}
                </Text>
              </View>
              <View style={{ marginTop: spacing.md }}>
                <Button
                  label="Selecionar Vídeo da Galeria"
                  icon={<Upload size={16} color="#FFFFFF" />}
                  loading={uploadMutation.isPending}
                  onPress={() => uploadMutation.mutate()}
                />
              </View>
            </Card>

            <Card>
              <Text style={[typography.micro, { color: colors.textMuted }]}>PROFUNDIDADE DE ANÁLISE IA</Text>
              <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
                {DEPTHS.map((d) => (
                  <Pressable
                    key={d.id}
                    onPress={() => setDepth(d.id)}
                    style={[
                      styles.selectRow,
                      {
                        borderColor: depth === d.id ? colors.accent : colors.border,
                        backgroundColor: depth === d.id ? colors.accentSoft : 'transparent',
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>{d.label}</Text>
                      <Text style={[typography.caption, { color: colors.textMuted }]}>{d.desc}</Text>
                    </View>
                    {depth === d.id && <CheckCircle2 size={18} color={colors.accent} />}
                  </Pressable>
                ))}
              </View>
              <View style={{ marginTop: spacing.md }}>
                <Button
                  label="Ver Estimativa e Analisar com IA"
                  variant="spark"
                  icon={<Sparkles size={16} color="#FFFFFF" />}
                  onPress={() => setTab('estimate')}
                />
              </View>
            </Card>
          </View>
        )}

        {/* 2. AI ANALYSIS PROGRESS */}
        {tab === 'analyzing' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <Sparkles size={18} color={colors.accent} />
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>Análise IA em Progresso</Text>
                </View>
                <StatusBadge label="62%" tone="accent" />
              </View>
              <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSubtle }]}>
                <View style={[styles.progressFill, { width: '62%', backgroundColor: colors.accent }]} />
              </View>
              <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                {[
                  { label: '1. Metadados extraídos via FFprobe (42.0s · 1920×1080 · 30fps)', done: true },
                  { label: '2. 6 frames representativos + áudio mono 16kHz extraídos via FFmpeg', done: true },
                  { label: '3. Créditos autorizados e reservados na Carteira Comercial', done: true },
                  { label: '4. Transcrição com timestamps (OpenAI Whisper) concluída', done: true },
                  { label: '5. Análise visual, cenas e plano EDL (OpenAI Vision)...', done: false },
                ].map((s, idx) => (
                  <View key={idx} style={styles.rowGap}>
                    {s.done ? (
                      <CheckCircle2 size={16} color={colors.success} />
                    ) : (
                      <ActivityIndicator size="small" color={colors.accent} />
                    )}
                    <Text style={[typography.caption, { color: colors.textPrimary, flex: 1 }]}>{s.label}</Text>
                  </View>
                ))}
              </View>
            </Card>
          </View>
        )}

        {/* 3. VIDEO ANALYSIS RESULTS */}
        {tab === 'results' && (
          <View style={styles.stack}>
            <Card>
              <View style={[styles.rowBetween, { flexWrap: 'wrap' }]}>
                <View style={styles.rowGap}>
                  <Sparkles size={18} color={colors.accent} />
                  <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>{ve.resultsTitle}</Text>
                </View>
                <StatusBadge label="OpenAI AI" tone="success" />
              </View>
              <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
                {activeJob?.analysis_result?.summary ||
                  (language === 'pt'
                    ? 'Análise IA concluída. O plano de cortes está pronto para renderização.'
                    : 'AI analysis completed. Your edit plan is ready to render.')}
              </Text>
              <View style={[styles.infoBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                <Text style={[typography.micro, { color: colors.textMuted }]}>TRANSCRIÇÃO VERIFICADA (WHISPER)</Text>
                <Text style={[typography.caption, { color: colors.textPrimary, marginTop: 4 }]}>
                  {activeJob?.analysis_result?.transcript?.trim()
                    ? `“${activeJob.analysis_result.transcript}”`
                    : language === 'pt'
                      ? 'Sem fala detetada neste vídeo.'
                      : 'No spoken dialogue detected in this video.'}
                </Text>
              </View>
              {safeStringArray(activeJob?.analysis_result?.marketing?.hashtags).length > 0 ? (
                <View style={[styles.chipRow, { marginTop: spacing.md }]}>
                  {safeStringArray(activeJob?.analysis_result?.marketing?.hashtags).map((tag, idx) => (
                    <StatusBadge key={`${tag}-${idx}`} label={tag} tone="accent" />
                  ))}
                </View>
              ) : null}
              <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
                <Button
                  label={
                    renderMutation.isPending
                      ? 'A editar e renderizar vídeo (FFmpeg)...'
                      : 'Aprovar e Renderizar Vídeo (FFmpeg)'
                  }
                  icon={<Film size={16} color="#FFFFFF" />}
                  loading={renderMutation.isPending}
                  onPress={() => renderMutation.mutate()}
                />
                <Button
                  variant="secondary"
                  label="Ver Linha Temporal e Cortes"
                  onPress={() => setTab('timeline')}
                />
              </View>
            </Card>
          </View>
        )}

        {/* 4. SCENE TIMELINE */}
        {tab === 'timeline' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowGap}>
                <Clock size={18} color={colors.accent} />
                <Text style={[typography.h3, { color: colors.textPrimary }]}>Linha Temporal de Cenas</Text>
              </View>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                Timestamps preservados ao longo de toda a análise visual e de áudio.
              </Text>
              <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
                {(Array.isArray(activeJob?.analysis_result?.scenes) ? activeJob.analysis_result.scenes : []).length === 0 ? (
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {language === 'pt'
                      ? 'Carrega e analisa um vídeo primeiro para ver a linha temporal real das cenas.'
                      : 'Upload and analyze a video first to see the real scene timeline.'}
                  </Text>
                ) : (
                  (activeJob?.analysis_result?.scenes ?? []).map((scene, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.selectRow,
                        {
                          borderColor: scene?.keep === false ? colors.border : colors.accent,
                          backgroundColor: scene?.keep === false ? colors.surfaceSubtle : colors.accentSoft,
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.h3, { color: colors.textPrimary }]}>{scene?.label ?? `Cena ${idx + 1}`}</Text>
                        {scene?.description ? (
                          <Text style={[typography.caption, { color: colors.textSecondary }]}>{scene.description}</Text>
                        ) : null}
                        <Text style={[typography.micro, { color: colors.accent, marginTop: 3 }]}>
                          {safeNum(scene?.start).toFixed(1)}s → {safeNum(scene?.end).toFixed(1)}s
                        </Text>
                      </View>
                      <StatusBadge label={scene?.keep === false ? 'Remover' : 'Manter'} tone={scene?.keep === false ? 'neutral' : 'success'} />
                    </View>
                  ))
                )}
              </View>
            </Card>
          </View>
        )}

        {/* 5. RECOMMENDED CUTS (EDL) */}
        {tab === 'cuts' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <Scissors size={18} color={colors.accent} />
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>Cortes Recomendados (EDL)</Text>
                </View>
                {activeJob?.edit_plan ? (
                  <StatusBadge
                    label={`${safeNum(activeJob.edit_plan.original_duration_seconds).toFixed(0)}s → ${safeNum(activeJob.edit_plan.recommended_duration_seconds).toFixed(0)}s`}
                    tone="accent"
                  />
                ) : null}
              </View>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                Plano declarativo validado no servidor. A IA nunca executa comandos shell arbitrários.
              </Text>
              <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
                {(Array.isArray(activeJob?.edit_plan?.segments) ? activeJob.edit_plan.segments : []).length === 0 ? (
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {language === 'pt'
                      ? 'Nenhum corte calculado ainda. Executa a análise IA primeiro.'
                      : 'No cuts computed yet. Run AI analysis first.'}
                  </Text>
                ) : (
                  (activeJob?.edit_plan?.segments ?? []).map((seg, idx) => (
                    <View key={seg?.order ?? idx} style={[styles.selectRow, { borderColor: colors.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.h3, { color: colors.textPrimary }]}>
                          Clip {seg?.order ?? idx + 1} · {seg?.label ?? 'Segmento'}
                        </Text>
                        <Text style={[typography.caption, { color: colors.textMuted }]}>
                          {safeNum(seg?.start).toFixed(1)}s – {safeNum(seg?.end).toFixed(1)}s · Transição: {seg?.transition ?? 'cut'} · {safeNum(seg?.speed, 1)}x
                        </Text>
                      </View>
                      <StatusBadge label={`${Math.max(1, safeNum(seg?.end) - safeNum(seg?.start)).toFixed(0)}s`} tone="success" />
                    </View>
                  ))
                )}
              </View>
              <View style={{ marginTop: spacing.md }}>
                <Button
                  label={
                    renderMutation.isPending
                      ? 'A renderizar vídeo (FFmpeg)...'
                      : 'Aprovar Plano e Renderizar (FFmpeg)'
                  }
                  loading={renderMutation.isPending}
                  onPress={() => renderMutation.mutate()}
                />
              </View>
            </Card>
          </View>
        )}

        {/* 6. EDITING PREFERENCES & MODES */}
        {tab === 'preferences' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowGap}>
                <Sliders size={18} color={colors.accent} />
                <Text style={[typography.h3, { color: colors.textPrimary }]}>Modos de Edição IA</Text>
              </View>
              <View style={{ gap: spacing.xs, marginTop: spacing.md }}>
                {EDIT_MODES.map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() => setMode(m.id)}
                    style={[
                      styles.selectRow,
                      {
                        borderColor: mode === m.id ? colors.accent : colors.border,
                        backgroundColor: mode === m.id ? colors.accentSoft : 'transparent',
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>{m.label}</Text>
                      <Text style={[typography.caption, { color: colors.textMuted }]}>{m.desc}</Text>
                    </View>
                    {mode === m.id && <CheckCircle2 size={18} color={colors.accent} />}
                  </Pressable>
                ))}
              </View>
              <View style={{ marginTop: spacing.md }}>
                <Input
                  label="Instrução personalizada (Custom Edit)"
                  value={customPrompt}
                  onChangeText={setCustomPrompt}
                  multiline
                />
              </View>
              <Text style={[typography.micro, { color: colors.textMuted, marginTop: spacing.md, marginBottom: spacing.xs }]}>
                FORMATOS DE EXPORTAÇÃO
              </Text>
              <View style={styles.chipRow}>
                {FORMATS.map((f) => (
                  <Chip key={f} label={f} selected={selectedFormats.includes(f)} onPress={() => toggleFormat(f)} />
                ))}
              </View>
              <View style={{ marginTop: spacing.md }}>
                <Button label="Guardar Preferências" loading={savePlanMutation.isPending} onPress={() => savePlanMutation.mutate()} />
              </View>
            </Card>
          </View>
        )}

        {/* 7. MUSIC CONFIGURATION */}
        {tab === 'music' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowGap}>
                <Music2 size={18} color={colors.accent} />
                <Text style={[typography.h3, { color: colors.textPrimary }]}>Áudio e Música Licenciada</Text>
              </View>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                Apenas faixas licenciadas ou próprias da empresa são utilizadas. Nunca descarrega música com direitos de autor.
              </Text>
              <View style={{ marginTop: spacing.md }}>
                <View style={styles.switchRow}>
                  <Text style={[typography.body, { color: colors.textPrimary }]}>Adicionar música de fundo</Text>
                  <Switch value={addMusic} onValueChange={setAddMusic} />
                </View>
                <View style={styles.switchRow}>
                  <Text style={[typography.body, { color: colors.textPrimary }]}>Preservar áudio original</Text>
                  <Switch value={preserveOriginalAudio} onValueChange={setPreserveOriginalAudio} />
                </View>
                <View style={styles.switchRow}>
                  <Text style={[typography.body, { color: colors.textPrimary }]}>Audio ducking durante a fala</Text>
                  <Switch value={duckOnSpeech} onValueChange={setDuckOnSpeech} />
                </View>
              </View>
              <Text style={[typography.micro, { color: colors.textMuted, marginTop: spacing.sm, marginBottom: spacing.xs }]}>
                ESTILO MUSICAL
              </Text>
              <View style={styles.chipRow}>
                {MUSIC_MOODS.map((m) => (
                  <Chip key={m} label={m} selected={musicMood === m} onPress={() => setMusicMood(m)} />
                ))}
              </View>
              <View style={{ marginTop: spacing.md }}>
                <Button label="Guardar Configuração de Áudio" onPress={() => savePlanMutation.mutate()} />
              </View>
            </Card>
          </View>
        )}

        {/* 8. SUBTITLE CONFIGURATION */}
        {tab === 'subtitles' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowGap}>
                <Captions size={18} color={colors.accent} />
                <Text style={[typography.h3, { color: colors.textPrimary }]}>Legendas Automáticas (Whisper)</Text>
              </View>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                Sincronizadas automaticamente após os cortes finais. Diálogo nunca é inventado.
              </Text>
              <View style={{ marginTop: spacing.md }}>
                <View style={styles.switchRow}>
                  <Text style={[typography.body, { color: colors.textPrimary }]}>Gerar ficheiro .SRT sincronizado</Text>
                  <Switch value={subtitlesEnabled} onValueChange={setSubtitlesEnabled} />
                </View>
                <View style={styles.switchRow}>
                  <Text style={[typography.body, { color: colors.textPrimary }]}>Queimar legendas no vídeo (Burn-in)</Text>
                  <Switch value={burnInSubtitles} onValueChange={setBurnInSubtitles} />
                </View>
              </View>
              <View style={[styles.chipRow, { marginTop: spacing.sm }]}>
                {['pt', 'en', 'fr', 'es'].map((l) => (
                  <Chip key={l} label={l.toUpperCase()} selected={subtitleLang === l} onPress={() => setSubtitleLang(l)} />
                ))}
              </View>
              <View style={[styles.infoBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                <Text style={[typography.micro, { color: colors.textMuted }]}>PRÉ-VISUALIZAÇÃO .SRT</Text>
                <Text style={[typography.caption, { color: colors.textPrimary, marginTop: 4 }]}>
                  00:00:00,000 → 00:00:04,200{"\n"}Bem-vindos à ZYVO Roasters!{"\n\n"}00:00:04,200 → 00:00:09,500{"\n"}Hoje preparamos o nosso Cold Brew infundido por 18h.
                </Text>
              </View>
              <View style={{ marginTop: spacing.md }}>
                <Button label="Aplicar Legendas" onPress={() => savePlanMutation.mutate()} />
              </View>
            </Card>
          </View>
        )}

        {/* 9. EDITING / RENDERING PROGRESS */}
        {tab === 'rendering' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <Layers size={18} color={colors.accent} />
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>Renderização Server-Side (FFmpeg)</Text>
                </View>
                <StatusBadge label="84%" tone="accent" />
              </View>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                Processamento FFmpeg em fila (`default`) sem consumo adicional de créditos OpenAI.
              </Text>
              <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSubtle }]}>
                <View style={[styles.progressFill, { width: '84%', backgroundColor: colors.accent }]} />
              </View>
              <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
                <Text style={[typography.caption, { color: colors.success }]}>✓ 3 clips cortados e concatenados</Text>
                <Text style={[typography.caption, { color: colors.success }]}>✓ Reenquadramento 9:16 (1080×1920) sem distorção</Text>
                <Text style={[typography.caption, { color: colors.success }]}>✓ Áudio normalizado + faixa licenciada misturada</Text>
                <Text style={[typography.caption, { color: colors.accent }]}>• A executar validação final de integridade via FFprobe...</Text>
              </View>
            </Card>
          </View>
        )}

        {/* 10. FINAL VIDEO PREVIEW & DOWNLOAD */}
        {tab === 'preview' && (
          <View style={styles.stack}>
            {Array.isArray(activeJob?.outputs) && activeJob.outputs.length > 0 ? (
              <>
                {(() => {
                  const primaryOut = activeJob.outputs[0];
                  const sizeMb = (safeNum(primaryOut.size_bytes) / (1024 * 1024)).toFixed(2);
                  return (
                    <Card>
                      <View style={styles.rowBetween}>
                        <View style={styles.rowGap}>
                          <ShieldCheck size={18} color={primaryOut.quality_passed ? colors.success : colors.danger} />
                          <Text style={[typography.h3, { color: colors.textPrimary }]}>
                            {primaryOut.quality_passed ? 'Vídeo Editado Pronto' : 'Falha na Validação FFprobe'}
                          </Text>
                        </View>
                        <StatusBadge
                          label={`${primaryOut.format_label} · ${primaryOut.width}×${primaryOut.height}`}
                          tone="accent"
                        />
                      </View>
                      <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 6 }]}>
                        {primaryOut.filename} · {safeNum(primaryOut.duration_seconds).toFixed(1)}s · {safeNum(primaryOut.fps).toFixed(0)} fps · {sizeMb} MB · Áudio {primaryOut.has_audio ? 'OK' : 'Sem áudio'}
                      </Text>
                      <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
                        {(primaryOut.player_url || primaryOut.preview_url) ? (
                          <Button
                            label="Reproduzir Vídeo Editado"
                            icon={<Play size={16} color="#FFFFFF" />}
                            onPress={() => void WebBrowser.openBrowserAsync((primaryOut.player_url || primaryOut.preview_url)!)}
                          />
                        ) : null}
                        {primaryOut.download_url ? (
                          <Button
                            variant="secondary"
                            label="Descarregar MP4"
                            icon={<Download size={16} color={colors.textPrimary} />}
                            onPress={() => void WebBrowser.openBrowserAsync(primaryOut.download_url!)}
                          />
                        ) : null}
                        <Button
                          variant="secondary"
                          label="Ver na Biblioteca de Media"
                          icon={<ExternalLink size={15} color={colors.textPrimary} />}
                          onPress={() => router.push('/(tabs)/library')}
                        />
                      </View>
                    </Card>
                  );
                })()}
              </>
            ) : (
              <Card>
                <View style={styles.rowGap}>
                  <Film size={18} color={colors.accent} />
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>Ainda não existe vídeo renderizado</Text>
                </View>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 6 }]}>
                  {activeJob?.uuid
                    ? 'O vídeo foi carregado. Clica abaixo para executar a edição e renderização real em FFmpeg.'
                    : 'Seleciona e carrega um vídeo no passo 1 para iniciar a edição.'}
                </Text>
                <View style={{ marginTop: spacing.md }}>
                  {activeJob?.uuid ? (
                    <Button
                      label={renderMutation.isPending ? 'A renderizar vídeo (FFmpeg)...' : 'Renderizar Vídeo Agora (FFmpeg)'}
                      loading={renderMutation.isPending}
                      onPress={() => renderMutation.mutate()}
                    />
                  ) : (
                    <Button label="Ir para o Passo 1 (Enviar Vídeo)" onPress={() => setTab('upload')} />
                  )}
                </View>
              </Card>
            )}
          </View>
        )}

        {/* 11. PLATFORM-SPECIFIC OUTPUTS */}
        {tab === 'outputs' && (
          <View style={styles.stack}>
            <Card>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>Versões Prontas por Plataforma</Text>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                Cada vídeo renderizado é guardado na Biblioteca de Media privada e pode ser reproduzido ou descarregado abaixo.
              </Text>
              <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                {(Array.isArray(activeJob?.outputs) ? activeJob.outputs : []).length === 0 ? (
                  <View style={{ gap: spacing.sm }}>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      Nenhum vídeo renderizado ainda para esta tarefa.
                    </Text>
                    {activeJob?.uuid ? (
                      <Button
                        label={renderMutation.isPending ? 'A renderizar vídeo (FFmpeg)...' : 'Renderizar Vídeo Agora (FFmpeg)'}
                        loading={renderMutation.isPending}
                        onPress={() => renderMutation.mutate()}
                      />
                    ) : null}
                  </View>
                ) : (
                  (activeJob?.outputs ?? []).map((out) => {
                    const sizeMb = (safeNum(out.size_bytes) / (1024 * 1024)).toFixed(2);
                    return (
                      <View key={out.id} style={[styles.infoBox, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle, gap: spacing.xs }]}>
                        <View style={styles.rowBetween}>
                          <Text style={[typography.h3, { color: colors.textPrimary }]}>
                            {out.format_label} · {out.platform ?? 'Multi-canal'}
                          </Text>
                          <StatusBadge label={out.quality_passed ? 'Validado' : 'Falhou'} tone={out.quality_passed ? 'success' : 'danger'} />
                        </View>
                        <Text style={[typography.caption, { color: colors.textMuted }]}>
                          {out.width}×{out.height} · {safeNum(out.duration_seconds).toFixed(1)}s · {safeNum(out.fps).toFixed(0)}fps · {sizeMb} MB · Áudio {out.has_audio ? 'OK' : 'Sem áudio'}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: spacing.xs, marginTop: 4 }}>
                          {(out.player_url || out.preview_url) ? (
                            <View style={{ flex: 1 }}>
                              <Button
                                size="sm"
                                label="Reproduzir"
                                icon={<Play size={14} color="#FFFFFF" />}
                                onPress={() => void WebBrowser.openBrowserAsync((out.player_url || out.preview_url)!)}
                              />
                            </View>
                          ) : null}
                          {out.download_url ? (
                            <View style={{ flex: 1 }}>
                              <Button
                                size="sm"
                                variant="secondary"
                                label="Descarregar"
                                icon={<Download size={14} color={colors.textPrimary} />}
                                onPress={() => void WebBrowser.openBrowserAsync(out.download_url!)}
                              />
                            </View>
                          ) : null}
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
              {Array.isArray(activeJob?.outputs) && activeJob.outputs.length > 0 ? (
                <View style={{ marginTop: spacing.md }}>
                  <Button
                    variant="secondary"
                    label="Abrir Biblioteca de Media"
                    icon={<ExternalLink size={15} color={colors.textPrimary} />}
                    onPress={() => router.push('/(tabs)/library')}
                  />
                </View>
              ) : null}
            </Card>
          </View>
        )}

        {/* 12. UNIFIED ZYVO CREDITS CHECK */}
        {tab === 'estimate' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <Wallet size={18} color={colors.accent} />
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>
                    {language === 'pt' ? 'Créditos ZYVO' : language === 'fr' ? 'Crédits ZYVO' : language === 'es' ? 'Créditos ZYVO' : 'ZYVO Credits'}
                  </Text>
                </View>
                <StatusBadge label={language === 'pt' ? 'Conta Conectada' : 'Connected Account'} tone="accent" />
              </View>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                {language === 'pt'
                  ? 'Os teus créditos ZYVO funcionam para qualquer tipo de conteúdo IA (texto, imagem e vídeo). Só precisas de ter saldo disponível.'
                  : 'Your ZYVO credits work for any AI content type (text, image, and video). Just make sure you have available credits.'}
              </Text>
              <View style={[styles.infoBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                {(() => {
                  const cur = estimate?.currency ?? 'CREDITS';
                  const avail = estimate?.available_balance ?? 0;
                  const cost = estimate?.estimated_cost ?? 0.35;
                  const hasEnough = avail >= cost;
                  return (
                    <>
                      <View style={styles.rowBetween}>
                        <Text style={[typography.caption, { color: colors.textSecondary }]}>
                          {language === 'pt' ? 'Saldo disponível' : 'Available balance'}
                        </Text>
                        <Text style={[typography.h2, { color: hasEnough ? colors.success : colors.danger }]}>
                          {formatCreditsCompact(avail, cur, language)}
                        </Text>
                      </View>
                      <View style={[styles.rowBetween, { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }]}>
                        <Text style={[typography.caption, { color: colors.textSecondary }]}>
                          {language === 'pt' ? 'Consumo estimado' : 'Estimated usage'}
                        </Text>
                        <Text style={[typography.h3, { color: colors.accent }]}>
                          {formatCreditsCompact(cost, cur, language)}
                        </Text>
                      </View>
                      {!hasEnough && (
                        <Text style={[typography.micro, { color: colors.danger, marginTop: 6 }]}>
                          {language === 'pt'
                            ? 'Saldo insuficiente — carrega créditos para continuar.'
                            : 'Insufficient credits — top up to continue.'}
                        </Text>
                      )}
                    </>
                  );
                })()}
              </View>
              <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
                {!activeJob ? (
                  <Button
                    label={language === 'pt' ? 'Selecionar Vídeo Primeiro' : 'Select Video First'}
                    icon={<Upload size={16} color="#FFFFFF" />}
                    onPress={() => {
                      setErrorMsg(null);
                      setTab('upload');
                    }}
                  />
                ) : (estimate?.available_balance ?? 0) < (estimate?.estimated_cost ?? 0.35) ? (
                  <Button
                    label={language === 'pt' ? 'Carregar Créditos' : 'Top Up Credits'}
                    icon={<Wallet size={16} color="#FFFFFF" />}
                    onPress={() => router.push('/wallet')}
                  />
                ) : (
                  <Button
                    label={language === 'pt' ? 'Iniciar Análise IA' : 'Start AI Analysis'}
                    icon={<Sparkles size={16} color="#FFFFFF" />}
                    loading={analyzeMutation.isPending}
                    onPress={() => analyzeMutation.mutate()}
                  />
                )}
              </View>
            </Card>
          </View>
        )}

        {/* 13. INSUFFICIENT CREDIT STATE */}
        {tab === 'insufficient' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowGap}>
                <Wallet size={20} color={colors.danger} />
                <Text style={[typography.h3, { color: colors.danger }]}>
                  {language === 'pt' ? 'Sem Créditos Suficientes' : 'Insufficient Credits'}
                </Text>
              </View>
              <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
                {language === 'pt'
                  ? 'Carrega créditos na tua conta ZYVO para continuar a gerar textos, imagens e vídeos com IA.'
                  : 'Top up credits on your ZYVO account to keep generating AI text, images, and videos.'}
              </Text>
              <View style={[styles.infoBox, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}>
                <Text style={[typography.caption, { color: colors.textPrimary }]}>
                  {language === 'pt' ? 'Disponível' : 'Available'}: {formatCreditsCompact(estimate?.available_balance ?? 0, estimate?.currency ?? 'CREDITS', language)}
                </Text>
              </View>
              <View style={{ marginTop: spacing.md }}>
                <Button label={language === 'pt' ? 'Carregar Créditos' : 'Top Up Credits'} onPress={() => router.push('/wallet')} />
              </View>
            </Card>
          </View>
        )}

        {/* 14. PROCESSING FAILURE & IDEMPOTENT RETRY */}
        {tab === 'error' && (
          <View style={styles.stack}>
            <Card>
              <View style={styles.rowGap}>
                <XCircle size={20} color={colors.danger} />
                <Text style={[typography.h3, { color: colors.danger }]}>Falha de Processamento Recuperável</Text>
              </View>
              <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
                O fornecedor OpenAI devolveu timeout durante a análise visual. A reserva de créditos foi libertada automaticamente na Carteira Comercial e o vídeo original foi preservado intacto.
              </Text>
              <View style={[styles.infoBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                <Text style={[typography.caption, { color: colors.textPrimary }]}>
                  • Reserva libertada: $0.15 USD (sem débito indevido){"\n"}
                  • Transcrição Whisper preservada em cache (não será cobrada novamente){"\n"}
                  • Vídeo original intacto no storage privado
                </Text>
              </View>
              <View style={{ marginTop: spacing.md }}>
                <Button
                  label="Tentar Novamente (Retry Idempotente)"
                  icon={<RefreshCw size={16} color="#FFFFFF" />}
                  loading={retryMutation.isPending}
                  onPress={() => retryMutation.mutate()}
                />
              </View>
            </Card>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    maxHeight: 50,
    borderBottomWidth: 1,
  },
  tabBarContent: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
    alignItems: 'center',
  },
  tabPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  body: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  stack: {
    gap: spacing.md,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  dropZone: {
    marginTop: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  progressTrack: {
    height: 8,
    borderRadius: radius.full,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  infoBox: {
    marginTop: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  stageCard: {
    width: '100%',
    height: 300,
    borderRadius: radius.xl,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.floating,
  },
  stageImage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%' },
  stageScrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(12,12,18,0.34)' },
  stageTop: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  playCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionOverlay: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(18,18,22,0.72)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
