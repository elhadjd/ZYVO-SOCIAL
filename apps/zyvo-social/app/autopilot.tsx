import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  CalendarCheck,
  Check,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Settings2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react-native';
import { PLATFORM_META, SocialPlatform } from '@zyvo/social-contracts';
import { ApiError } from '../src/api/client';
import { formatFriendlyDate } from '../src/components/OnboardingUI';
import { Button, Card, RefreshIconButton, Screen, StateView, StatusBadge } from '../src/components/ui';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { pickLang } from '../src/utils/formatters';

type FrequencyPreset = '1_per_day' | '2_per_day' | '3_per_week' | '5_per_week' | 'custom';
type ContentSource = 'company_and_products' | 'include_my_media' | 'ai_decides';
type PublishMode = 'approval' | 'automatic';

const ALL_PLATFORMS: SocialPlatform[] = [
  'instagram_professional',
  'facebook_page',
  'tiktok',
  'google_business_profile',
];

export default function AutopilotScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { language } = useAuthStore();
  const { colors } = useTheme();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [editingWizard, setEditingWizard] = useState(false);

  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>([
    'instagram_professional',
    'facebook_page',
  ]);
  const [frequencyPreset, setFrequencyPreset] = useState<FrequencyPreset>('1_per_day');
  const [customPostsPerWeek, setCustomPostsPerWeek] = useState(4);
  const [contentSource, setContentSource] = useState<ContentSource>('company_and_products');
  const [publishMode, setPublishMode] = useState<PublishMode>('approval');
  const [confirmAutoConsent, setConfirmAutoConsent] = useState(false);

  const [activationSummary, setActivationSummary] = useState<{
    created_contents_count: number;
    created_publications_count: number;
    awaiting_approval_count: number;
    scheduled_count: number;
    next_publication_at: string | null;
    publish_mode: PublishMode;
    posts_per_week: number;
    active_platforms: SocialPlatform[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsCredits, setNeedsCredits] = useState(false);

  const autopilotQuery = useQuery({
    queryKey: ['social-autopilot'],
    queryFn: () => apiClient.getAutopilot(),
  });

  const accountsQuery = useQuery({
    queryKey: ['social-accounts'],
    queryFn: () => apiClient.getAccounts(),
  });

  const setting = autopilotQuery.data?.data;
  const accounts = accountsQuery.data?.accounts ?? [];

  useEffect(() => {
    if (!setting) return;
    if (setting.target_platforms?.length) {
      setSelectedPlatforms(setting.target_platforms);
    }
    if (setting.posts_per_week === 7) setFrequencyPreset('1_per_day');
    else if (setting.posts_per_week === 14) setFrequencyPreset('2_per_day');
    else if (setting.posts_per_week === 3) setFrequencyPreset('3_per_week');
    else if (setting.posts_per_week === 5) setFrequencyPreset('5_per_week');
    else if (setting.posts_per_week) {
      setFrequencyPreset('custom');
      setCustomPostsPerWeek(setting.posts_per_week);
    }
  }, [setting]);

  const activateMutation = useMutation({
    mutationFn: () => {
      const matchingAccountIds = accounts
        .filter((a) => selectedPlatforms.includes(a.platform))
        .map((a) => a.id);

      return apiClient.activateAutopilot({
        target_platforms: selectedPlatforms,
        target_account_ids: matchingAccountIds.length > 0 ? matchingAccountIds : undefined,
        frequency_preset: frequencyPreset,
        posts_per_week: frequencyPreset === 'custom' ? customPostsPerWeek : undefined,
        content_source: contentSource,
        publish_mode: publishMode,
        confirm_autonomous_consent: publishMode === 'automatic' ? confirmAutoConsent : false,
        language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        idempotency_key: `ap-${Date.now()}`,
      });
    },
    onSuccess: (res) => {
      setErrorMsg(null);
      setNeedsCredits(false);
      setActivationSummary(res.data.plan_summary);
      setEditingWizard(false);
      void queryClient.invalidateQueries({ queryKey: ['social-autopilot'] });
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['social-wallet'] });
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError && err.status === 402) {
        setNeedsCredits(true);
        setErrorMsg(
          pickLang(language, {
            pt: 'Precisa de créditos de IA disponíveis para preparar a semana de conteúdos.',
            en: 'You need available AI credits to prepare your weekly content.',
            fr: 'Vous avez besoin de crédits IA pour préparer votre semaine de contenus.',
            es: 'Necesitas créditos de IA disponibles para preparar tu semana de contenido.',
          })
        );
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : 'Unable to activate automation.');
    },
  });

  const pauseMutation = useMutation({
    mutationFn: () => apiClient.pauseAutopilot(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social-autopilot'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
  });

  const resumeMutation = useMutation({
    mutationFn: () => apiClient.resumeAutopilot(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social-autopilot'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
  });

  const togglePlatform = (platform: SocialPlatform) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platform)
        ? prev.length > 1
          ? prev.filter((p) => p !== platform)
          : prev
        : [...prev, platform]
    );
  };

  const frequencyLabel = (preset: FrequencyPreset, count?: number) => {
    if (preset === '1_per_day') {
      return pickLang(language, {
        pt: '1 publicação por dia',
        en: '1 post per day',
        fr: '1 publication par jour',
        es: '1 publicación por día',
      });
    }
    if (preset === '2_per_day') {
      return pickLang(language, {
        pt: '2 publicações por dia',
        en: '2 posts per day',
        fr: '2 publications par jour',
        es: '2 publicaciones por día',
      });
    }
    if (preset === '3_per_week') {
      return pickLang(language, {
        pt: '3 publicações por semana',
        en: '3 posts per week',
        fr: '3 publications par semaine',
        es: '3 publicaciones por semana',
      });
    }
    if (preset === '5_per_week') {
      return pickLang(language, {
        pt: '5 publicações por semana',
        en: '5 posts per week',
        fr: '5 publications par semaine',
        es: '5 publicaciones por semana',
      });
    }
    return pickLang(language, {
      pt: `${count ?? customPostsPerWeek} publicações por semana`,
      en: `${count ?? customPostsPerWeek} posts per week`,
      fr: `${count ?? customPostsPerWeek} publications par semaine`,
      es: `${count ?? customPostsPerWeek} publicaciones por semana`,
    });
  };

  if (autopilotQuery.isLoading) {
    return (
      <Screen>
        <StateView kind="loading" />
      </Screen>
    );
  }

  const showActiveSummary = Boolean((setting?.enabled || activationSummary) && !editingWizard);

  // ACTIVE SUMMARY VIEW
  if (showActiveSummary) {
    const activePlatforms = activationSummary?.active_platforms ?? setting?.target_platforms ?? [];
    const postsPerWeek = activationSummary?.posts_per_week ?? setting?.posts_per_week ?? 7;
    const isPaused = Boolean(setting?.paused);
    const isRefreshing = autopilotQuery.isRefetching || accountsQuery.isRefetching;
    const handleRefresh = () => {
      void autopilotQuery.refetch();
      void accountsQuery.refetch();
    };

    return (
      <Screen refreshing={isRefreshing} onRefresh={handleRefresh}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface }]}>
            <ArrowLeft size={18} color={colors.textPrimary} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>
              {pickLang(language, {
                pt: 'Automatização IA',
                en: 'AI Automation',
                fr: 'Automatisation IA',
                es: 'Automatización IA',
              })}
            </Text>
          </View>
          <RefreshIconButton refreshing={isRefreshing} onPress={handleRefresh} />
          <StatusBadge
            label={
              isPaused
                ? pickLang(language, { pt: 'Em pausa', en: 'Paused', fr: 'En pause', es: 'En pausa' })
                : pickLang(language, { pt: 'Ativa', en: 'Active', fr: 'Active', es: 'Activa' })
            }
            tone={isPaused ? 'warning' : 'success'}
          />
        </View>

        {activationSummary ? (
          <View style={[styles.successBanner, { backgroundColor: colors.successBg, borderColor: colors.success }]}>
            <CheckCircle2 size={20} color={colors.success} />
            <View style={{ flex: 1 }}>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {pickLang(language, {
                  pt: 'Primeira semana preparada pela IA!',
                  en: 'First week prepared by AI!',
                  fr: "Première semaine préparée par l'IA !",
                  es: '¡Primera semana preparada por la IA!',
                })}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                {pickLang(language, {
                  pt: `${activationSummary.created_contents_count} conteúdos criados e colocados no calendário.`,
                  en: `${activationSummary.created_contents_count} posts created and added to your calendar.`,
                  fr: `${activationSummary.created_contents_count} contenus créés et ajoutés au calendrier.`,
                  es: `${activationSummary.created_contents_count} contenidos creados y añadidos al calendario.`,
                })}
              </Text>
            </View>
          </View>
        ) : null}

        <Card>
          <View style={styles.summaryItem}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {pickLang(language, { pt: 'Redes sociais ativas', en: 'Active social networks', fr: 'Réseaux actifs', es: 'Redes activas' })}
            </Text>
            <View style={styles.chipWrap}>
              {activePlatforms.map((plat) => (
                <StatusBadge key={plat} label={PLATFORM_META[plat].label} tone="accent" />
              ))}
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.summaryRow}>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {pickLang(language, { pt: 'Frequência', en: 'Frequency', fr: 'Fréquence', es: 'Frecuencia' })}
            </Text>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {pickLang(language, {
                pt: `${postsPerWeek} / semana`,
                en: `${postsPerWeek} / week`,
                fr: `${postsPerWeek} / semaine`,
                es: `${postsPerWeek} / semana`,
              })}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {pickLang(language, { pt: 'Modo de publicação', en: 'Publishing mode', fr: 'Mode de publication', es: 'Modo de publicación' })}
            </Text>
            <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>
              {(activationSummary?.publish_mode ?? (setting?.approval_mode === 'auto_publish_when_authorized' ? 'automatic' : 'approval')) === 'automatic'
                ? pickLang(language, { pt: 'Automático', en: 'Automatic', fr: 'Automatique', es: 'Automático' })
                : pickLang(language, { pt: 'Com a minha aprovação', en: 'With my approval', fr: 'Avec mon approbation', es: 'Con mi aprobación' })}
            </Text>
          </View>

          {activationSummary?.next_publication_at ? (
            <View style={styles.summaryRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, { pt: 'Próxima publicação', en: 'Next publication', fr: 'Prochaine publication', es: 'Próxima publicación' })}
              </Text>
              <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
                {formatFriendlyDate(activationSummary.next_publication_at, language)}
              </Text>
            </View>
          ) : null}
        </Card>

        <Button
          label={pickLang(language, {
            pt: 'Ver as minhas publicações',
            en: 'View my publications',
            fr: 'Voir mes publications',
            es: 'Ver mis publicaciones',
          })}
          icon={<CalendarCheck size={18} color="#FFFFFF" />}
          onPress={() => router.push('/(tabs)/calendar')}
        />

        <View style={styles.dualRow}>
          <View style={{ flex: 1 }}>
            <Button
              variant="secondary"
              label={
                isPaused
                  ? pickLang(language, { pt: 'Retomar', en: 'Resume', fr: 'Reprendre', es: 'Reanudar' })
                  : pickLang(language, { pt: 'Pausar', en: 'Pause', fr: 'Mettre en pause', es: 'Pausar' })
              }
              icon={isPaused ? <PlayCircle size={16} color={colors.textPrimary} /> : <PauseCircle size={16} color={colors.textPrimary} />}
              loading={pauseMutation.isPending || resumeMutation.isPending}
              onPress={() => (isPaused ? resumeMutation.mutate() : pauseMutation.mutate())}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              variant="secondary"
              label={pickLang(language, { pt: 'Alterar plano', en: 'Edit plan', fr: 'Modifier', es: 'Editar plan' })}
              icon={<Settings2 size={16} color={colors.textPrimary} />}
              onPress={() => {
                setStep(1);
                setEditingWizard(true);
              }}
            />
          </View>
        </View>
      </Screen>
    );
  }

  // 5-STEP GUIDED WIZARD
  return (
    <Screen>
      {/* Top Bar + Step Indicator */}
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => {
            if (step > 1) setStep((s) => (s - 1) as 1 | 2 | 3 | 4 | 5);
            else if (setting?.enabled) setEditingWizard(false);
            else router.back();
          }}
          style={[styles.backBtn, { backgroundColor: colors.surface }]}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
            {pickLang(language, {
              pt: `PASSO ${step} DE 5`,
              en: `STEP ${step} OF 5`,
              fr: `ÉTAPE ${step} SUR 5`,
              es: `PASO ${step} DE 5`,
            })}
          </Text>
          <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
            <View style={[styles.progressFill, { backgroundColor: colors.accent, width: `${(step / 5) * 100}%` }]} />
          </View>
        </View>
      </View>

      {/* STEP 1 — REDES SOCIAIS */}
      {step === 1 ? (
        <View style={styles.stepBody}>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>
            {pickLang(language, {
              pt: 'Onde quer publicar?',
              en: 'Where do you want to publish?',
              fr: 'Où souhaitez-vous publier ?',
              es: '¿Dónde quieres publicar?',
            })}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {pickLang(language, {
              pt: 'Escolha as redes sociais que a IA vai manter ativas.',
              en: 'Choose the social networks AI will keep active.',
              fr: "Choisissez les réseaux sociaux que l'IA animera.",
              es: 'Elige las redes sociales que la IA mantendrá activas.',
            })}
          </Text>

          <View style={styles.optionsList}>
            {ALL_PLATFORMS.map((platform) => {
              const selected = selectedPlatforms.includes(platform);
              const connectedForPlatform = accounts.filter((a) => a.platform === platform);
              return (
                <Pressable
                  key={platform}
                  onPress={() => togglePlatform(platform)}
                  style={[
                    styles.optionCard,
                    {
                      backgroundColor: selected ? colors.accentSoft : colors.surface,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>
                      {PLATFORM_META[platform].label}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                      {connectedForPlatform.length > 0
                        ? pickLang(language, {
                            pt: `${connectedForPlatform.length} conta(s) ligada(s)`,
                            en: `${connectedForPlatform.length} account(s) connected`,
                            fr: `${connectedForPlatform.length} compte(s) connecté(s)`,
                            es: `${connectedForPlatform.length} cuenta(s) conectada(s)`,
                          })
                        : pickLang(language, {
                            pt: 'Pode ligar esta conta depois',
                            en: 'You can connect this account later',
                            fr: 'Connectable plus tard',
                            es: 'Puedes conectar esta cuenta después',
                          })}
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

          {accounts.length === 0 ? (
            <Pressable onPress={() => router.push('/(tabs)/accounts')}>
              <Text style={[typography.caption, { color: colors.accent, fontWeight: '600', textAlign: 'center' }]}>
                {pickLang(language, {
                  pt: 'Ligar contas sociais agora →',
                  en: 'Connect social accounts now →',
                  fr: 'Connecter mes comptes maintenant →',
                  es: 'Conectar cuentas sociales ahora →',
                })}
              </Text>
            </Pressable>
          ) : null}

          <Button
            label={pickLang(language, { pt: 'Continuar', en: 'Continue', fr: 'Continuer', es: 'Continuar' })}
            onPress={() => setStep(2)}
          />
        </View>
      ) : null}

      {/* STEP 2 — FREQUÊNCIA */}
      {step === 2 ? (
        <View style={styles.stepBody}>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>
            {pickLang(language, {
              pt: 'Com que frequência publicar?',
              en: 'How often should we publish?',
              fr: 'À quelle fréquence publier ?',
              es: '¿Con qué frecuencia publicar?',
            })}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {pickLang(language, {
              pt: 'Escolha o ritmo ideal para o seu negócio.',
              en: 'Pick the ideal pace for your business.',
              fr: 'Choisissez le rythme idéal pour votre entreprise.',
              es: 'Elige el ritmo ideal para tu negocio.',
            })}
          </Text>

          <View style={styles.optionsList}>
            {(['1_per_day', '2_per_day', '3_per_week', '5_per_week', 'custom'] as FrequencyPreset[]).map((preset) => {
              const selected = frequencyPreset === preset;
              return (
                <Pressable
                  key={preset}
                  onPress={() => setFrequencyPreset(preset)}
                  style={[
                    styles.optionCard,
                    {
                      backgroundColor: selected ? colors.accentSoft : colors.surface,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>
                      {preset === 'custom'
                        ? pickLang(language, {
                            pt: 'Personalizar frequência',
                            en: 'Customize frequency',
                            fr: 'Personnaliser la fréquence',
                            es: 'Personalizar frecuencia',
                          })
                        : frequencyLabel(preset)}
                    </Text>
                    {preset === '1_per_day' ? (
                      <Text style={[typography.caption, { color: colors.accent, marginTop: 2, fontWeight: '600' }]}>
                        {pickLang(language, {
                          pt: 'Mais popular · 7 publicações por semana',
                          en: 'Most popular · 7 posts per week',
                          fr: 'Le plus populaire · 7 posts par semaine',
                          es: 'Más popular · 7 publicaciones por semana',
                        })}
                      </Text>
                    ) : null}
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

          {frequencyPreset === 'custom' ? (
            <Card>
              <View style={styles.stepperRow}>
                <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
                  {pickLang(language, {
                    pt: 'Publicações por semana',
                    en: 'Posts per week',
                    fr: 'Publications par semaine',
                    es: 'Publicaciones por semana',
                  })}
                </Text>
                <View style={styles.stepperControls}>
                  <Pressable
                    onPress={() => setCustomPostsPerWeek((v) => Math.max(1, v - 1))}
                    style={[styles.stepBtn, { borderColor: colors.borderStrong }]}
                  >
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>−</Text>
                  </Pressable>
                  <Text style={[typography.h2, { color: colors.accent, minWidth: 28, textAlign: 'center' }]}>
                    {customPostsPerWeek}
                  </Text>
                  <Pressable
                    onPress={() => setCustomPostsPerWeek((v) => Math.min(14, v + 1))}
                    style={[styles.stepBtn, { borderColor: colors.borderStrong }]}
                  >
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>+</Text>
                  </Pressable>
                </View>
              </View>
            </Card>
          ) : null}

          <Button
            label={pickLang(language, { pt: 'Continuar', en: 'Continue', fr: 'Continuer', es: 'Continuar' })}
            onPress={() => setStep(3)}
          />
        </View>
      ) : null}

      {/* STEP 3 — CONTEÚDO */}
      {step === 3 ? (
        <View style={styles.stepBody}>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>
            {pickLang(language, {
              pt: 'Como devemos criar os seus conteúdos?',
              en: 'How should we create your content?',
              fr: 'Comment devons-nous créer vos contenus ?',
              es: '¿Cómo debemos crear tus contenidos?',
            })}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {pickLang(language, {
              pt: 'Não precisa de carregar fotos agora — a IA consegue criar tudo com os dados da sua empresa.',
              en: 'No photos needed right now — AI can create everything from your business data.',
              fr: "Aucune photo requise — l'IA peut tout créer à partir des données de votre entreprise.",
              es: 'No necesitas subir fotos ahora — la IA puede crear todo con los datos de tu empresa.',
            })}
          </Text>

          <View style={styles.optionsList}>
            {(
              [
                {
                  key: 'company_and_products' as ContentSource,
                  title: pickLang(language, {
                    pt: 'Utilizar informações e produtos da minha empresa',
                    en: 'Use my company info and products',
                    fr: 'Utiliser les infos et produits de mon entreprise',
                    es: 'Usar la información y productos de mi empresa',
                  }),
                  desc: pickLang(language, {
                    pt: 'Ideal para começar já, mesmo sem fotografias ou vídeos carregados.',
                    en: 'Ideal to start immediately, even with zero photos or videos.',
                    fr: 'Idéal pour démarrer immédiatement, même sans photos.',
                    es: 'Ideal para empezar ya, incluso sin fotos ni videos.',
                  }),
                },
                {
                  key: 'include_my_media' as ContentSource,
                  title: pickLang(language, {
                    pt: 'Utilizar também as fotografias e vídeos que carregar',
                    en: 'Also use the photos and videos I upload',
                    fr: 'Utiliser aussi mes photos et vidéos importées',
                    es: 'Usar también las fotos y videos que suba',
                  }),
                  desc: pickLang(language, {
                    pt: 'Combina a sua biblioteca com conteúdos gerados pela IA.',
                    en: 'Combines your media library with AI-generated content.',
                    fr: "Combine votre médiathèque et les créations de l'IA.",
                    es: 'Combina tu biblioteca con contenido generado por IA.',
                  }),
                },
                {
                  key: 'ai_decides' as ContentSource,
                  title: pickLang(language, {
                    pt: 'Deixar a IA decidir',
                    en: 'Let AI decide',
                    fr: "Laisser l'IA décider",
                    es: 'Dejar que la IA decida',
                  }),
                  desc: pickLang(language, {
                    pt: 'A IA escolhe automaticamente a melhor mistura de produtos, dicas e visuais.',
                    en: 'AI automatically picks the best mix of products, tips, and visuals.',
                    fr: "L'IA choisit automatiquement le meilleur équilibre.",
                    es: 'La IA elige automáticamente la mejor combinación.',
                  }),
                },
              ]
            ).map((opt) => {
              const selected = contentSource === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setContentSource(opt.key)}
                  style={[
                    styles.optionCard,
                    {
                      backgroundColor: selected ? colors.accentSoft : colors.surface,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>{opt.title}</Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                      {opt.desc}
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

          <Button
            label={pickLang(language, { pt: 'Continuar', en: 'Continue', fr: 'Continuer', es: 'Continuar' })}
            onPress={() => setStep(4)}
          />
        </View>
      ) : null}

      {/* STEP 4 — PUBLICAÇÃO */}
      {step === 4 ? (
        <View style={styles.stepBody}>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>
            {pickLang(language, {
              pt: 'Como prefere publicar?',
              en: 'How would you like to publish?',
              fr: 'Comment préférez-vous publier ?',
              es: '¿Cómo prefieres publicar?',
            })}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {pickLang(language, {
              pt: 'Por segurança, recomendamos rever a primeira semana antes de ativar publicação automática.',
              en: 'For safety, we recommend reviewing your first week before turning on auto-publishing.',
              fr: 'Par sécurité, nous recommandons de valider la première semaine.',
              es: 'Por seguridad, recomendamos revisar la primera semana antes de publicar automáticamente.',
            })}
          </Text>

          <View style={styles.optionsList}>
            <Pressable
              onPress={() => {
                setPublishMode('approval');
                setConfirmAutoConsent(false);
              }}
              style={[
                styles.optionCard,
                {
                  backgroundColor: publishMode === 'approval' ? colors.accentSoft : colors.surface,
                  borderColor: publishMode === 'approval' ? colors.accent : colors.border,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <StatusBadge
                  label={pickLang(language, { pt: 'RECOMENDADO', en: 'RECOMMENDED', fr: 'RECOMMANDÉ', es: 'RECOMENDADO' })}
                  tone="success"
                />
                <Text style={[typography.h3, { color: colors.textPrimary, marginTop: 6 }]}>
                  {pickLang(language, {
                    pt: 'Preparar publicações para eu aprovar',
                    en: 'Prepare posts for my approval',
                    fr: 'Préparer les publications pour approbation',
                    es: 'Preparar publicaciones para mi aprobación',
                  })}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                  {pickLang(language, {
                    pt: 'A IA prepara a primeira semana no calendário e aprova com 1 toque.',
                    en: 'AI prepares the first week in your calendar and you approve in 1 tap.',
                    fr: "L'IA prépare la première semaine et vous approuvez en 1 clic.",
                    es: 'La IA prepara la primera semana y apruebas con 1 toque.',
                  })}
                </Text>
              </View>
              <View
                style={[
                  styles.checkCircle,
                  {
                    backgroundColor: publishMode === 'approval' ? colors.accent : 'transparent',
                    borderColor: publishMode === 'approval' ? colors.accent : colors.borderStrong,
                  },
                ]}
              >
                {publishMode === 'approval' ? <Check size={14} color="#FFFFFF" /> : null}
              </View>
            </Pressable>

            <Pressable
              onPress={() => setPublishMode('automatic')}
              style={[
                styles.optionCard,
                {
                  backgroundColor: publishMode === 'automatic' ? colors.accentSoft : colors.surface,
                  borderColor: publishMode === 'automatic' ? colors.accent : colors.border,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {pickLang(language, {
                    pt: 'Criar e publicar automaticamente',
                    en: 'Create and publish automatically',
                    fr: 'Créer et publier automatiquement',
                    es: 'Crear y publicar automáticamente',
                  })}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                  {pickLang(language, {
                    pt: 'A IA agenda e publica automaticamente nas contas autorizadas.',
                    en: 'AI schedules and publishes automatically to authorized accounts.',
                    fr: "L'IA programme et publie automatiquement sur vos comptes.",
                    es: 'La IA programa y publica automáticamente en tus cuentas.',
                  })}
                </Text>
              </View>
              <View
                style={[
                  styles.checkCircle,
                  {
                    backgroundColor: publishMode === 'automatic' ? colors.accent : 'transparent',
                    borderColor: publishMode === 'automatic' ? colors.accent : colors.borderStrong,
                  },
                ]}
              >
                {publishMode === 'automatic' ? <Check size={14} color="#FFFFFF" /> : null}
              </View>
            </Pressable>
          </View>

          {publishMode === 'automatic' ? (
            <Pressable
              onPress={() => setConfirmAutoConsent((v) => !v)}
              style={[styles.consentBox, { backgroundColor: colors.warningBg, borderColor: colors.warning }]}
            >
              <ShieldCheck size={18} color={colors.warning} />
              <Text style={[typography.caption, { color: colors.textPrimary, flex: 1 }]}>
                {pickLang(language, {
                  pt: 'Confirmo que autorizo o ZYVO Social a agendar e publicar automaticamente nas redes selecionadas.',
                  en: 'I confirm I authorize ZYVO Social to automatically schedule and publish to selected networks.',
                  fr: "Je confirme autoriser ZYVO Social à publier automatiquement sur les réseaux sélectionnés.",
                  es: 'Confirmo que autorizo a ZYVO Social a programar y publicar automáticamente.',
                })}
              </Text>
              <View
                style={[
                  styles.checkCircle,
                  {
                    backgroundColor: confirmAutoConsent ? colors.warning : 'transparent',
                    borderColor: colors.warning,
                  },
                ]}
              >
                {confirmAutoConsent ? <Check size={14} color="#FFFFFF" /> : null}
              </View>
            </Pressable>
          ) : null}

          <Button
            label={pickLang(language, { pt: 'Continuar', en: 'Continue', fr: 'Continuer', es: 'Continuar' })}
            disabled={publishMode === 'automatic' && !confirmAutoConsent}
            onPress={() => setStep(5)}
          />
        </View>
      ) : null}

      {/* STEP 5 — ATIVAR */}
      {step === 5 ? (
        <View style={styles.stepBody}>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>
            {pickLang(language, {
              pt: 'Tudo pronto para ativar',
              en: 'Ready to activate',
              fr: 'Tout est prêt',
              es: 'Todo listo para activar',
            })}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {pickLang(language, {
              pt: 'A IA vai preparar imediatamente a sua primeira semana de publicações.',
              en: 'AI will immediately prepare your first week of publications.',
              fr: "L'IA va préparer immédiatement votre première semaine de publications.",
              es: 'La IA preparará de inmediato tu primera semana de publicaciones.',
            })}
          </Text>

          <Card>
            <View style={styles.summaryRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, { pt: 'Redes sociais', en: 'Social networks', fr: 'Réseaux', es: 'Redes' })}
              </Text>
              <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700', textAlign: 'right', flex: 1 }]}>
                {selectedPlatforms.map((p) => PLATFORM_META[p].label).join(', ')}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, { pt: 'Frequência', en: 'Frequency', fr: 'Fréquence', es: 'Frecuencia' })}
              </Text>
              <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>
                {frequencyLabel(frequencyPreset)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(language, { pt: 'Publicação', en: 'Publishing', fr: 'Publication', es: 'Publicación' })}
              </Text>
              <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>
                {publishMode === 'automatic'
                  ? pickLang(language, { pt: 'Automática', en: 'Automatic', fr: 'Automatique', es: 'Automática' })
                  : pickLang(language, { pt: '1.ª semana para aprovação', en: '1st week for approval', fr: '1re semaine à approuver', es: '1.ª semana para aprobar' })}
              </Text>
            </View>
          </Card>

          {errorMsg ? (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}>
              <Text style={[typography.caption, { color: colors.danger }]}>{errorMsg}</Text>
              {needsCredits ? (
                <Button
                  variant="secondary"
                  label={pickLang(language, { pt: 'Carregar créditos', en: 'Top up credits', fr: 'Recharger crédits', es: 'Recargar créditos' })}
                  icon={<Wallet size={16} color={colors.textPrimary} />}
                  onPress={() => router.push('/wallet')}
                />
              ) : null}
            </View>
          ) : null}

          <Button
            label={
              activateMutation.isPending
                ? pickLang(language, {
                    pt: 'A preparar a sua semana com IA...',
                    en: 'Preparing your week with AI...',
                    fr: 'Préparation de votre semaine...',
                    es: 'Preparando tu semana con IA...',
                  })
                : pickLang(language, {
                    pt: 'ATIVAR A MINHA AUTOMATIZAÇÃO',
                    en: 'ACTIVATE MY AUTOMATION',
                    fr: 'ACTIVER MON AUTOMATISATION',
                    es: 'ACTIVAR MI AUTOMATIZACIÓN',
                  })
            }
            icon={<Sparkles size={18} color="#FFFFFF" />}
            loading={activateMutation.isPending}
            onPress={() => activateMutation.mutate()}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 6,
  },
  progressFill: {
    height: 5,
    borderRadius: 3,
  },
  stepBody: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  optionsList: {
    gap: spacing.sm,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  summaryItem: {
    gap: spacing.xs,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  divider: {
    height: 1,
    marginVertical: spacing.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  dualRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  errorBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
});
