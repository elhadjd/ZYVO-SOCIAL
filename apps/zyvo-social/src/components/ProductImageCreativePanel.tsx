import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Film, Images, Music, Palette, Plus, Sparkles } from 'lucide-react-native';
import type {
  ProductCreativeType,
  ProductImageItem,
  ProductOption,
  SocialPlatform,
  SupportedLanguage,
} from '@zyvo/social-contracts';
import { ApiError } from '../api/client';
import { useSubscriptionGuard } from '../hooks/useSubscriptionGuard';
import { apiClient, useAuthStore } from '../store/authStore';
import { radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Button, Card, Chip, StatusBadge } from './ui';

interface ProductImageCreativePanelProps {
  product: ProductOption;
  instruction: string;
  targetPlatforms: SocialPlatform[];
  language: SupportedLanguage;
  onCreated: (contentId: number) => void;
  onError: (message: string, topupUrl?: string) => void;
}

const COPY: Record<
  SupportedLanguage,
  {
    title: string;
    subtitle: string;
    addPhoto: string;
    noImages: string;
    chooseFormat: string;
    carousel: string;
    design: string;
    shortVideo: string;
    musicTitle: string;
    ratioTitle: string;
    selectedCount: (n: number) => string;
    ctaCarousel: string;
    ctaDesign: string;
    ctaVideo: string;
    creating: string;
    moods: Record<string, string>;
  }
> = {
  pt: {
    title: 'Imagens do Produto',
    subtitle: 'Escolhe 1 ou mais imagens deste produto para criar carrosséis, designs ou vídeos curtos com música.',
    addPhoto: 'Carregar foto',
    noImages: 'Este produto ainda não tem imagens. Carrega uma foto acima para criar designs, carrosséis ou vídeos.',
    chooseFormat: 'O que queres criar com estas imagens?',
    carousel: 'Carrossel',
    design: 'Design IA',
    shortVideo: 'Vídeo Curto',
    musicTitle: 'Música de fundo (vídeo curto)',
    ratioTitle: 'Formato',
    selectedCount: (n) => `${n} selecionada(s)`,
    ctaCarousel: 'Criar Carrossel do Produto',
    ctaDesign: 'Criar Design do Produto',
    ctaVideo: 'Criar Vídeo Curto com Música',
    creating: 'A criar...',
    moods: {
      energetic: 'Energética',
      promotional: 'Promocional',
      calm: 'Calma',
      corporate: 'Corporativa',
      instrumental: 'Instrumental',
      none: 'Sem música',
    },
  },
  en: {
    title: 'Product Images',
    subtitle: 'Pick 1 or more images of this product to create carousels, designs, or short videos with music.',
    addPhoto: 'Upload photo',
    noImages: 'This product has no images yet. Upload a photo above to build designs, carousels, or videos.',
    chooseFormat: 'What do you want to create?',
    carousel: 'Carousel',
    design: 'AI Design',
    shortVideo: 'Short Video',
    musicTitle: 'Background music (short video)',
    ratioTitle: 'Aspect ratio',
    selectedCount: (n) => `${n} selected`,
    ctaCarousel: 'Create Product Carousel',
    ctaDesign: 'Create Product Design',
    ctaVideo: 'Create Short Video with Music',
    creating: 'Creating...',
    moods: {
      energetic: 'Energetic',
      promotional: 'Promotional',
      calm: 'Calm',
      corporate: 'Corporate',
      instrumental: 'Instrumental',
      none: 'No music',
    },
  },
  fr: {
    title: 'Images du Produit',
    subtitle: 'Choisissez 1 ou plusieurs images de ce produit pour créer des carrousels, designs ou vidéos courtes avec musique.',
    addPhoto: 'Importer photo',
    noImages: 'Ce produit n’a pas encore d’images. Importez une photo ci-dessus pour créer vos visuels.',
    chooseFormat: 'Que souhaitez-vous créer ?',
    carousel: 'Carrousel',
    design: 'Design IA',
    shortVideo: 'Vidéo Courte',
    musicTitle: 'Musique de fond (vidéo courte)',
    ratioTitle: 'Format',
    selectedCount: (n) => `${n} sélectionnée(s)`,
    ctaCarousel: 'Créer un Carrousel Produit',
    ctaDesign: 'Créer un Design Produit',
    ctaVideo: 'Créer une Vidéo avec Musique',
    creating: 'Création...',
    moods: {
      energetic: 'Énergique',
      promotional: 'Promotionnelle',
      calm: 'Calme',
      corporate: 'Corporate',
      instrumental: 'Instrumentale',
      none: 'Sans musique',
    },
  },
  es: {
    title: 'Imágenes del Producto',
    subtitle: 'Elige 1 o más imágenes de este producto para crear carruseles, diseños o videos cortos con música.',
    addPhoto: 'Subir foto',
    noImages: 'Este producto aún no tiene imágenes. Sube una foto arriba para crear diseños, carruseles o videos.',
    chooseFormat: '¿Qué quieres crear con estas imágenes?',
    carousel: 'Carrusel',
    design: 'Diseño IA',
    shortVideo: 'Video Corto',
    musicTitle: 'Música de fondo (video corto)',
    ratioTitle: 'Formato',
    selectedCount: (n) => `${n} seleccionada(s)`,
    ctaCarousel: 'Crear Carrusel del Producto',
    ctaDesign: 'Crear Diseño del Producto',
    ctaVideo: 'Crear Video Corto con Música',
    creating: 'Creando...',
    moods: {
      energetic: 'Energética',
      promotional: 'Promocional',
      calm: 'Calma',
      corporate: 'Corporativa',
      instrumental: 'Instrumental',
      none: 'Sin música',
    },
  },
};

