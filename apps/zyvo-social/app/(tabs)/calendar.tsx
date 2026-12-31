import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react-native';
import { PLATFORM_META } from '@zyvo/social-contracts';
import { formatFriendlyDate } from '../../src/components/OnboardingUI';
import { Button, Card, Chip, ConfirmDeleteModal, PageHeader, RefreshIconButton, Screen, StateView, StatusBadge } from '../../src/components/ui';
import { getDictionary } from '../../src/i18n/translations';
import { apiClient, useAuthStore } from '../../src/store/authStore';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';
import { formatPublicationStatus, pickLang } from '../../src/utils/formatters';

type PublicationFilter = 'approval' | 'scheduled' | 'published' | 'failed';

export default function PublishingCalendarScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const language = useAuthStore((s) => s.language);
  const { colors } = useTheme();
  const t = getDictionary(language);
  const [filter, setFilter] = useState<PublicationFilter>('approval');
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [hasChosenTab, setHasChosenTab] = useState(false);

  const calendarQuery = useQuery({
    queryKey: ['social-publications', 'calendar'],
    queryFn: () => apiClient.listPublications({ view: 'calendar' }),
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => apiClient.approvePublication(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => apiClient.cancelPublication(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
  });

  const retryMutation = useMutation({
    mutationFn: (id: number) => apiClient.retryPublication(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiClient.deletePublication(id),
    onSuccess: () => {
      setPendingDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['social-contents'] });
    },
  });

  const confirmDeletePublication = (id: number) => {
    setPendingDeleteId(id);
  };

  const allItems = calendarQuery.data?.data ?? [];

  const counts = useMemo(() => {
    const approval = allItems.filter((p) => p.status === 'draft').length;
    const scheduled = allItems.filter((p) => p.status === 'scheduled' || p.status === 'queued' || p.status === 'publishing').length;
    const published = allItems.filter((p) => p.status === 'published').length;
    const failed = allItems.filter((p) => p.status === 'failed').length;
    return { approval, scheduled, published, failed };
  }, [allItems]);

  // Smart default tab: if nothing awaits approval, show Scheduled automatically
  useEffect(() => {
    if (hasChosenTab || calendarQuery.isLoading) return;
    if (counts.approval > 0) setFilter('approval');
    else if (counts.scheduled > 0) setFilter('scheduled');
    else if (counts.published > 0) setFilter('published');
    else if (counts.failed > 0) setFilter('failed');
  }, [counts, hasChosenTab, calendarQuery.isLoading]);

  const items = useMemo(() => {
    if (filter === 'approval') return allItems.filter((p) => p.status === 'draft');
    if (filter === 'scheduled') {
      return allItems.filter((p) => p.status === 'scheduled' || p.status === 'queued' || p.status === 'publishing');
    }
    if (filter === 'published') return allItems.filter((p) => p.status === 'published');
    return allItems.filter((p) => p.status === 'failed');
  }, [allItems, filter]);

  const selectFilter = (next: PublicationFilter) => {
    setHasChosenTab(true);
    setFilter(next);
  };

  return (
    <Screen
      refreshing={calendarQuery.isRefetching}
      onRefresh={() => void calendarQuery.refetch()}
    >
      <PageHeader
        title={pickLang(language, {
          pt: 'Publicações',
          en: 'Publications',
          fr: 'Publications',
          es: 'Publicaciones',
        })}
        subtitle={pickLang(language, {
          pt: 'Aprove, acompanhe e gira tudo num só lugar',
          en: 'Approve, track and manage everything in one place',
          fr: 'Approuvez et suivez tout au même endroit',
          es: 'Aprueba y gestiona todo en un solo lugar',
        })}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <RefreshIconButton
              refreshing={calendarQuery.isRefetching}
              onPress={() => void calendarQuery.refetch()}
            />
            <Button
              label="Autopilot"
              size="sm"
              variant="secondary"
              icon={<Sparkles size={13} color={colors.accent} />}
              onPress={() => router.push('/autopilot')}
            />
          </View>
        }
      />

      {/* 4 Clear Business-Friendly Filters */}
      <View style={styles.filterRow}>
        <Chip
          label={pickLang(language, {
            pt: `Para aprovar (${counts.approval})`,
            en: `To approve (${counts.approval})`,
            fr: `À approuver (${counts.approval})`,
            es: `Por aprobar (${counts.approval})`,
          })}
          selected={filter === 'approval'}
          onPress={() => selectFilter('approval')}
        />
        <Chip
          label={pickLang(language, {
            pt: `Agendadas (${counts.scheduled})`,
            en: `Scheduled (${counts.scheduled})`,
            fr: `Planifiées (${counts.scheduled})`,
            es: `Programadas (${counts.scheduled})`,
          })}
          selected={filter === 'scheduled'}
          onPress={() => selectFilter('scheduled')}
        />
        <Chip
          label={pickLang(language, {
            pt: `Publicadas (${counts.published})`,
            en: `Published (${counts.published})`,
            fr: `Publiées (${counts.published})`,
            es: `Publicadas (${counts.published})`,
          })}
          selected={filter === 'published'}
          onPress={() => selectFilter('published')}
        />
        <Chip
          label={pickLang(language, {
            pt: `Falhadas (${counts.failed})`,
            en: `Failed (${counts.failed})`,
            fr: `Échouées (${counts.failed})`,
            es: `Fallidas (${counts.failed})`,
          })}
          selected={filter === 'failed'}
          onPress={() => selectFilter('failed')}
        />
      </View>

      {calendarQuery.isLoading ? (
        <StateView kind="loading" message={t.common.loading} />
      ) : calendarQuery.isError ? (
        <StateView
          kind="error"
          title={t.common.errorTitle}
          message={(calendarQuery.error as Error).message}
          actionLabel={t.common.retry}
          onAction={() => void calendarQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <StateView
          kind="empty"
          title={
            filter === 'approval'
              ? pickLang(language, {
                  pt: 'Nenhuma publicação à espera de aprovação',
                  en: 'No posts awaiting approval',
                  fr: 'Aucune publication en attente',
                  es: 'No hay publicaciones por aprobar',
                })
              : pickLang(language, {
                  pt: 'Sem publicações nesta categoria',
                  en: 'No publications here yet',
                  fr: 'Aucune publication ici',
                  es: 'Sin publicaciones aquí',
                })
          }
          message={pickLang(language, {
            pt: 'Ative a automatização para a IA preparar uma semana inteira de conteúdos, ou crie uma publicação agora.',
            en: 'Activate automation so AI prepares a full week of content, or create a post now.',
            fr: "Activez l'automatisation pour préparer une semaine complète, ou créez un post maintenant.",
            es: 'Activa la automatización para preparar toda una semana, o crea una publicación ahora.',
          })}
          actionLabel={pickLang(language, {
            pt: 'Automatizar redes sociais',
            en: 'Automate social media',
            fr: 'Automatiser mes réseaux',
            es: 'Automatizar redes sociales',
          })}
          onAction={() => router.push('/autopilot')}
        />
      ) : (
        <View style={{ gap: spacing.md, paddingBottom: 92 }}>
          {items.map((pub) => {
            const meta = PLATFORM_META[pub.platform];
            const dateStr = pub.scheduled_at ?? pub.published_at ?? pub.created_at;
            const isDraft = pub.status === 'draft';
            const isScheduled = pub.status === 'scheduled' || pub.status === 'queued';
            const isFailed = pub.status === 'failed';

            const isPublished = pub.status === 'published';

            return (
              <Card key={pub.id}>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: isPublished ? '/published-post' : '/editor',
                      params: { id: String(pub.social_content_id) },
                    })
                  }
                  style={styles.timelineRow}
                >
                  <View style={[styles.platformTile, { backgroundColor: meta.accentColor }]}>
                    <Text style={styles.platformTileMark}>
                      {pub.platform === 'instagram_professional'
                        ? 'IG'
                        : pub.platform === 'facebook_page'
                          ? 'f'
                          : pub.platform === 'google_business_profile'
                            ? 'G'
                            : '♪'}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.rowBetween}>
                      <StatusBadge label={meta.shortLabel} tone="accent" />
                      <StatusBadge
                        label={
                          isDraft
                            ? pickLang(language, {
                                pt: 'Para aprovar',
                                en: 'Awaiting approval',
                                fr: 'À approuver',
                                es: 'Por aprobar',
                              })
                            : formatPublicationStatus(pub.status, language)
                        }
                        tone={
                          pub.status === 'published'
                            ? 'success'
                            : isFailed
                              ? 'danger'
                              : isDraft
                                ? 'warning'
                                : 'info'
                        }
                      />
                    </View>
                    <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                      {pub.content?.title ?? `Post #${pub.social_content_id}`}
                    </Text>
                    {pub.content?.body ? (
                      <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                        {pub.content.body}
                      </Text>
                    ) : null}
                    <View style={styles.timeRow}>
                      <Clock size={12} color={colors.textMuted} />
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>
                        {formatFriendlyDate(dateStr, language)}
                      </Text>
                    </View>
                    {isFailed && pub.last_error ? (
                      <Text style={[typography.caption, { color: colors.danger }]} numberOfLines={2}>
                        {pub.last_error}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>

                {/* 1-Tap Context Actions */}
                <View style={styles.actionsRow}>
                  {isDraft ? (
                    <View style={{ flex: 1 }}>
                      <Button
                        label={pickLang(language, { pt: 'Aprovar', en: 'Approve', fr: 'Approuver', es: 'Aprobar' })}
                        size="sm"
                        icon={<CheckCircle2 size={15} color="#FFFFFF" />}
                        loading={approveMutation.isPending}
                        onPress={() => approveMutation.mutate(pub.id)}
                      />
                    </View>
                  ) : null}

                  {isFailed ? (
                    <View style={{ flex: 1 }}>
                      <Button
                        label={pickLang(language, { pt: 'Tentar novamente', en: 'Retry', fr: 'Réessayer', es: 'Reintentar' })}
                        size="sm"
                        icon={<RefreshCw size={14} color="#FFFFFF" />}
                        loading={retryMutation.isPending}
                        onPress={() => retryMutation.mutate(pub.id)}
                      />
                    </View>
                  ) : null}

                  <Button
                    label={pickLang(language, { pt: 'Editar', en: 'Edit', fr: 'Modifier', es: 'Editar' })}
                    variant="secondary"
                    size="sm"
                    icon={<Edit3 size={14} color={colors.textPrimary} />}
                    onPress={() =>
                      router.push({
                        pathname: isPublished ? '/published-post' : '/editor',
                        params: { id: String(pub.social_content_id) },
                      })
                    }
                  />

                  {isDraft || isScheduled ? (
                    <Button
                      label={pickLang(language, { pt: 'Cancelar', en: 'Cancel', fr: 'Annuler', es: 'Cancelar' })}
                      variant="secondary"
                      size="sm"
                      icon={<XCircle size={14} color={colors.textSecondary} />}
                      loading={cancelMutation.isPending}
                      onPress={() => cancelMutation.mutate(pub.id)}
                    />
                  ) : null}

                  <Button
                    label={pickLang(language, { pt: 'Eliminar', en: 'Delete', fr: 'Supprimer', es: 'Eliminar' })}
                    variant="secondary"
                    size="sm"
                    icon={<Trash2 size={14} color={colors.danger} />}
                    loading={deleteMutation.isPending && deleteMutation.variables === pub.id}
                    onPress={() => confirmDeletePublication(pub.id)}
                  />
                </View>
              </Card>
            );
          })}

          <Button
            label={pickLang(language, {
              pt: 'Criar nova publicação',
              en: 'Create new post',
              fr: 'Créer une publication',
              es: 'Crear nueva publicación',
            })}
            variant="spark"
            icon={<Plus size={16} color="#FFFFFF" />}
            onPress={() => router.push('/(tabs)/studio')}
          />
        </View>
      )}

      <ConfirmDeleteModal
        visible={pendingDeleteId !== null}
        title={pickLang(language, {
          pt: 'Eliminar publicação da lista?',
          en: 'Delete publication from list?',
          fr: 'Supprimer la publication de la liste ?',
          es: '¿Eliminar publicación de la lista?',
        })}
        message={pickLang(language, {
          pt: 'Esta ação remove o registo da tua lista de publicações no ZYVO Social.',
          en: 'This removes the record from your publications list in ZYVO Social.',
          fr: 'Cette action retire cet élément de votre liste de publications dans ZYVO Social.',
          es: 'Esta acción elimina el registro de tu lista de publicaciones en ZYVO Social.',
        })}
        confirmLabel={pickLang(language, { pt: 'Eliminar', en: 'Delete', fr: 'Supprimer', es: 'Eliminar' })}
        cancelLabel={pickLang(language, { pt: 'Cancelar', en: 'Cancel', fr: 'Annuler', es: 'Cancelar' })}
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (pendingDeleteId !== null) deleteMutation.mutate(pendingDeleteId);
        }}
        onCancel={() => setPendingDeleteId(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  timelineRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  platformTile: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platformTileMark: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
});
