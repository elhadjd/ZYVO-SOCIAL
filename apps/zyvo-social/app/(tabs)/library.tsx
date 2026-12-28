import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Check,
  Crop,
  Layers,
  Plus,
  Sparkles,
  Star,
  Upload,
  Wand2,
} from 'lucide-react-native';
import type {
  AssetAutopilotPolicy,
  SmartMediaAsset,
} from '@zyvo/social-contracts';
import { Button, Card, Chip, Input, PageHeader, Screen, StateView, StatusBadge } from '../../src/components/ui';
import { apiClient, useAuthStore } from '../../src/store/authStore';
import { radius, shadows, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

const DEMO_THUMBS = [
  require('../../assets/demo/espresso.jpg'),
  require('../../assets/demo/coldbrew.jpg'),
  require('../../assets/demo/welcome_studio.jpg'),
];

type LibraryTab = 'media' | 'analysis' | 'carousel' | 'contents';

const POLICY_LABELS: Record<AssetAutopilotPolicy, { pt: string; en: string; tone: 'success' | 'info' | 'warning' | 'neutral' }> = {
  approved_auto: { pt: 'Auto IA', en: 'Auto AI', tone: 'success' },
  manual_approval: { pt: 'Manual', en: 'Manual', tone: 'info' },
  do_not_use: { pt: 'Não usar', en: 'Excluded', tone: 'warning' },
  archived: { pt: 'Arquivado', en: 'Archived', tone: 'neutral' },
};

export default function SmartMediaLibraryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const queryClient = useQueryClient();
  const { language, token } = useAuthStore();
  const { colors, isDark } = useTheme();
  const pt = language === 'pt';

  const [tab, setTab] = useState<LibraryTab>(
    params.tab === 'analysis' || params.tab === 'carousel' || params.tab === 'contents' ? params.tab : 'media'
  );
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);
  const [carouselAssetIds, setCarouselAssetIds] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (params.tab === 'media' || params.tab === 'analysis' || params.tab === 'carousel' || params.tab === 'contents') {
      setTab(params.tab);
    }
  }, [params.tab]);

  const assetsQuery = useQuery({
    queryKey: ['social-assets'],
    queryFn: () => apiClient.listAssets(),
    enabled: tab !== 'contents',
  });

  const contentsQuery = useQuery({
    queryKey: ['social-contents', debouncedSearch],
    queryFn: () => apiClient.listContents({ search: debouncedSearch || undefined }),
    enabled: tab === 'contents',
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        quality: 0.75,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      });
      if (picked.canceled || !picked.assets.length) return null;
      const uploaded: SmartMediaAsset[] = [];
      for (const f of picked.assets.slice(0, 5)) {
        const res = await apiClient.uploadAsset({
          uri: f.uri,
          name: f.fileName || `media_${Date.now()}.jpg`,
          type: f.mimeType || 'image/jpeg',
        });
        uploaded.push(res.data as SmartMediaAsset);
      }
      return uploaded;
    },
    onSuccess: (res) => {
      if (!res) return;
      setFeedback(pt ? `${res.length} ficheiro(s) carregado(s) e analisado(s) pela IA.` : `${res.length} file(s) uploaded and analyzed by AI.`);
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
    },
    onError: (err) => setFeedback((err as Error).message),
  });

  const policyMutation = useMutation({
    mutationFn: ({ id, policy }: { id: number; policy: AssetAutopilotPolicy }) =>
      apiClient.updateAssetMetadata(id, { autopilot_policy: policy }),
    onSuccess: () => {
      setFeedback(pt ? 'Política de Autopilot atualizada.' : 'Autopilot policy updated.');
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
    },
  });

  const adaptMutation = useMutation({
    mutationFn: ({ id, preset }: { id: number; preset: '1:1' | '4:5' | '9:16' | '1.91:1' }) =>
      apiClient.adaptImageAsset(id, preset),
    onSuccess: (_res, vars) => {
      setFeedback(pt ? `Versão ${vars.preset} gerada e guardada na biblioteca privada.` : `${vars.preset} version saved to private library.`);
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
    },
  });

  const assets = (assetsQuery.data?.data ?? []) as SmartMediaAsset[];
  const filteredAssets = assets.filter((a) => {
    const matchSearch =
      !search.trim() ||
      (a.original_filename || '').toLowerCase().includes(search.trim().toLowerCase()) ||
      (a.category || '').toLowerCase().includes(search.trim().toLowerCase());
    if (!matchSearch) return false;
    if (categoryFilter === 'all') return true;
    if (categoryFilter === 'favorites') return Boolean(a.is_favorite);
    if (categoryFilter === 'video') return a.asset_type === 'video';
    return a.category === categoryFilter;
  });

  const activeAsset =
    assets.find((a) => a.id === selectedAssetId) ??
    assets[0] ??
    null;

  const toggleCarouselAsset = (id: number) => {
    setCarouselAssetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const resolveThumb = (asset: SmartMediaAsset, idx: number) =>
    token && asset.id
      ? { uri: apiClient.getAssetFileUrl(asset.id), headers: { Authorization: `Bearer ${token}` } }
      : DEMO_THUMBS[idx % DEMO_THUMBS.length];

  return (
    <Screen>
      <PageHeader
        title={pt ? 'Biblioteca Inteligente' : 'Smart Media Library'}
        subtitle={
          pt
            ? `${assets.length} recursos privados · Organizados pela IA`
            : `${assets.length} private assets · AI-organized`
        }
        right={
          <Button
            label={pt ? 'Carregar' : 'Upload'}
            size="sm"
            variant="spark"
            icon={<Upload size={14} color="#FFFFFF" />}
            loading={uploadMutation.isPending}
            onPress={() => uploadMutation.mutate()}
          />
        }
      />

      {/* 4-Tab Hub Switcher */}
      <View style={[styles.segmentBar, { backgroundColor: colors.surfaceSubtle }]}>
        {(
          [
            ['media', pt ? 'Média' : 'Media'],
            ['analysis', pt ? 'Análise IA' : 'AI Info'],
            ['carousel', pt ? 'Carrossel' : 'Carousel'],
            ['contents', pt ? 'Posts' : 'Posts'],
          ] as Array<[LibraryTab, string]>
        ).map(([key, label]) => {
          const active = tab === key;
          return (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              style={[styles.segmentItem, active && { backgroundColor: isDark ? colors.surfaceElevated : colors.surface }]}
            >
              <Text
                style={[
                  typography.micro,
                  { color: active ? colors.textPrimary : colors.textSecondary, fontWeight: active ? '700' : '600' },
                ]}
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

      {/* TAB 1: SMART MEDIA LIBRARY GRID */}
      {tab === 'media' && (
        <View style={{ gap: 14, paddingBottom: 92 }}>
          <Input
            placeholder={pt ? 'Pesquisar ficheiros, tags ou categorias...' : 'Search files, tags, or categories...'}
            value={search}
            onChangeText={setSearch}
          />

          <View style={styles.chipWrap}>
            {(
              [
                ['all', pt ? 'Todos' : 'All'],
                ['product', pt ? 'Produtos' : 'Products'],
                ['promo', pt ? 'Promoções' : 'Promos'],
                ['video', pt ? 'Vídeos' : 'Videos'],
                ['favorites', pt ? 'Favoritos' : 'Favorites'],
              ] as Array<[string, string]>
            ).map(([k, lbl]) => (
              <Chip key={k} label={lbl} selected={categoryFilter === k} onPress={() => setCategoryFilter(k)} />
            ))}
          </View>

          {assetsQuery.isLoading ? (
            <StateView kind="loading" message={pt ? 'A carregar biblioteca...' : 'Loading library...'} />
          ) : (
            <View style={styles.mediaGrid}>
              {filteredAssets.map((asset, idx) => {
                const pol = POLICY_LABELS[asset.autopilot_policy ?? 'manual_approval'];
                return (
                  <Pressable
                    key={asset.id}
                    onPress={() => {
                      setSelectedAssetId(asset.id);
                      setTab('analysis');
                    }}
                    style={[styles.mediaTile, { backgroundColor: colors.surface }, !isDark && shadows.card]}
                  >
                    <View style={styles.tileThumbWrap}>
                      <Image source={resolveThumb(asset, idx)} style={styles.tileImg} resizeMode="cover" />
                      {asset.is_favorite ? (
                        <View style={styles.favBadge}>
                          <Star size={11} color="#FBBF24" fill="#FBBF24" />
                        </View>
                      ) : null}
                      <View style={styles.typePill}>
                        <Text style={styles.typePillText}>{asset.asset_type.toUpperCase()}</Text>
                      </View>
                    </View>
                    <View style={{ padding: 10, gap: 5 }}>
                      <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 13 }]} numberOfLines={1}>
                        {asset.original_filename || `Asset #${asset.id}`}
                      </Text>
                      <View style={styles.rowBetween}>
                        <StatusBadge label={pt ? pol.pt : pol.en} tone={pol.tone} />
                        <Text style={[typography.micro, { color: colors.textMuted }]}>
                          {asset.usage_count ?? 0}/{asset.max_reuse_limit ?? 3}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* TAB 2: AI ASSET ANALYSIS, AUTOPILOT POLICY & GD IMAGE ADAPTATION */}
      {tab === 'analysis' && activeAsset && (
        <View style={{ gap: 14, paddingBottom: 92 }}>
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <Image source={resolveThumb(activeAsset, 0)} style={styles.analysisHero} resizeMode="cover" />
            <View style={{ padding: 16, gap: 10 }}>
              <View style={styles.rowBetween}>
                <Text style={[typography.h2, { color: colors.textPrimary, flex: 1 }]} numberOfLines={1}>
                  {activeAsset.original_filename}
                </Text>
                <StatusBadge label="IA ANALISADO" tone="accent" />
              </View>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                {activeAsset.ai_analysis?.summary ||
                  (pt
                    ? 'Fotografia de estúdio de produto de alta qualidade, pronta para campanhas Instagram, Facebook e Google.'
                    : 'High-contrast studio product photography ready for Instagram, Facebook, and Google campaigns.')}
              </Text>

              {/* Dominant Colors */}
              <View style={styles.rowBetween}>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  {pt ? 'CORES DOMINANTES' : 'DOMINANT COLORS'}
                </Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(activeAsset.ai_analysis?.dominant_colors ?? ['#C8B6A6', '#3A2618', '#121216']).map((hex) => (
                    <View key={hex} style={[styles.colorDot, { backgroundColor: hex }]} />
                  ))}
                </View>
              </View>

              {/* Tags */}
              {Array.isArray(activeAsset.tags) && activeAsset.tags.length > 0 ? (
                <View style={styles.chipWrap}>
                  {activeAsset.tags.map((tg) => (
                    <StatusBadge key={tg} label={`#${tg}`} tone="neutral" />
                  ))}
                </View>
              ) : null}

              {/* Direct 1-Tap Workflow Initiation */}
              <Button
                label={
                  activeAsset.asset_type === 'video'
                    ? pt
                      ? 'Editar vídeo com IA'
                      : 'Edit video with AI'
                    : pt
                      ? 'Criar publicação com esta imagem'
                      : 'Create post with this image'
                }
                variant="spark"
                icon={<Wand2 size={15} color="#FFFFFF" />}
                onPress={() => {
                  if (activeAsset.asset_type === 'video') {
                    router.push('/video-studio');
                  } else {
                    router.push({
                      pathname: '/(tabs)/studio',
                      params: {
                        prompt: activeAsset.ai_analysis?.summary || `Criar publicação destacando ${activeAsset.original_filename || 'este produto'}`,
                      },
                    });
                  }
                }}
              />
            </View>
          </Card>

          {/* Autopilot Authorization Policy */}
          <Card style={{ gap: 10 }}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {pt ? 'Uso no Autopilot' : 'Autopilot Usage'}
            </Text>
            <View style={styles.chipWrap}>
              {(Object.keys(POLICY_LABELS) as AssetAutopilotPolicy[]).map((pol) => (
                <Chip
                  key={pol}
                  label={pt ? POLICY_LABELS[pol].pt : POLICY_LABELS[pol].en}
                  selected={(activeAsset.autopilot_policy ?? 'manual_approval') === pol}
                  onPress={() => policyMutation.mutate({ id: activeAsset.id, policy: pol })}
                />
              ))}
            </View>
          </Card>

          {/* Aspect Ratio Adaptation Presets */}
          <Card style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Crop size={16} color={colors.accent} />
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {pt ? 'Ajustar Formato para Redes' : 'Adapt Social Aspect Ratio'}
                </Text>
              </View>
              <StatusBadge label={pt ? 'AUTO' : 'AUTO'} tone="success" />
            </View>
            <View style={styles.chipWrap}>
              {(['1:1', '4:5', '9:16', '1.91:1'] as const).map((preset) => (
                <Chip
                  key={preset}
                  label={preset}
                  onPress={() => adaptMutation.mutate({ id: activeAsset.id, preset })}
                />
              ))}
            </View>
          </Card>
        </View>
      )}

      {/* TAB 3: MULTI-ASSET CAROUSEL BUILDER */}
      {tab === 'carousel' && (
        <View style={{ gap: 14, paddingBottom: 92 }}>
          <View style={[styles.darkBanner, { backgroundColor: colors.navy }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Layers size={14} color="#C4BAFF" />
              <Text style={styles.sparkLabel}>{pt ? 'CRIADOR DE CARROSSEL IA' : 'AI CAROUSEL BUILDER'}</Text>
            </View>
            <Text style={[typography.h2, { color: '#FAF9F6', marginTop: 8 }]}>
              {pt ? 'Combina vários recursos numa sequência' : 'Combine multiple assets into a sequence'}
            </Text>
            <Text style={[typography.caption, { color: '#B8B7C2', marginTop: 4 }]}>
              {pt
                ? `${carouselAssetIds.length} slides selecionados · Compatível com Instagram, Facebook e TikTok.`
                : `${carouselAssetIds.length} slides selected · Supported on Instagram, Facebook & TikTok.`}
            </Text>
          </View>

          <View style={styles.mediaGrid}>
            {assets.map((asset, idx) => {
              const order = carouselAssetIds.indexOf(asset.id);
              const selected = order !== -1;
              return (
                <Pressable
                  key={asset.id}
                  onPress={() => toggleCarouselAsset(asset.id)}
                  style={[
                    styles.mediaTile,
                    {
                      backgroundColor: colors.surface,
                      borderColor: selected ? colors.accent : 'transparent',
                      borderWidth: 2,
                    },
                  ]}
                >
                  <View style={styles.tileThumbWrap}>
                    <Image source={resolveThumb(asset, idx)} style={styles.tileImg} resizeMode="cover" />
                    <View
                      style={[
                        styles.slideOrderBadge,
                        { backgroundColor: selected ? colors.accent : 'rgba(18,18,22,0.55)' },
                      ]}
                    >
                      {selected ? (
                        <Text style={styles.slideOrderText}>{order + 1}</Text>
                      ) : (
                        <Plus size={12} color="#FFFFFF" />
                      )}
                    </View>
                  </View>
                  <View style={{ padding: 10 }}>
                    <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 12.5 }]} numberOfLines={1}>
                      {asset.original_filename}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Button
            label={pt ? `Criar Carrossel com ${carouselAssetIds.length} slides` : `Create ${carouselAssetIds.length}-Slide Carousel`}
            variant="spark"
            icon={<Wand2 size={16} color="#FFFFFF" />}
            disabled={carouselAssetIds.length < 2}
            onPress={() =>
              router.push({
                pathname: '/(tabs)/studio',
                params: { prompt: pt ? `Criar carrossel promocional de ${carouselAssetIds.length} slides com os recursos selecionados` : `Create a ${carouselAssetIds.length}-slide promotional carousel` },
              })
            }
          />
        </View>
      )}

      {/* TAB 4: SAVED CONTENT LIBRARY */}
      {tab === 'contents' && (
        <View style={{ gap: 12, paddingBottom: 92 }}>
          {(contentsQuery.data?.data ?? []).map((item, idx) => (
            <Pressable
              key={item.id}
              onPress={() => router.push({ pathname: '/editor', params: { id: String(item.id) } })}
              style={[styles.postCard, { backgroundColor: colors.surface }, !isDark && shadows.card]}
            >
              <Image source={DEMO_THUMBS[idx % DEMO_THUMBS.length]} style={styles.postThumb} resizeMode="cover" />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.rowBetween}>
                  <StatusBadge label={item.status} tone={item.status === 'published' ? 'success' : 'accent'} />
                  {item.ai_generated ? <Sparkles size={13} color={colors.accent} /> : null}
                </View>
                <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                  {item.body}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segmentBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.full,
    marginBottom: spacing.md,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.full,
    alignItems: 'center',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  mediaTile: {
    width: '48%',
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  tileThumbWrap: {
    width: '100%',
    height: 128,
    position: 'relative',
  },
  tileImg: {
    width: '100%',
    height: '100%',
  },
  favBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(18,18,22,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typePill: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(18,18,22,0.72)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  typePillText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '700',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  analysisHero: {
    width: '100%',
    height: 190,
  },
  colorDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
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
  slideOrderBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideOrderText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  postCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: radius.lg,
  },
  postThumb: {
    width: 82,
    height: 82,
    borderRadius: radius.md,
  },
});
