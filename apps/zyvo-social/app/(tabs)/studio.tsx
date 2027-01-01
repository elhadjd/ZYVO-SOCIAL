import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Bot, Image as ImageIcon, ShoppingBag, Sparkles, Video, Wand2 } from 'lucide-react-native';
import {
  PLATFORM_META,
  type AssistantResponse,
  type SocialPlatform,
  type SupportedLanguage,
  type ToneOfVoice,
} from '@zyvo/social-contracts';
import { ApiError } from '../../src/api/client';
import { AiFillButton } from '../../src/components/AiFillButton';
import { ProductImageCreativePanel } from '../../src/components/ProductImageCreativePanel';
import { Button, Card, Chip, Input, PageHeader, Screen, StateView, StatusBadge } from '../../src/components/ui';
import { getDictionary } from '../../src/i18n/translations';
import { apiClient, useAuthStore } from '../../src/store/authStore';
import { radius, shadows, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';
import { formatCreditsCompact, formatToneLabel, pickLang } from '../../src/utils/formatters';
import { handleBillingErrorRedirect, openTokenizedWalletTopup } from '../../src/utils/walletTopup';

const ALL_PLATFORMS: SocialPlatform[] = [
  'instagram_professional',
  'facebook_page',
  'google_business_profile',
  'tiktok',
];
const TONES: ToneOfVoice[] = ['professional', 'friendly', 'bold', 'luxury', 'educational', 'playful'];
const PRODUCT_THUMBS = [
  require('../../assets/demo/espresso.jpg'),
  require('../../assets/demo/coldbrew.jpg'),
];

export default function UnifiedAiStudioScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ prompt?: string; productId?: string; mode?: string }>();
  const appLang = useAuthStore((s) => s.language);
  const { colors } = useTheme();
  const t = getDictionary(appLang);

  const [mode, setMode] = useState<'create' | 'assistant'>(params.mode === 'assistant' ? 'assistant' : 'create');
  const [instruction, setInstruction] = useState(params.prompt ?? '');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    params.productId ? Number(params.productId) : null
  );
  const [targetPlatforms, setTargetPlatforms] = useState<SocialPlatform[]>(ALL_PLATFORMS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [tone, setTone] = useState<ToneOfVoice>('friendly');
  const [language, setLanguage] = useState<SupportedLanguage>(appLang);
  React.useEffect(() => {
    setLanguage(appLang);
  }, [appLang]);
  const [assistantMessage, setAssistantMessage] = useState('');
  const [assistantResult, setAssistantResult] = useState<AssistantResponse | null>(null);
  const [errorBanner, setErrorBanner] = useState<{ message: string; topupUrl?: string } | null>(null);

  useEffect(() => {
    if (params.prompt) setInstruction(params.prompt);
    if (params.productId) setSelectedProductId(Number(params.productId));
    if (params.mode === 'assistant') setMode('assistant');
  }, [params.prompt, params.productId, params.mode]);

  const aiStatusQuery = useQuery({
    queryKey: ['social-ai-status'],
    queryFn: () => apiClient.getAiStatus(),
  });

  const catalogQuery = useQuery({
    queryKey: ['social-products'],
    queryFn: () => apiClient.getProducts(),
  });

  const estimateQuery = useQuery({
    queryKey: ['wallet-estimate', mode === 'create' ? 'ai_text_generation' : 'ai_assistant'],
    queryFn: () => apiClient.estimateWalletCost(mode === 'create' ? 'ai_text_generation' : 'ai_assistant'),
  });

  const togglePlatform = (p: SocialPlatform) => {
    setTargetPlatforms((prev) =>
      prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]
    );
  };

  const generateMutation = useMutation({
    mutationFn: (overrideInstruction?: string) =>
      apiClient.generateContent({
        instruction: (overrideInstruction ?? instruction).trim(),
        product_id: selectedProductId,
        target_platforms: targetPlatforms,
        tone_of_voice: tone,
        language,
        idempotency_key: `studio-${Date.now()}`,
      }),
    onSuccess: (res) => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['social-wallet'] });
      router.push({ pathname: '/editor', params: { id: String(res.data.id) } });
    },
    onError: (err) => {
      if (handleBillingErrorRedirect(err, router)) return;
      if (err instanceof ApiError) {
        setErrorBanner({ message: err.message, topupUrl: err.isInsufficientBalance ? err.topupUrl : undefined });
      } else {
        setErrorBanner({ message: (err as Error).message });
      }
    },
  });

  const assistantMutation = useMutation({
    mutationFn: (msg: string) =>
      apiClient.runAssistant({
        message: msg,
        language,
        product_id: selectedProductId,
        idempotency_key: `assist-${Date.now()}`,
      }),
    onSuccess: (res) => {
      setErrorBanner(null);
      setAssistantResult(res.data);
      setAssistantMessage('');
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['social-wallet'] });
    },
    onError: (err) => {
      if (handleBillingErrorRedirect(err, router)) return;
      if (err instanceof ApiError) {
        setErrorBanner({ message: err.message, topupUrl: err.isInsufficientBalance ? err.topupUrl : undefined });
      } else {
        setErrorBanner({ message: (err as Error).message });
      }
    },
  });

  const textAvailable = aiStatusQuery.data?.text_generation.available ?? true;
  const estimate = estimateQuery.data?.data;

  const quickAssistantPrompts =
    appLang === 'pt'
      ? [
          { title: 'Promover destaque', msg: 'Cria uma publicação para promover o nosso Single Origin Espresso' },
          { title: 'Plano semanal', msg: 'Prepara 3 conteúdos equilibrados para toda esta semana' },
          { title: 'Oferta especial', msg: 'Cria uma campanha promocional para atrair novos clientes este fim de semana' },
          { title: 'Novidade da marca', msg: 'Apresenta a nossa novidade principal de forma envolvente' },
        ]
      : [
          { title: 'Spotlight product', msg: 'Create a post to promote our top-selling product' },
          { title: 'Weekly plan', msg: 'Prepare 3 balanced posts for this entire week' },
          { title: 'Weekend offer', msg: 'Create a special weekend campaign for our active offer' },
          { title: 'Brand highlight', msg: 'Introduce our flagship offering to attract new customers' },
        ];

  const zeroTypingIdeas = [
    {
      label: pickLang(appLang, { pt: '✦ Oferta especial', en: '✦ Special offer', fr: '✦ Offre spéciale', es: '✦ Oferta especial' }),
      prompt: pickLang(appLang, {
        pt: 'Criar uma campanha promocional irresistível para atrair novos clientes esta semana.',
        en: 'Create an irresistible promotional campaign to attract new customers this week.',
        fr: 'Créer une campagne promotionnelle attractive pour attirer de nouveaux clients cette semaine.',
        es: 'Crear una campaña promocional atractiva para atraer nuevos clientes esta semana.',
      }),
    },
    {
      label: pickLang(appLang, { pt: 'Novidade', en: 'New arrival', fr: 'Nouveauté', es: 'Novedad' }),
      prompt: pickLang(appLang, {
        pt: 'Apresentar a nossa novidade principal destacando os benefícios reais para o cliente.',
        en: 'Showcase our newest offering highlighting real customer benefits.',
        fr: 'Présenter notre nouveauté principale en mettant en valeur les bénéfices clients.',
        es: 'Presentar nuestra novedad principal destacando los beneficios reales.',
      }),
    },
    {
      label: pickLang(appLang, { pt: 'Dica útil', en: 'Quick tip', fr: 'Conseil utile', es: 'Consejo útil' }),
      prompt: pickLang(appLang, {
        pt: 'Partilhar uma dica prática e educativa útil para o nosso público-alvo.',
        en: 'Share a practical educational tip useful for our target audience.',
        fr: 'Partager un conseil pratique et utile pour notre audience.',
        es: 'Compartir un consejo práctico y educativo útil para nuestro público.',
      }),
    },
  ];

  const handleInstantAiCreate = () => {
    const defaultPrompt =
      instruction.trim() ||
      pickLang(appLang, {
        pt: 'Criar uma publicação profissional e envolvente com base nos dados, produtos e serviços da minha empresa.',
        en: 'Create an engaging professional post based on my company information, products, and services.',
        fr: 'Créer une publication professionnelle basée sur mon entreprise, mes produits et mes services.',
        es: 'Crear una publicación profesional y atractiva basada en mi empresa, productos y servicios.',
      });
    setInstruction(defaultPrompt);
    generateMutation.mutate(defaultPrompt);
  };

  return (
    <Screen>
      <PageHeader
        title={pickLang(appLang, {
          pt: 'Criar uma publicação',
          en: 'Create a post',
          fr: 'Créer une publication',
          es: 'Crear una publicación',
        })}
        subtitle={pickLang(appLang, {
          pt: 'Carregue uma foto ou vídeo, ou deixe a IA criar tudo por si.',
          en: 'Upload a photo or video, or let AI create everything for you.',
          fr: "Importez une photo ou vidéo, ou laissez l'IA tout créer.",
          es: 'Sube una foto o video, o deja que la IA cree todo por ti.',
        })}
        right={
          estimate ? (
            <Pressable onPress={() => router.push('/wallet')}>
              <StatusBadge
                label={
                  estimate.pricing_configured
                    ? formatCreditsCompact(estimate.estimated_cost, estimate.currency, appLang)
                    : formatCreditsCompact(estimate.available_balance, estimate.currency, appLang)
                }
                tone={estimate.sufficient_balance ? 'accent' : 'danger'}
              />
            </Pressable>
          ) : null
        }
      />

      {/* Two Clear Zero-Friction Paths: Create with AI (No Prompt Required) OR Upload Photo/Video */}
      {mode === 'create' ? (
        <View style={{ gap: spacing.sm }}>
          <Pressable
            onPress={handleInstantAiCreate}
            disabled={generateMutation.isPending || !textAvailable}
            style={({ pressed }) => [
              {
                backgroundColor: colors.navy,
                borderRadius: radius.xl,
                padding: spacing.lg,
                opacity: pressed || generateMutation.isPending ? 0.9 : 1,
                ...shadows.floating,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Sparkles size={15} color="#FFFFFF" />
              <Text style={[typography.caption, { color: 'rgba(255,255,255,0.8)', fontWeight: '700' }]}>
                {pickLang(appLang, { pt: 'SEM ESCREVER NADA', en: 'NO TYPING NEEDED', fr: 'SANS RIEN ÉCRIRE', es: 'SIN ESCRIBIR NADA' })}
              </Text>
            </View>
            <Text style={[typography.h2, { color: '#FFFFFF', marginTop: 6 }]}>
              {generateMutation.isPending
                ? pickLang(appLang, { pt: 'A IA está a preparar a publicação...', en: 'AI is preparing your post...', fr: "L'IA prépare votre post...", es: 'La IA está preparando tu post...' })
                : pickLang(appLang, { pt: 'Criar com IA agora', en: 'Create with AI now', fr: "Créer avec l'IA maintenant", es: 'Crear con IA ahora' })}
            </Text>
            <Text style={[typography.caption, { color: 'rgba(255,255,255,0.75)', marginTop: 4 }]}>
              {pickLang(appLang, {
                pt: 'A IA usa os dados e produtos da sua empresa e prepara tudo para publicar ou agendar.',
                en: 'AI uses your business and products and prepares everything ready to publish or schedule.',
                fr: "L'IA utilise vos données d'entreprise et prépare tout automatiquement.",
                es: 'La IA usa tus datos y productos y prepara todo listo para publicar o programar.',
              })}
            </Text>
          </Pressable>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable
              onPress={() => router.push('/(tabs)/library')}
              style={[
                {
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: radius.lg,
                  padding: spacing.md,
                  gap: 6,
                },
              ]}
            >
              <ImageIcon size={20} color={colors.accent} />
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {pickLang(appLang, { pt: 'Carregar foto', en: 'Upload photo', fr: 'Importer photo', es: 'Subir foto' })}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(appLang, { pt: 'Galeria ou câmara', en: 'Gallery or camera', fr: 'Galerie ou caméra', es: 'Galería o cámara' })}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/video-studio')}
              style={[
                {
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: radius.lg,
                  padding: spacing.md,
                  gap: 6,
                },
              ]}
            >
              <Video size={20} color={colors.accent} />
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {pickLang(appLang, { pt: 'Carregar vídeo', en: 'Upload video', fr: 'Importer vidéo', es: 'Subir video' })}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {pickLang(appLang, { pt: 'Edição automática IA', en: 'Auto AI editing', fr: 'Montage auto IA', es: 'Edición auto IA' })}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Secondary Mode Switcher (Create vs Chat Assistant) */}
      <View style={[styles.segmented, { backgroundColor: colors.surfaceSubtle }]}>
        <Pressable
          onPress={() => setMode('create')}
          style={[styles.segBtn, mode === 'create' && { backgroundColor: colors.surface, ...shadows.card }]}
        >
          <Wand2 size={15} color={mode === 'create' ? colors.accent : colors.textSecondary} />
          <Text style={[typography.caption, { color: mode === 'create' ? colors.textPrimary : colors.textSecondary, fontWeight: '600' }]}>
            {pickLang(appLang, { pt: 'Personalizar (Opcional)', en: 'Customize (Optional)', fr: 'Personnaliser', es: 'Personalizar' })}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMode('assistant')}
          style={[styles.segBtn, mode === 'assistant' && { backgroundColor: colors.surface, ...shadows.card }]}
        >
          <Bot size={15} color={mode === 'assistant' ? colors.accent : colors.textSecondary} />
          <Text style={[typography.caption, { color: mode === 'assistant' ? colors.textPrimary : colors.textSecondary, fontWeight: '600' }]}>
            {pickLang(appLang, { pt: 'Assistente IA', en: 'AI Assistant', fr: 'Assistant IA', es: 'Asistente IA' })}
          </Text>
        </Pressable>
      </View>

      {aiStatusQuery.data && !textAvailable ? (
        <StateView
          kind="unavailable"
          title={t.aiContent.unavailableTitle}
          message={t.aiContent.unavailableBody}
          actionLabel={t.aiContent.openEditor}
          onAction={() => router.push('/editor')}
        />
      ) : null}

      {errorBanner ? (
        <Card style={{ backgroundColor: colors.dangerBg }}>
          <Text style={[typography.caption, { color: colors.danger }]}>{errorBanner.message}</Text>
          {errorBanner.topupUrl ? (
            <Button
              label={pickLang(appLang, { pt: 'Carregar Créditos IA', en: 'Top Up AI Credits', fr: 'Recharger Crédits IA', es: 'Recargar Créditos IA' })}
              variant="primary"
              size="sm"
              onPress={() => {
                void openTokenizedWalletTopup('/(tabs)/studio', appLang).then((res) => {
                  if (res.status === 'success') {
                    setErrorBanner(null);
                    void queryClient.invalidateQueries({ queryKey: ['social-wallet'] });
                    void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
                  }
                });
              }}
            />
          ) : null}
        </Card>
      ) : null}

      {mode === 'create' ? (
        <>
          {/* Visual Product Picker from ZYVO Commercial — auto-fills campaign prompt on tap */}
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {pickLang(appLang, {
                pt: '1. Escolher produto do catálogo (preenche automaticamente)',
                en: '1. Pick a catalog product (auto-fills campaign)',
                fr: '1. Choisir un produit du catalogue (remplissage auto)',
                es: '1. Elegir producto del catálogo (rellena automáticamente)',
              })}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.prodRow}>
              {(catalogQuery.data?.data ?? []).slice(0, 12).map((prod) => {
                const selected = selectedProductId === prod.id;
                const thumbUrl = prod.image || prod.images?.[0]?.url || null;
                return (
                  <Pressable
                    key={prod.id}
                    onPress={() => {
                      const nextId = selected ? null : prod.id;
                      setSelectedProductId(nextId);
                      if (nextId && !instruction.trim()) {
                        setInstruction(
                          pickLang(appLang, {
                            pt: `Promover "${prod.name}" destacando os seus benefícios e incentivando o cliente a saber mais.`,
                            en: `Promote "${prod.name}" highlighting its key benefits and encouraging customers to learn more.`,
                            fr: `Promouvoir « ${prod.name} » en mettant en valeur ses bénéfices clients.`,
                            es: `Promocionar "${prod.name}" destacando sus beneficios principales.`,
                          })
                        );
                      }
                    }}
                    style={[
                      styles.prodCard,
                      { backgroundColor: colors.surface, borderColor: selected ? colors.accent : 'transparent', borderWidth: 2 },
                    ]}
                  >
                    {thumbUrl ? (
                      <Image source={{ uri: thumbUrl }} style={styles.prodImg} resizeMode="cover" />
                    ) : (
                      <View style={[styles.prodImg, { backgroundColor: colors.surfaceSubtle, alignItems: 'center', justifyContent: 'center' }]}>
                        <ShoppingBag size={24} color={colors.textMuted} />
                      </View>
                    )}
                    <View style={{ padding: 8 }}>
                      <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]} numberOfLines={1}>
                        {prod.name}
                      </Text>
                      {prod.price != null ? (
                        <Text style={[typography.micro, { color: colors.accent }]}>{prod.price.toFixed(2)}</Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Zero-Typing 1-Tap Quick Ideas */}
          <View style={styles.chipWrap}>
            {zeroTypingIdeas.map((idea) => (
              <Chip
                key={idea.label}
                label={idea.label}
                selected={instruction === idea.prompt}
                onPress={() => setInstruction(idea.prompt)}
              />
            ))}
          </View>

          {selectedProductId && (catalogQuery.data?.data ?? []).find((p) => p.id === selectedProductId) ? (
            <ProductImageCreativePanel
              product={(catalogQuery.data?.data ?? []).find((p) => p.id === selectedProductId)!}
              instruction={instruction}
              targetPlatforms={targetPlatforms}
              language={language}
              onCreated={(contentId) => router.push({ pathname: '/editor', params: { id: String(contentId) } })}
              onError={(message, topupUrl) => setErrorBanner({ message, topupUrl })}
            />
          ) : null}

          <Card>
            <Input
              label={appLang === 'pt' ? '2. O que quer comunicar?' : '2. What do you want to promote?'}
              labelRight={
                <AiFillButton
                  field="prompt"
                  currentValue={instruction}
                  productId={selectedProductId}
                  language={language}
                  onFilled={(v) => {
                    setErrorBanner(null);
                    setInstruction(v);
                  }}
                  onError={(message) => setErrorBanner({ message })}
                />
              }
              value={instruction}
              onChangeText={setInstruction}
              multiline
              placeholder={
                appLang === 'pt'
                  ? 'Ex: Promover o nosso produto principal com oferta especial este fim de semana...'
                  : 'e.g. Promote our flagship product with a special weekend offer...'
              }
            />

            <View style={{ gap: 8 }}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {appLang === 'pt' ? '3. Publicar em (IA adapta tudo)' : '3. Adapt for platforms'}
              </Text>
              <View style={styles.chipWrap}>
                {ALL_PLATFORMS.map((p) => (
                  <Chip
                    key={p}
                    label={PLATFORM_META[p].shortLabel}
                    selected={targetPlatforms.includes(p)}
                    onPress={() => togglePlatform(p)}
                  />
                ))}
              </View>
            </View>

            <Pressable onPress={() => setShowAdvanced((v) => !v)}>
              <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>
                {showAdvanced
                  ? appLang === 'pt' ? '− Ocultar ajustes de tom e idioma' : '− Hide tone & language'
                  : appLang === 'pt' ? '+ Personalizar tom ou idioma (opcional)' : '+ Customize tone or language (optional)'}
              </Text>
            </Pressable>

            {showAdvanced ? (
              <View style={{ gap: spacing.sm }}>
                <View style={styles.chipWrap}>
                  {TONES.map((item) => (
                    <Chip key={item} label={formatToneLabel(item, appLang)} selected={tone === item} onPress={() => setTone(item)} />
                  ))}
                </View>
                <View style={styles.chipWrap}>
                  <Chip label="Português" selected={language === 'pt'} onPress={() => setLanguage('pt')} />
                  <Chip label="English" selected={language === 'en'} onPress={() => setLanguage('en')} />
                  <Chip label="Français" selected={language === 'fr'} onPress={() => setLanguage('fr')} />
                  <Chip label="Español" selected={language === 'es'} onPress={() => setLanguage('es')} />
                </View>
              </View>
            ) : null}

            <Button
              label={
                generateMutation.isPending
                  ? t.aiContent.generating
                  : pickLang(appLang, {
                      pt: `Gerar para ${targetPlatforms.length} redes`,
                      en: `Generate for ${targetPlatforms.length} platforms`,
                      fr: `Générer pour ${targetPlatforms.length} réseaux`,
                      es: `Generar para ${targetPlatforms.length} redes`,
                    })
              }
              variant="spark"
              icon={<Sparkles size={16} color="#FFFFFF" />}
              loading={generateMutation.isPending}
              disabled={!instruction.trim() || !textAvailable}
              onPress={() => generateMutation.mutate()}
            />
          </Card>

          {/* Creative Studios Row */}
          <View style={[styles.studioRow, { paddingBottom: 92 }]}>
            <Pressable onPress={() => router.push('/image-studio')} style={[styles.studioTile, { backgroundColor: colors.surface }]}>
              <ImageIcon size={20} color={colors.accent} />
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {pickLang(appLang, { pt: 'Estúdio de Imagem', en: 'Image Studio', fr: 'Studio Image', es: 'Estudio de Imagen' })}
              </Text>
              <Text style={[typography.micro, { color: colors.textMuted }]}>
                {pickLang(appLang, { pt: 'Visuais com IA', en: 'AI visuals', fr: 'Visuels IA', es: 'Visuales IA' })}
              </Text>
            </Pressable>
            <Pressable onPress={() => router.push('/video-studio')} style={[styles.studioTile, { backgroundColor: colors.surface }]}>
              <Video size={20} color={colors.coral} />
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {pickLang(appLang, { pt: 'Estúdio de Vídeo', en: 'Video Studio', fr: 'Studio Vidéo', es: 'Estudio de Video' })}
              </Text>
              <Text style={[typography.micro, { color: colors.textMuted }]}>Reels & TikTok</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <View style={{ gap: spacing.md }}>
          <Card style={{ backgroundColor: colors.navy }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.botAvatar, { backgroundColor: colors.accent }]}>
                <Bot size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: '#FAF9F6' }]}>
                  {appLang === 'pt' ? 'Assistente ZYVO Marketing' : 'ZYVO Marketing Assistant'}
                </Text>
                <Text style={[typography.caption, { color: colors.textOnDarkMuted }]}>
                  {appLang === 'pt'
                    ? 'Ligado aos seus produtos e promoções reais.'
                    : 'Connected to your live products & promotions.'}
                </Text>
              </View>
            </View>
          </Card>

          <View style={styles.promptGrid}>
            {quickAssistantPrompts.map((item) => (
              <Pressable
                key={item.title}
                onPress={() => setAssistantMessage(item.msg)}
                style={[styles.quickPromptTile, { backgroundColor: colors.surface }]}
              >
                <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 13.5 }]}>{item.title}</Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                  {item.msg}
                </Text>
              </Pressable>
            ))}
          </View>

          <Card>
            <Input
              value={assistantMessage}
              onChangeText={setAssistantMessage}
              multiline
              placeholder={
                appLang === 'pt'
                  ? 'Peça algo ao assistente... ex: Prepara a campanha de fim de semana'
                  : 'Ask anything... e.g. Prepare our weekend campaign'
              }
            />
            <Button
              label={
                assistantMutation.isPending
                  ? appLang === 'pt' ? 'A criar estratégia...' : 'Thinking...'
                  : appLang === 'pt' ? 'Pedir ao Assistente IA' : 'Run AI Assistant'
              }
              variant="spark"
              icon={<Sparkles size={16} color="#FFFFFF" />}
              loading={assistantMutation.isPending}
              disabled={!assistantMessage.trim() || !textAvailable}
              onPress={() => assistantMutation.mutate(assistantMessage.trim())}
            />
          </Card>

          {assistantResult ? (
            <Card>
              <StatusBadge label={`ASSISTANT · ${assistantResult.intent.toUpperCase()}`} tone="accent" />
              <Text style={[typography.body, { color: colors.textPrimary }]}>{assistantResult.reply}</Text>
              {assistantResult.created_contents.map((draft) => (
                <Pressable
                  key={draft.id}
                  onPress={() => router.push({ pathname: '/editor', params: { id: String(draft.id) } })}
                  style={[styles.draftCard, { backgroundColor: colors.surfaceSubtle }]}
                >
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>{draft.title}</Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                    {draft.body}
                  </Text>
                  <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
                    {appLang === 'pt' ? 'Rever e publicar →' : 'Review & publish →'}
                  </Text>
                </Pressable>
              ))}
            </Card>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.full,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  prodRow: { gap: spacing.sm, paddingRight: spacing.lg },
  prodCard: {
    width: 132,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadows.card,
  },
  prodImg: { width: '100%', height: 78 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  studioRow: { flexDirection: 'row', gap: spacing.md },
  studioTile: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 4,
    ...shadows.card,
  },
  botAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quickPromptTile: {
    flexBasis: '48%',
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
    ...shadows.card,
  },
  draftCard: {
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
});
