import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Crop,
  Film,
  Image as ImageIcon,
  Play,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react-native';
import type {
  AssetAutopilotPolicy,
  SmartMediaAsset,
} from '@zyvo/social-contracts';
import { ApiError } from '../../src/api/client';
import { Button, Card, Chip, ConfirmDeleteModal, Input, PageHeader, RefreshIconButton, Screen, StateView, StatusBadge } from '../../src/components/ui';
import { useSubscriptionGuard } from '../../src/hooks/useSubscriptionGuard';
import { apiClient, useAuthStore } from '../../src/store/authStore';
import { radius, shadows, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';
import { pickLang } from '../../src/utils/formatters';

type LibraryTab = 'media' | 'contents';

const POLICY_LABELS: Record<AssetAutopilotPolicy, { pt: string; en: string; tone: 'success' | 'info' | 'warning' | 'neutral' }> = {
  approved_auto: { pt: 'Auto IA', en: 'Auto AI', tone: 'success' },
  manual_approval: { pt: 'Manual', en: 'Manual', tone: 'info' },
  do_not_use: { pt: 'Não usar', en: 'Excluded', tone: 'warning' },
  archived: { pt: 'Arquivado', en: 'Archived', tone: 'neutral' },
};

export default function SmartMediaLibraryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; action?: string }>();
  const queryClient = useQueryClient();
  const { language, token } = useAuthStore();
  const { colors, isDark } = useTheme();
  const { ensureActiveSubscriptionForUpload } = useSubscriptionGuard();
  const pt = language === 'pt';

  const [tab, setTab] = useState<LibraryTab>(params.tab === 'contents' ? 'contents' : 'media');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video'>('all');
  const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);
  const [showAdvancedAsset, setShowAdvancedAsset] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'asset' | 'content'; id: number; name: string } | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<number, boolean>>({});
  const [feedback, setFeedback] = useState<string | null>(
    params.action === 'upload'
      ? pickLang(language, {
          pt: 'Carregue novas imagens ou vídeos abaixo para a IA continuar a publicar todos os dias.',
          en: 'Upload new photos or videos below so AI can keep publishing every day.',
          fr: 'Importez de nouvelles photos ou vidéos ci-dessous pour poursuivre vos publications IA.',
          es: 'Sube nuevas fotos o vídeos abajo para que la IA siga publicando cada día.',
        })
      : null
  );

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (params.tab === 'media' || params.tab === 'contents') {
      setTab(params.tab);
    }
  }, [params.tab]);

  const assetsQuery = useQuery({
    queryKey: ['social-assets'],
    queryFn: () => apiClient.listAssets(),
    enabled: tab === 'media',
  });

  const contentsQuery = useQuery({
    queryKey: ['social-contents', debouncedSearch],
    queryFn: () => apiClient.listContents({ search: debouncedSearch || undefined }),
    enabled: tab === 'contents',
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const allowed = await ensureActiveSubscriptionForUpload();
      if (!allowed) return null;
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
      setFeedback(
        pickLang(language, {
          pt: `${res.length} ficheiro(s) carregado(s) na biblioteca.`,
          en: `${res.length} file(s) uploaded to your library.`,
          fr: `${res.length} fichier(s) importé(s).`,
          es: `${res.length} archivo(s) subido(s).`,
        })
      );
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
    },
    onError: (err) => setFeedback((err as Error).message),
  });

  const deleteAssetMutation = useMutation({
    mutationFn: (id: number) => apiClient.deleteAsset(id),
    onSuccess: (_res, id) => {
      if (selectedAssetId === id) setSelectedAssetId(null);
      setConfirmDelete(null);
      setFeedback(
        pickLang(language, {
          pt: 'Média eliminada com sucesso.',
          en: 'Media deleted successfully.',
          fr: 'Média supprimé avec succès.',
          es: 'Archivo eliminado con éxito.',
        })
      );
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
    },
    onError: (err) => setFeedback((err as Error).message),
  });

  const deleteContentMutation = useMutation({
    mutationFn: (id: number) => apiClient.deleteContent(id),
    onSuccess: () => {
      setConfirmDelete(null);
      setFeedback(
        pickLang(language, {
          pt: 'Publicação eliminada com sucesso.',
          en: 'Post deleted successfully.',
          fr: 'Publication supprimée avec succès.',
          es: 'Publicación eliminada con éxito.',
        })
      );
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err) => setFeedback((err as Error).message),
  });

  const startPostFromAssetMutation = useMutation({
    mutationFn: async (asset: SmartMediaAsset) => {
      try {
        const res = await apiClient.generateContentFromAsset(asset.id, {
          language,
          idempotency_key: `asset-vision-${asset.id}-${Date.now()}`,
        });
        return res.data;
      } catch (err) {
        if (err instanceof ApiError && err.status === 402) {
          throw err;
        }
        // Safe fallback if AI provider is temporarily unavailable — NEVER use raw image filename as title
        const defaultTitle = pickLang(language, {
          pt: 'Nova publicação',
          en: 'New post',
          fr: 'Nouvelle publication',
          es: 'Nueva publicación',
        });
        const created = await apiClient.createContent({
          title: defaultTitle,
          body: asset.ai_analysis?.summary || '',
          platform: 'multi',
          content_format: asset.asset_type === 'video' ? 'reel' : 'post',
          language,
          status: 'draft',
          asset_ids: [asset.id],
        });
        return created.data;
      }
    },
    onSuccess: (content) => {
      setSelectedAssetId(null);
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
      router.push({ pathname: '/editor', params: { id: String(content.id) } });
    },
    onError: (err) => setFeedback((err as Error).message),
  });

  const policyMutation = useMutation({
    mutationFn: ({ id, policy }: { id: number; policy: AssetAutopilotPolicy }) =>
      apiClient.updateAssetMetadata(id, { autopilot_policy: policy }),
    onSuccess: () => {
      setFeedback(pt ? 'Preferência do Autopilot atualizada.' : 'Autopilot preference updated.');
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
    },
  });

  const adaptMutation = useMutation({
    mutationFn: ({ id, preset }: { id: number; preset: '1:1' | '4:5' | '9:16' | '1.91:1' }) =>
      apiClient.adaptImageAsset(id, preset),
    onSuccess: (_res, vars) => {
      setFeedback(pt ? `Versão ${vars.preset} guardada na biblioteca.` : `${vars.preset} version saved.`);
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
    if (typeFilter === 'image') return a.asset_type === 'image';
    if (typeFilter === 'video') return a.asset_type === 'video';
    return true;
  });

  const activeAsset = selectedAssetId ? assets.find((a) => a.id === selectedAssetId) ?? null : null;

  const thumbSource = (assetId: number) =>
    token
      ? { uri: apiClient.getAssetThumbUrl(assetId), headers: { Authorization: `Bearer ${token}` } }
      : undefined;

  // GUIDED ASSET DETAIL VIEW (when user taps a photo or video in Library)
  if (activeAsset) {
    const isVideo = activeAsset.asset_type === 'video';
    const thumbFailed = Boolean(failedThumbs[activeAsset.id]);

    return (
      <Screen>
        <View style={styles.detailHeader}>
          <Pressable
            onPress={() => {
              setSelectedAssetId(null);
              setShowAdvancedAsset(false);
              setConfirmDelete(null);
            }}
            style={[styles.backBtn, { backgroundColor: colors.surface }]}
          >
            <ArrowLeft size={18} color={colors.textPrimary} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
              {activeAsset.original_filename || `Média #${activeAsset.id}`}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {isVideo
                ? pickLang(language, { pt: 'Vídeo · Pronto para editar ou publicar', en: 'Video · Ready to edit or publish', fr: 'Vidéo · Prête à publier', es: 'Video · Listo para publicar' })
                : pickLang(language, { pt: 'Fotografia · Pronta para publicar', en: 'Photo · Ready to publish', fr: 'Photo · Prête à publier', es: 'Foto · Lista para publicar' })}
            </Text>
          </View>
          <StatusBadge label={isVideo ? 'VÍDEO' : 'FOTO'} tone="accent" />
        </View>

        <ConfirmDeleteModal
          visible={Boolean(confirmDelete && confirmDelete.kind === 'asset' && confirmDelete.id === activeAsset.id)}
          title={pickLang(language, {
            pt: 'Eliminar esta mídia?',
            en: 'Delete this media?',
            fr: 'Supprimer ce média ?',
            es: '¿Eliminar este archivo?',
          })}
          message={
            confirmDelete
              ? pickLang(language, {
                  pt: `Desejas eliminar "${confirmDelete.name}" permanentemente?`,
                  en: `Permanently delete "${confirmDelete.name}"?`,
                  fr: `Supprimer définitivement « ${confirmDelete.name} » ?`,
                  es: `¿Eliminar "${confirmDelete.name}" permanentemente?`,
                })
              : undefined
          }
          confirmLabel={pickLang(language, { pt: 'Sim, eliminar', en: 'Yes, delete', fr: 'Supprimer', es: 'Sí, eliminar' })}
          cancelLabel={pickLang(language, { pt: 'Cancelar', en: 'Cancel', fr: 'Annuler', es: 'Cancelar' })}
          loading={deleteAssetMutation.isPending}
          onConfirm={() => deleteAssetMutation.mutate(activeAsset.id)}
          onCancel={() => setConfirmDelete(null)}
        />

        {/* Fast Preview / Video Player */}
        <View style={[styles.detailMediaBox, { backgroundColor: colors.navy }]}>
          {isVideo && Platform.OS === 'web' && activeAsset.signed_url ? (
            React.createElement('video', {
              src: activeAsset.signed_url,
              controls: true,
              playsInline: true,
              style: { width: '100%', height: '100%', objectFit: 'cover', backgroundColor: '#000' },
            })
          ) : !thumbFailed && thumbSource(activeAsset.id) ? (
            <Image
              source={thumbSource(activeAsset.id)}
              style={styles.detailHeroImg}
              resizeMode="cover"
              onError={() => setFailedThumbs((prev) => ({ ...prev, [activeAsset.id]: true }))}
            />
          ) : (
            <View style={styles.placeholderBox}>
              {isVideo ? <Film size={36} color="#FFFFFF" /> : <ImageIcon size={36} color="#FFFFFF" />}
              <Text style={[typography.caption, { color: 'rgba(255,255,255,0.8)', marginTop: 8 }]}>
                {isVideo ? 'Vídeo MP4 / MOV' : 'Imagem'}
              </Text>
            </View>
          )}
          {isVideo && !(Platform.OS === 'web' && activeAsset.signed_url) ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={pickLang(language, { pt: 'Reproduzir vídeo', en: 'Play video', fr: 'Lire la vidéo', es: 'Reproducir vídeo' })}
              onPress={() => {
                const url = activeAsset.signed_player_url || activeAsset.signed_url;
                if (url) {
                  void WebBrowser.openBrowserAsync(url);
                }
              }}
              style={styles.videoPlayOverlay}
            >
              <Play size={22} color="#FFFFFF" fill="#FFFFFF" />
            </Pressable>
          ) : null}
        </View>

        {/* Clear Step-by-Step Action Card */}
        <Card style={{ gap: 12 }}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>
            {pickLang(language, {
              pt: 'O que pretende fazer com este ficheiro?',
              en: 'What would you like to do with this file?',
              fr: 'Que souhaitez-vous faire avec ce fichier ?',
              es: '¿Qué quieres hacer con este archivo?',
            })}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {pickLang(language, {
              pt: 'Passo 1: Este ficheiro fica logo anexado. Passo 2: A IA escreve o texto. Passo 3: Escolhe as redes e publica.',
              en: 'Step 1: This file is attached automatically. Step 2: AI writes the caption. Step 3: Pick networks and publish.',
              fr: "Étape 1 : Fichier attaché. Étape 2 : L'IA rédige le texte. Étape 3 : Choisissez vos réseaux et publiez.",
              es: 'Paso 1: Archivo adjunto. Paso 2: La IA escribe el texto. Paso 3: Elige redes y publica.',
            })}
          </Text>

          <Button
            label={
              startPostFromAssetMutation.isPending
                ? pickLang(language, { pt: 'A preparar publicação...', en: 'Preparing post...', fr: 'Préparation...', es: 'Preparando...' })
                : pickLang(language, {
                    pt: isVideo ? 'Publicar este vídeo (3 passos)' : 'Publicar esta foto (3 passos)',
                    en: isVideo ? 'Publish this video (3 steps)' : 'Publish this photo (3 steps)',
                    fr: isVideo ? 'Publier cette vidéo (3 étapes)' : 'Publier cette photo (3 étapes)',
                    es: isVideo ? 'Publicar este video (3 pasos)' : 'Publicar esta foto (3 pasos)',
                  })
            }
            variant="spark"
            icon={<Wand2 size={16} color="#FFFFFF" />}
            loading={startPostFromAssetMutation.isPending}
            onPress={() => startPostFromAssetMutation.mutate(activeAsset)}
          />

          {isVideo ? (
            <Button
              variant="secondary"
              label={pickLang(language, { pt: 'Editar vídeo com IA (cortes e legendas)', en: 'Edit video with AI (cuts & subtitles)', fr: "Monter la vidéo avec l'IA", es: 'Editar video con IA' })}
              icon={<Sparkles size={15} color={colors.accent} />}
              onPress={() => router.push('/video-studio')}
            />
          ) : null}

          <Button
            variant="secondary"
            label={pickLang(language, { pt: 'Eliminar da biblioteca', en: 'Delete from library', fr: 'Supprimer', es: 'Eliminar de la biblioteca' })}
            icon={<Trash2 size={15} color={colors.danger} />}
            onPress={() =>
              setConfirmDelete({
                kind: 'asset',
                id: activeAsset.id,
                name: activeAsset.original_filename || `Média #${activeAsset.id}`,
              })
            }
          />
        </Card>

        {/* Collapsible Advanced Options (Hidden by default to keep it simple) */}
        <Pressable
          onPress={() => setShowAdvancedAsset((v) => !v)}
          style={[styles.advancedToggle, { backgroundColor: colors.surfaceSubtle }]}
        >
          <Text style={[typography.caption, { color: colors.textSecondary, fontWeight: '600' }]}>
            {pickLang(language, {
              pt: 'Opções avançadas (Autopilot e recorte)',
              en: 'Advanced options (Autopilot & crop)',
              fr: 'Options avancées',
              es: 'Opciones avanzadas',
            })}
          </Text>
          {showAdvancedAsset ? (
            <ChevronUp size={16} color={colors.textMuted} />
          ) : (
            <ChevronDown size={16} color={colors.textMuted} />
          )}
        </Pressable>

        {showAdvancedAsset ? (
          <Card style={{ gap: 12 }}>
            <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>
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

            {!isVideo ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <Crop size={14} color={colors.accent} />
                  <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>
                    {pt ? 'Criar versão recortada' : 'Create cropped version'}
                  </Text>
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
              </>
            ) : null}
          </Card>
        ) : null}
      </Screen>
    );
  }

  const isRefreshing = tab === 'media' ? assetsQuery.isRefetching : contentsQuery.isRefetching;
  const handleRefresh = () => {
    if (tab === 'media') void assetsQuery.refetch();
    else void contentsQuery.refetch();
  };

  return (
    <Screen refreshing={isRefreshing} onRefresh={handleRefresh}>
      <PageHeader
        title={pickLang(language, { pt: 'Biblioteca', en: 'Library', fr: 'Bibliothèque', es: 'Biblioteca' })}
        subtitle={pickLang(language, {
          pt: 'Toca numa foto ou vídeo para publicar em 3 passos',
          en: 'Tap any photo or video to publish in 3 steps',
          fr: 'Touchez une photo ou vidéo pour publier en 3 étapes',
          es: 'Toca una foto o video para publicar en 3 pasos',
        })}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <RefreshIconButton refreshing={isRefreshing} onPress={handleRefresh} />
            <Button
              label={pickLang(language, { pt: 'Carregar', en: 'Upload', fr: 'Importer', es: 'Subir' })}
              size="sm"
              variant="spark"
              icon={<Upload size={14} color="#FFFFFF" />}
              loading={uploadMutation.isPending}
              onPress={() => uploadMutation.mutate()}
            />
          </View>
        }
      />

      {/* Clean 2-Tab Switcher: Media vs Posts */}
      <View style={[styles.segmentBar, { backgroundColor: colors.surfaceSubtle }]}>
        {(
          [
            ['media', pickLang(language, { pt: `Fotos e Vídeos (${assets.length})`, en: `Photos & Videos (${assets.length})`, fr: `Médias (${assets.length})`, es: `Fotos y Videos (${assets.length})` })],
            ['contents', pickLang(language, { pt: 'Publicações', en: 'Posts', fr: 'Publications', es: 'Publicaciones' })],
          ] as Array<[LibraryTab, string]>
        ).map(([key, label]) => {
          const active = tab === key;
          return (
            <Pressable
              key={key}
              onPress={() => {
                setConfirmDelete(null);
                setTab(key);
              }}
              style={[styles.segmentItem, active && { backgroundColor: isDark ? colors.surfaceElevated : colors.surface }]}
            >
              <Text
                style={[
                  typography.caption,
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

      <ConfirmDeleteModal
        visible={Boolean(confirmDelete)}
        title={pickLang(language, {
          pt: confirmDelete?.kind === 'asset' ? 'Eliminar esta mídia?' : 'Eliminar esta publicação?',
          en: confirmDelete?.kind === 'asset' ? 'Delete this media?' : 'Delete this post?',
          fr: confirmDelete?.kind === 'asset' ? 'Supprimer ce média ?' : 'Supprimer cette publication ?',
          es: confirmDelete?.kind === 'asset' ? '¿Eliminar este archivo?' : '¿Eliminar esta publicación?',
        })}
        message={
          confirmDelete
            ? pickLang(language, {
                pt: `Desejas eliminar "${confirmDelete.name}" permanentemente?`,
                en: `Permanently delete "${confirmDelete.name}"?`,
                fr: `Supprimer définitivement « ${confirmDelete.name} » ?`,
                es: `¿Eliminar "${confirmDelete.name}" permanentemente?`,
              })
            : undefined
        }
        confirmLabel={pickLang(language, { pt: 'Sim, eliminar', en: 'Yes, delete', fr: 'Supprimer', es: 'Sí, eliminar' })}
        cancelLabel={pickLang(language, { pt: 'Cancelar', en: 'Cancel', fr: 'Annuler', es: 'Cancelar' })}
        loading={deleteAssetMutation.isPending || deleteContentMutation.isPending}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.kind === 'asset') deleteAssetMutation.mutate(confirmDelete.id);
          else deleteContentMutation.mutate(confirmDelete.id);
        }}
        onCancel={() => setConfirmDelete(null)}
      />

      {/* TAB 1: FAST MEDIA GRID (Cached ~20KB Thumbnails + Direct Delete) */}
      {tab === 'media' && (
        <View style={{ gap: 14, paddingBottom: 92 }}>
          <Input
            placeholder={pickLang(language, { pt: 'Pesquisar ficheiros...', en: 'Search files...', fr: 'Rechercher...', es: 'Buscar archivos...' })}
            value={search}
            onChangeText={setSearch}
          />

          <View style={styles.chipWrap}>
            {(
              [
                ['all', pickLang(language, { pt: 'Todos', en: 'All', fr: 'Tous', es: 'Todos' })],
                ['image', pickLang(language, { pt: 'Fotos', en: 'Photos', fr: 'Photos', es: 'Fotos' })],
                ['video', pickLang(language, { pt: 'Vídeos', en: 'Videos', fr: 'Vidéos', es: 'Videos' })],
              ] as Array<['all' | 'image' | 'video', string]>
            ).map(([k, lbl]) => (
              <Chip key={k} label={lbl} selected={typeFilter === k} onPress={() => setTypeFilter(k)} />
            ))}
          </View>

          {assetsQuery.isLoading ? (
            <StateView kind="loading" message={pt ? 'A carregar biblioteca...' : 'Loading library...'} />
          ) : filteredAssets.length === 0 ? (
            <StateView
              kind="empty"
              title={pickLang(language, { pt: 'Biblioteca vazia', en: 'Library is empty', fr: 'Bibliothèque vide', es: 'Biblioteca vacía' })}
              message={pickLang(language, {
                pt: 'Carregue fotos ou vídeos do seu negócio, ou use a IA para criar conteúdos sem fotos.',
                en: 'Upload photos or videos of your business, or let AI create content without photos.',
                fr: "Importez vos photos ou vidéos, ou laissez l'IA créer vos contenus.",
                es: 'Sube fotos o videos de tu negocio, o deja que la IA cree contenido sin fotos.',
              })}
              actionLabel={pickLang(language, { pt: 'Carregar foto ou vídeo', en: 'Upload photo or video', fr: 'Importer média', es: 'Subir foto o video' })}
              onAction={() => uploadMutation.mutate()}
            />
          ) : (
            <View style={styles.mediaGrid}>
              {filteredAssets.map((asset) => {
                const isVideo = asset.asset_type === 'video';
                const thumbFailed = Boolean(failedThumbs[asset.id]);

                return (
                  <Pressable
                    key={asset.id}
                    onPress={() => {
                      setConfirmDelete(null);
                      setSelectedAssetId(asset.id);
                    }}
                    style={[styles.mediaTile, { backgroundColor: colors.surface }, !isDark && shadows.card]}
                  >
                    <View style={[styles.tileThumbWrap, { backgroundColor: colors.navy }]}>
                      {!thumbFailed && thumbSource(asset.id) ? (
                        <Image
                          source={thumbSource(asset.id)}
                          style={styles.tileImg}
                          resizeMode="cover"
                          onError={() => setFailedThumbs((prev) => ({ ...prev, [asset.id]: true }))}
                        />
                      ) : (
                        <View style={styles.placeholderBox}>
                          {isVideo ? <Film size={24} color="#FFFFFF" /> : <ImageIcon size={24} color="#FFFFFF" />}
                        </View>
                      )}

                      {isVideo ? (
                        <View style={styles.miniPlayBadge}>
                          <Play size={11} color="#FFFFFF" fill="#FFFFFF" />
                        </View>
                      ) : null}

                      <View style={styles.typePill}>
                        <Text style={styles.typePillText}>{isVideo ? 'VÍDEO' : 'FOTO'}</Text>
                      </View>

                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation?.();
                          setConfirmDelete({
                            kind: 'asset',
                            id: asset.id,
                            name: asset.original_filename || `Média #${asset.id}`,
                          });
                        }}
                        hitSlop={8}
                        style={styles.deleteCornerBtn}
                        accessibilityLabel="Delete media"
                      >
                        <Trash2 size={13} color="#FFFFFF" />
                      </Pressable>
                    </View>
                    <View style={{ padding: 10 }}>
                      <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]} numberOfLines={1}>
                        {asset.original_filename || `Ficheiro #${asset.id}`}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* TAB 2: SAVED POSTS / CONTENTS (With Real Thumbnails + Direct Delete) */}
      {tab === 'contents' && (
        <View style={{ gap: 12, paddingBottom: 92 }}>
          <Input
            placeholder={pickLang(language, { pt: 'Pesquisar publicações...', en: 'Search posts...', fr: 'Rechercher...', es: 'Buscar publicaciones...' })}
            value={search}
            onChangeText={setSearch}
          />

          {contentsQuery.isLoading ? (
            <StateView kind="loading" />
          ) : (contentsQuery.data?.data ?? []).length === 0 ? (
            <StateView
              kind="empty"
              title={pickLang(language, { pt: 'Sem publicações guardadas', en: 'No saved posts yet', fr: 'Aucune publication', es: 'Sin publicaciones' })}
              message={pickLang(language, {
                pt: 'Crie uma publicação com IA ou escolha uma foto na aba Fotos e Vídeos.',
                en: 'Create a post with AI or pick a photo in the Photos & Videos tab.',
                fr: "Créez un post avec l'IA ou choisissez une photo.",
                es: 'Crea una publicación con IA o elige una foto.',
              })}
              actionLabel={pickLang(language, { pt: 'Criar publicação', en: 'Create post', fr: 'Créer un post', es: 'Crear publicación' })}
              onAction={() => router.push('/(tabs)/studio')}
            />
          ) : (
            (contentsQuery.data?.data ?? []).map((item) => {
              const firstAsset = item.assets?.[0];
              const thumbFailed = firstAsset ? Boolean(failedThumbs[firstAsset.id]) : true;

              const isPublished =
                item.status === 'published' ||
                (item.publications ?? []).some((p) => p.status === 'published');

              return (
                <Pressable
                  key={item.id}
                  onPress={() =>
                    router.push({
                      pathname: isPublished ? '/published-post' : '/editor',
                      params: { id: String(item.id) },
                    })
                  }
                  style={[styles.postCard, { backgroundColor: colors.surface }, !isDark && shadows.card]}
                >
                  <View style={[styles.postThumb, { backgroundColor: colors.surfaceSubtle }]}>
                    {firstAsset && !thumbFailed && thumbSource(firstAsset.id) ? (
                      <Image
                        source={thumbSource(firstAsset.id)}
                        style={styles.postThumbImg}
                        resizeMode="cover"
                        onError={() => setFailedThumbs((prev) => ({ ...prev, [firstAsset.id]: true }))}
                      />
                    ) : (
                      <Sparkles size={20} color={colors.accent} />
                    )}
                  </View>

                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.rowBetween}>
                      <StatusBadge
                        label={item.status}
                        tone={item.status === 'published' ? 'success' : 'accent'}
                      />
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation?.();
                          setConfirmDelete({
                            kind: 'content',
                            id: item.id,
                            name: item.title || `Post #${item.id}`,
                          });
                        }}
                        hitSlop={8}
                        style={[styles.deletePostBtn, { backgroundColor: colors.dangerBg }]}
                        accessibilityLabel="Delete post"
                      >
                        <Trash2 size={14} color={colors.danger} />
                      </Pressable>
                    </View>
                    <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                      {item.body}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segmentBar: { flexDirection: 'row', borderRadius: radius.md, padding: 4, gap: 4 },
  segmentItem: { flex: 1, paddingVertical: 9, borderRadius: radius.sm, alignItems: 'center' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  mediaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  mediaTile: { width: '48%', borderRadius: radius.lg, overflow: 'hidden' },
  tileThumbWrap: { height: 132, width: '100%', position: 'relative' },
  tileImg: { width: '100%', height: '100%' },
  placeholderBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  miniPlayBadge: {
    position: 'absolute',
    left: 8,
    top: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(18,18,22,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typePill: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    backgroundColor: 'rgba(18,18,22,0.72)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  typePillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  deleteCornerBtn: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(220,38,38,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  detailMediaBox: {
    height: 230,
    borderRadius: radius.xl,
    overflow: 'hidden',
    position: 'relative',
  },
  detailHeroImg: { width: '100%', height: '100%' },
  videoPlayOverlay: {
    position: 'absolute',
    alignSelf: 'center',
    top: '42%',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(18,18,22,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  advancedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  postCard: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: radius.lg, alignItems: 'center' },
  postThumb: {
    width: 68,
    height: 68,
    borderRadius: radius.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  postThumbImg: { width: '100%', height: '100%' },
  deletePostBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
