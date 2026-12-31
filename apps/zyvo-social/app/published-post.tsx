import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Film,
  Globe,
  Info,
  Play,
  RefreshCw,
  Sparkles,
} from 'lucide-react-native';
import { PLATFORM_META, type SocialPlatform } from '@zyvo/social-contracts';
import { ApiError } from '../src/api/client';
import { AiFillButton } from '../src/components/AiFillButton';
import { formatFriendlyDate } from '../src/components/OnboardingUI';
import { Button, Card, Input, RefreshIconButton, Screen, StateView, StatusBadge } from '../src/components/ui';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { pickLang } from '../src/utils/formatters';

type SyncResultItem = {
  publication_id: number;
  social_account_id: number;
  account_name: string;
  platform: SocialPlatform;
  status: 'updated' | 'unsupported' | 'failed';
  message: string;
};

export default function EditPublishedPostScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();
  const contentId = Number(params.id || 0);
  const { language, token } = useAuthStore();
  const { colors } = useTheme();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [cta, setCta] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');
  const [thumbFailed, setThumbFailed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [syncReport, setSyncReport] = useState<{
    total: number;
    updated: number;
    unsupported: number;
    failed: number;
    results: SyncResultItem[];
  } | null>(null);

  const contentQuery = useQuery({
    queryKey: ['social-content', contentId],
    queryFn: () => apiClient.getContent(contentId),
    enabled: contentId > 0,
  });

  useEffect(() => {
    const item = contentQuery.data?.data;
    if (!item) return;
    setTitle(item.title ?? '');
    setBody(item.body ?? '');
    setCta(item.call_to_action ?? '');
    setHashtagsText((item.hashtags ?? []).join(', '));
  }, [contentQuery.data]);

  const saveAndSyncMutation = useMutation({
    mutationFn: async () => {
      const hashtags = hashtagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return apiClient.updateContent(contentId, {
        title: title.trim() || pickLang(language, { pt: 'Publicação', en: 'Post', fr: 'Publication', es: 'Publicación' }),
        body: body.trim(),
        call_to_action: cta.trim() || undefined,
        hashtags,
        sync_published: true,
      });
    },
    onSuccess: (res) => {
      setErrorMsg(null);
      if (res.channel_sync) {
        setSyncReport(res.channel_sync);
      } else {
        setSyncReport({
          total: 0,
          updated: 0,
          unsupported: 0,
          failed: 0,
          results: [],
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['social-content', contentId] });
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err) => {
      setErrorMsg(err instanceof ApiError ? err.message : (err as Error).message);
    },
  });

  if (!contentId) {
    return (
      <Screen>
        <StateView
          kind="empty"
          title={pickLang(language, { pt: 'Publicação não encontrada', en: 'Post not found', fr: 'Publication introuvable', es: 'Publicación no encontrada' })}
          actionLabel={pickLang(language, { pt: 'Voltar', en: 'Back', fr: 'Retour', es: 'Volver' })}
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  if (contentQuery.isLoading) {
    return (
      <Screen>
        <StateView
          kind="loading"
          message={pickLang(language, { pt: 'A carregar publicação...', en: 'Loading published post...', fr: 'Chargement...', es: 'Cargando publicación...' })}
        />
      </Screen>
    );
  }

  if (contentQuery.isError || !contentQuery.data?.data) {
    return (
      <Screen>
        <StateView
          kind="error"
          title={pickLang(language, { pt: 'Não foi possível carregar', en: 'Could not load post', fr: 'Impossible de charger', es: 'No se pudo cargar' })}
          message={(contentQuery.error as Error | undefined)?.message}
          actionLabel={pickLang(language, { pt: 'Tentar novamente', en: 'Retry', fr: 'Réessayer', es: 'Reintentar' })}
          onAction={() => void contentQuery.refetch()}
        />
      </Screen>
    );
  }

  const item = contentQuery.data.data;
  const publishedChannels = (item.publications ?? []).filter((p) => p.status === 'published');
  const firstAsset = (item.assets ?? [])[0] as
    | (NonNullable<typeof item.assets>[number] & { signed_url?: string; signed_player_url?: string })
    | undefined;
  const isVideo = firstAsset?.asset_type === 'video';
  const videoStreamUrl = isVideo ? firstAsset?.signed_url || apiClient.getAssetFileUrl(firstAsset.id) : null;
  const videoPlayerUrl = isVideo ? firstAsset?.signed_player_url || firstAsset?.signed_url || null : null;

  return (
    <Screen refreshing={contentQuery.isRefetching} onRefresh={() => void contentQuery.refetch()}>
      {/* Luxury Editorial Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.iconCircle, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <View style={styles.liveRow}>
            <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
            <Text style={[typography.micro, { color: colors.success, fontWeight: '800', letterSpacing: 0.6 }]}>
              {pickLang(language, {
                pt: `PUBLICADO · ${publishedChannels.length || 1} CANAL(IS)`,
                en: `LIVE · ${publishedChannels.length || 1} CHANNEL(S)`,
                fr: `PUBLIÉ · ${publishedChannels.length || 1} CANAL(AUX)`,
                es: `PUBLICADO · ${publishedChannels.length || 1} CANAL(ES)`,
              })}
            </Text>
          </View>
          <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
            {pickLang(language, {
              pt: 'Editar publicação',
              en: 'Edit live post',
              fr: 'Modifier la publication',
              es: 'Editar publicación',
            })}
          </Text>
        </View>

        <RefreshIconButton refreshing={contentQuery.isRefetching} onPress={() => void contentQuery.refetch()} />

        <Pressable
          onPress={() =>
            router.push({
              pathname: '/preview',
              params: {
                id: String(contentId),
                platform: publishedChannels[0]?.platform || 'instagram_professional',
              },
            })
          }
          style={[styles.previewPill, { backgroundColor: colors.accentSoft }]}
        >
          <Eye size={14} color={colors.accent} />
          <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
            {pickLang(language, { pt: 'Ver', en: 'Preview', fr: 'Aperçu', es: 'Ver' })}
          </Text>
        </Pressable>
      </View>

      {/* Media Showcase Card (Supports Real Video Playback + Image) */}
      {firstAsset && token ? (
        <View style={[styles.mediaCard, { backgroundColor: '#0D0C18' }]}>
          {isVideo && Platform.OS === 'web' && videoStreamUrl ? (
            React.createElement('video', {
              src: videoStreamUrl,
              poster: apiClient.getAssetThumbUrl(firstAsset.id),
              controls: true,
              playsInline: true,
              style: { width: '100%', height: '100%', objectFit: 'cover', backgroundColor: '#09090F' },
            })
          ) : (
            <Pressable
              disabled={!isVideo || !videoPlayerUrl}
              onPress={() => videoPlayerUrl && void WebBrowser.openBrowserAsync(videoPlayerUrl)}
              style={styles.fill}
            >
              {!thumbFailed ? (
                <Image
                  source={{
                    uri: isVideo ? apiClient.getAssetThumbUrl(firstAsset.id) : apiClient.getAssetFileUrl(firstAsset.id),
                    headers: { Authorization: `Bearer ${token}` },
                  }}
                  style={styles.fill}
                  resizeMode="cover"
                  onError={() => setThumbFailed(true)}
                />
              ) : (
                <View style={styles.mediaFallback}>
                  <Film size={28} color="rgba(255,255,255,0.7)" />
                  <Text style={[typography.caption, { color: 'rgba(255,255,255,0.75)', marginTop: 6 }]}>
                    {isVideo ? 'Vídeo' : 'Imagem'}
                  </Text>
                </View>
              )}

              {isVideo ? (
                <View style={styles.playOverlay}>
                  <View style={styles.playBtn}>
                    <Play size={22} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 3 }} />
                  </View>
                  <View style={styles.videoBadge}>
                    <Film size={11} color="#FFFFFF" />
                    <Text style={styles.videoBadgeText}>
                      {pickLang(language, { pt: 'Ver vídeo', en: 'Play video', fr: 'Lire la vidéo', es: 'Ver vídeo' })}
                    </Text>
                  </View>
                </View>
              ) : null}
            </Pressable>
          )}
        </View>
      ) : null}

      {/* Connected Live Channels Strip */}
      {publishedChannels.length > 0 ? (
        <Card style={{ gap: 10 }}>
          <View style={styles.sectionHeader}>
            <Globe size={15} color={colors.accent} />
            <Text style={[typography.label, { color: colors.textPrimary, fontWeight: '700' }]}>
              {pickLang(language, {
                pt: 'Canais onde esta publicação está ativa',
                en: 'Live channels synced on save',
                fr: 'Canaux synchronisés à la sauvegarde',
                es: 'Canales sincronizados al guardar',
              })}
            </Text>
          </View>
          <View style={styles.channelList}>
            {publishedChannels.map((pub) => {
              const liveEditable = pub.platform === 'facebook_page' || pub.platform === 'google_business_profile';
              return (
                <View
                  key={pub.id}
                  style={[styles.channelRow, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '700' }]} numberOfLines={1}>
                      {pub.account?.account_name || PLATFORM_META[pub.platform].label}
                    </Text>
                    <Text style={[typography.micro, { color: colors.textSecondary }]}>
                      {PLATFORM_META[pub.platform].shortLabel} · {formatFriendlyDate(pub.published_at ?? pub.updated_at, language)}
                    </Text>
                  </View>
                  <StatusBadge
                    label={
                      liveEditable
                        ? pickLang(language, { pt: 'Auto-sync', en: 'Auto-sync', fr: 'Sync auto', es: 'Auto-sync' })
                        : pickLang(language, { pt: 'Só ZYVO', en: 'ZYVO only', fr: 'ZYVO seul', es: 'Solo ZYVO' })
                    }
                    tone={liveEditable ? 'success' : 'neutral'}
                  />
                </View>
              );
            })}
          </View>
        </Card>
      ) : null}

      {/* Error & Live Sync Feedback */}
      {errorMsg ? (
        <View style={[styles.banner, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}>
          <AlertCircle size={16} color={colors.danger} />
          <Text style={[typography.caption, { color: colors.danger, flex: 1 }]}>{errorMsg}</Text>
        </View>
      ) : null}

      {syncReport ? (
        <Card style={{ gap: 10, borderColor: colors.success, borderWidth: 1 }}>
          <View style={styles.sectionHeader}>
            <CheckCircle2 size={17} color={colors.success} />
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {syncReport.updated > 0
                ? pickLang(language, {
                    pt: `Guardado e atualizado em ${syncReport.updated} canal(is)`,
                    en: `Saved & updated live on ${syncReport.updated} channel(s)`,
                    fr: `Enregistré et mis à jour sur ${syncReport.updated} canal(aux)`,
                    es: `Guardado y actualizado en ${syncReport.updated} canal(es)`,
                  })
                : pickLang(language, {
                    pt: 'Alterações guardadas com sucesso',
                    en: 'Changes saved successfully',
                    fr: 'Modifications enregistrées',
                    es: 'Cambios guardados con éxito',
                  })}
            </Text>
          </View>
          {syncReport.results.map((r) => (
            <View
              key={r.publication_id}
              style={[styles.syncResultRow, { backgroundColor: colors.surfaceSubtle }]}
            >
              {r.status === 'updated' ? (
                <CheckCircle2 size={15} color={colors.success} />
              ) : r.status === 'unsupported' ? (
                <Info size={15} color={colors.accent} />
              ) : (
                <AlertCircle size={15} color={colors.danger} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>
                  {r.account_name} · {PLATFORM_META[r.platform].shortLabel}
                </Text>
                <Text style={[typography.micro, { color: colors.textSecondary }]}>{r.message}</Text>
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      {/* Clean Modern Editorial Form */}
      <Card style={{ gap: 14 }}>
        <Input
          label={pickLang(language, { pt: 'Título', en: 'Title', fr: 'Titre', es: 'Título' })}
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
          placeholder={pickLang(language, { pt: 'Título da publicação', en: 'Post headline', fr: 'Titre', es: 'Título' })}
        />

        <Input
          label={pickLang(language, { pt: 'Legenda / Descrição', en: 'Caption / Description', fr: 'Légende', es: 'Descripción' })}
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
          placeholder={pickLang(language, { pt: 'Escreve o texto atualizado...', en: 'Write updated caption...', fr: 'Texte mis à jour...', es: 'Texto actualizado...' })}
        />

        <Input
          label={pickLang(language, { pt: 'Chamada para ação (CTA)', en: 'Call to action', fr: 'Appel à l’action', es: 'Llamada a la acción' })}
          labelRight={
            <AiFillButton
              field="cta"
              currentValue={cta}
              context={{ title, body }}
              language={language}
              onFilled={setCta}
              onError={setErrorMsg}
            />
          }
          value={cta}
          onChangeText={setCta}
          placeholder={pickLang(language, { pt: 'Ex: Fale connosco hoje', en: 'e.g. Message us today', fr: 'Ex: Contactez-nous', es: 'Ej: Escríbenos hoy' })}
        />

        <Input
          label="Hashtags"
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
          placeholder="#marca, #novidade"
        />
      </Card>

      {/* Primary Save & Live Channel Update Action */}
      <View style={{ gap: 10, paddingBottom: 32 }}>
        <Button
          label={
            saveAndSyncMutation.isPending
              ? pickLang(language, {
                  pt: 'A guardar e atualizar canais...',
                  en: 'Saving & syncing channels...',
                  fr: 'Enregistrement et synchronisation...',
                  es: 'Guardando y actualizando canales...',
                })
              : pickLang(language, {
                  pt: 'Guardar e atualizar nos canais',
                  en: 'Save & Update Live Channels',
                  fr: 'Enregistrer et mettre à jour',
                  es: 'Guardar y actualizar canales',
                })
          }
          variant="primary"
          size="md"
          icon={<RefreshCw size={16} color="#FFFFFF" />}
          loading={saveAndSyncMutation.isPending}
          onPress={() => saveAndSyncMutation.mutate()}
        />

        <View style={styles.hintRow}>
          <Sparkles size={13} color={colors.textMuted} />
          <Text style={[typography.micro, { color: colors.textMuted, flex: 1 }]}>
            {pickLang(language, {
              pt: 'Facebook e Google Business são atualizados automaticamente. Instagram e TikTok não permitem edição remota via API oficial.',
              en: 'Facebook & Google Business update live automatically. Instagram & TikTok APIs do not allow remote caption edits after publishing.',
              fr: 'Facebook et Google Business se mettent à jour automatiquement. Instagram et TikTok bloquent l’édition via API.',
              es: 'Facebook y Google Business se actualizan automáticamente. Instagram y TikTok no permiten edición remota por API.',
            })}
          </Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  mediaCard: {
    width: '100%',
    height: 220,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  mediaFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(9, 9, 15, 0.36)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  playBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(15, 13, 28, 0.8)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(9, 9, 15, 0.72)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  videoBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  channelList: {
    gap: 8,
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  syncResultRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: radius.md,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingHorizontal: 4,
  },
});