export function ProductImageCreativePanel({
  product,
  instruction,
  targetPlatforms,
  language,
  onCreated,
  onError,
}: ProductImageCreativePanelProps) {
  const { colors } = useTheme();
  const { ensureActiveSubscriptionForUpload } = useSubscriptionGuard();
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const copy = COPY[language] ?? COPY.pt;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [extraImages, setExtraImages] = useState<ProductImageItem[]>([]);
  const [creativeType, setCreativeType] = useState<ProductCreativeType>('carousel');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '4:5' | '9:16' | '16:9'>('1:1');
  const [musicMood, setMusicMood] = useState<'none' | 'energetic' | 'calm' | 'corporate' | 'promotional' | 'instrumental'>('promotional');
  const [selectedTrackId, setSelectedTrackId] = useState<number | null>(null);

  const mediaQuery = useQuery({
    queryKey: ['product-media', product.id],
    queryFn: () => apiClient.getProductMedia(product.id),
  });

  const serverImages: ProductImageItem[] =
    mediaQuery.data?.images ??
    product.images ??
    (product.image
      ? [{ id: `product_${product.id}_primary`, asset_id: null, url: product.image, label: product.name, source: 'product_primary' }]
      : []);

  const allImages: ProductImageItem[] = [
    ...serverImages,
    ...extraImages.filter((e) => !serverImages.some((s) => s.id === e.id || s.url === e.url)),
  ];

  // Auto-select the product's primary image as soon as product changes or media loads
  useEffect(() => {
    setExtraImages([]);
    if (serverImages.length > 0) {
      setSelectedIds([serverImages[0].id]);
    } else {
      setSelectedIds([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id, mediaQuery.data?.images?.length]);

  // Adjust recommended aspect ratio when switching to short_video
  useEffect(() => {
    if (creativeType === 'short_video') {
      setAspectRatio('9:16');
    } else if (aspectRatio === '9:16') {
      setAspectRatio('1:1');
    }
  }, [creativeType]);

  const toggleImage = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const uploadPhotoMutation = useMutation({
    mutationFn: async () => {
      const allowed = await ensureActiveSubscriptionForUpload();
      if (!allowed) return null;
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.75,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      });
      if (picked.canceled || !picked.assets?.[0]) return null;
      const asset = picked.assets[0];
      const res = await apiClient.uploadAsset({
        uri: asset.uri,
        name: asset.fileName || `product_${product.id}_${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      return res.data;
    },
    onSuccess: (uploaded) => {
      if (!uploaded) return;
      const newItem: ProductImageItem = {
        id: `asset_${uploaded.id}`,
        asset_id: uploaded.id,
        url: apiClient.getAssetFileUrl(uploaded.id),
        label: uploaded.original_filename || product.name,
        source: 'library',
      };
      setExtraImages((prev) => [newItem, ...prev]);
      setSelectedIds((prev) => [...prev, newItem.id]);
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
    },
    onError: (err) => {
      onError(err instanceof ApiError ? err.message : (err as Error).message);
    },
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const chosen = selectedIds
        .map((id) => allImages.find((img) => img.id === id))
        .filter((img): img is ProductImageItem => Boolean(img));

      return apiClient.createProductCreative({
        product_id: product.id,
        creative_type: creativeType,
        selected_images: chosen.map((c) => ({
          url: c.url,
          asset_id: c.asset_id,
          label: c.label,
        })),
        instruction: instruction.trim() || undefined,
        target_platforms: targetPlatforms,
        aspect_ratio: aspectRatio,
        music_mood: creativeType === 'short_video' ? musicMood : 'none',
        music_track_id: creativeType === 'short_video' ? selectedTrackId : null,
        language,
        idempotency_key: `prod_creative_${product.id}_${creativeType}_${Date.now()}`,
      });
    },
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
      void queryClient.invalidateQueries({ queryKey: ['social-wallet'] });
      onCreated(res.data.content.id);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        onError(err.message, err.topupUrl);
      } else {
        onError((err as Error).message);
      }
    },
  });

  const musicTracks = mediaQuery.data?.music_tracks ?? [];
  const ctaLabel = createMutation.isPending
    ? copy.creating
    : creativeType === 'carousel'
      ? copy.ctaCarousel
      : creativeType === 'design'
        ? copy.ctaDesign
        : copy.ctaVideo;

  return (
    <Card style={{ gap: spacing.md, borderWidth: 1, borderColor: colors.accent }}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
            {copy.title} · {product.name}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
            {copy.subtitle}
          </Text>
        </View>
        {selectedIds.length > 0 ? (
          <StatusBadge label={copy.selectedCount(selectedIds.length)} tone="accent" />
        ) : null}
      </View>

      {mediaQuery.isLoading ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imgStrip}>
          {allImages.map((img) => {
            const idx = selectedIds.indexOf(img.id);
            const isSelected = idx !== -1;
            const imageSource =
              img.asset_id && token
                ? { uri: img.url, headers: { Authorization: `Bearer ${token}` } }
                : { uri: img.url };

            return (
              <Pressable
                key={img.id}
                onPress={() => toggleImage(img.id)}
                style={[
                  styles.imgTile,
                  {
                    borderColor: isSelected ? colors.accent : colors.border,
                    borderWidth: isSelected ? 2.5 : 1,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <Image source={imageSource} style={styles.imgThumb} resizeMode="cover" />
                <View
                  style={[
                    styles.checkBadge,
                    { backgroundColor: isSelected ? colors.accent : 'rgba(14,13,18,0.55)' },
                  ]}
                >
                  {isSelected ? (
                    <Text style={styles.checkNum}>{idx + 1}</Text>
                  ) : (
                    <Check size={12} color="#FFFFFF" />
                  )}
                </View>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => uploadPhotoMutation.mutate()}
            disabled={uploadPhotoMutation.isPending}
            style={[styles.addTile, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
          >
            {uploadPhotoMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <>
                <Plus size={20} color={colors.accent} />
                <Text style={[typography.metadata, { color: colors.accent, textAlign: 'center', marginTop: 4 }]}>
                  {copy.addPhoto}
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      )}

      {!mediaQuery.isLoading && allImages.length === 0 ? (
        <Text style={[typography.caption, { color: colors.textMuted }]}>{copy.noImages}</Text>
      ) : null}

      <View style={{ gap: 8 }}>
        <Text style={[typography.label, { color: colors.textSecondary }]}>{copy.chooseFormat}</Text>
        <View style={styles.modeRow}>
          <Pressable
            onPress={() => setCreativeType('carousel')}
            style={[
              styles.modePill,
              {
                backgroundColor: creativeType === 'carousel' ? colors.accent : colors.surfaceSubtle,
                borderColor: creativeType === 'carousel' ? colors.accent : colors.border,
              },
            ]}
          >
            <Images size={15} color={creativeType === 'carousel' ? '#FFFFFF' : colors.textPrimary} />
            <Text style={[typography.buttonSm, { color: creativeType === 'carousel' ? '#FFFFFF' : colors.textPrimary }]}>
              {copy.carousel}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setCreativeType('design')}
            style={[
              styles.modePill,
              {
                backgroundColor: creativeType === 'design' ? colors.accent : colors.surfaceSubtle,
                borderColor: creativeType === 'design' ? colors.accent : colors.border,
              },
            ]}
          >
            <Palette size={15} color={creativeType === 'design' ? '#FFFFFF' : colors.textPrimary} />
            <Text style={[typography.buttonSm, { color: creativeType === 'design' ? '#FFFFFF' : colors.textPrimary }]}>
              {copy.design}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setCreativeType('short_video')}
            style={[
              styles.modePill,
              {
                backgroundColor: creativeType === 'short_video' ? colors.accent : colors.surfaceSubtle,
                borderColor: creativeType === 'short_video' ? colors.accent : colors.border,
              },
            ]}
          >
            <Film size={15} color={creativeType === 'short_video' ? '#FFFFFF' : colors.textPrimary} />
            <Text style={[typography.buttonSm, { color: creativeType === 'short_video' ? '#FFFFFF' : colors.textPrimary }]}>
              {copy.shortVideo}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={{ gap: 6 }}>
        <Text style={[typography.label, { color: colors.textSecondary }]}>{copy.ratioTitle}</Text>
        <View style={styles.chipWrap}>
          {(['1:1', '4:5', '9:16', '16:9'] as const).map((r) => (
            <Chip key={r} label={r} selected={aspectRatio === r} onPress={() => setAspectRatio(r)} />
          ))}
        </View>
      </View>

      {creativeType === 'short_video' ? (
        <View style={{ gap: 8 }}>
          <View style={styles.musicHeader}>
            <Music size={15} color={colors.accent} />
            <Text style={[typography.label, { color: colors.textSecondary }]}>{copy.musicTitle}</Text>
          </View>
          <View style={styles.chipWrap}>
            {(['promotional', 'energetic', 'calm', 'corporate', 'instrumental', 'none'] as const).map((m) => (
              <Chip
                key={m}
                label={copy.moods[m]}
                selected={musicMood === m && selectedTrackId === null}
                onPress={() => {
                  setMusicMood(m);
                  setSelectedTrackId(null);
                }}
              />
            ))}
          </View>
          {musicTracks.length > 0 ? (
            <View style={styles.chipWrap}>
              {musicTracks.slice(0, 6).map((tr) => (
                <Chip
                  key={tr.id}
                  label={`♪ ${tr.title}`}
                  selected={selectedTrackId === tr.id}
                  onPress={() => {
                    setSelectedTrackId(selectedTrackId === tr.id ? null : tr.id);
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      <Button
        label={ctaLabel}
        variant="primary"
        loading={createMutation.isPending}
        disabled={selectedIds.length === 0 || createMutation.isPending}
        icon={<Sparkles size={16} color="#FFFFFF" />}
        onPress={() => createMutation.mutate()}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  imgStrip: {
    gap: 10,
    paddingVertical: 4,
  },
  imgTile: {
    width: 96,
    height: 96,
    borderRadius: radius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  imgThumb: {
    width: '100%',
    height: '100%',
  },
  checkBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkNum: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  addTile: {
    width: 96,
    height: 96,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  musicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
