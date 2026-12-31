import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { CheckCircle2, Clock, RefreshCw, Trash2, XCircle } from 'lucide-react-native';
import { PLATFORM_META } from '@zyvo/social-contracts';
import { formatFriendlyDate } from '../src/components/OnboardingUI';
import { Button, Card, ConfirmDeleteModal, PageHeader, Screen, StateView, StatusBadge } from '../src/components/ui';
import { getDictionary } from '../src/i18n/translations';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { pickLang } from '../src/utils/formatters';

export default function PublicationHistoryScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const language = useAuthStore((s) => s.language);
  const { colors } = useTheme();
  const t = getDictionary(language);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const historyQuery = useQuery({
    queryKey: ['social-publications', 'history'],
    queryFn: () => apiClient.listPublications({ view: 'history' }),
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

  const confirmDelete = (id: number) => {
    setPendingDeleteId(id);
  };

  const items = historyQuery.data?.data ?? [];

  return (
    <Screen refreshing={historyQuery.isRefetching} onRefresh={() => void historyQuery.refetch()}>
      <PageHeader
        title={t.history.title}
        subtitle={language === 'pt' ? 'Registo confirmado pelas plataformas oficiais' : 'Platform-confirmed publication log'}
        onBack={() => router.back()}
      />

      {historyQuery.isLoading ? (
        <StateView kind="loading" message={t.common.loading} />
      ) : historyQuery.isError ? (
        <StateView
          kind="error"
          title={t.common.errorTitle}
          message={(historyQuery.error as Error).message}
          actionLabel={t.common.retry}
          onAction={() => void historyQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <StateView kind="empty" title={t.history.title} message={t.history.empty} />
      ) : (
        items.map((pub) => (
          <Card key={pub.id}>
            <View style={styles.rowTop}>
              {pub.status === 'published' ? (
                <CheckCircle2 size={20} color={colors.success} />
              ) : pub.status === 'failed' || pub.status === 'canceled' ? (
                <XCircle size={20} color={colors.danger} />
              ) : (
                <Clock size={20} color={colors.accent} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={2}>
                  {pub.content?.title ?? `Post #${pub.social_content_id}`}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {PLATFORM_META[pub.platform].label} · {formatFriendlyDate(pub.published_at ?? pub.scheduled_at ?? pub.updated_at, language)}
                </Text>
              </View>
              <StatusBadge
                label={pub.status}
                tone={
                  pub.status === 'published'
                    ? 'success'
                    : pub.status === 'failed'
                      ? 'danger'
                      : pub.status === 'scheduled' || pub.status === 'queued'
                        ? 'accent'
                        : 'neutral'
                }
              />
            </View>
            {pub.external_post_id ? (
              <Text style={[typography.micro, { color: colors.success }]}>
                {t.history.externalId}: {pub.external_post_id}
              </Text>
            ) : null}
            {pub.last_error ? <Text style={[typography.caption, { color: colors.danger }]}>{pub.last_error}</Text> : null}
            <View style={styles.actionsRow}>
              {pub.status === 'published' ? (
                <Button
                  label={pickLang(language, { pt: 'Editar', en: 'Edit', fr: 'Modifier', es: 'Editar' })}
                  variant="secondary"
                  size="sm"
                  onPress={() =>
                    router.push({
                      pathname: '/published-post',
                      params: { id: String(pub.social_content_id) },
                    })
                  }
                />
              ) : null}
              {pub.status === 'failed' ? (
                <Button
                  label={t.history.retry}
                  variant="secondary"
                  size="sm"
                  icon={<RefreshCw size={14} color={colors.textPrimary} />}
                  loading={retryMutation.isPending}
                  onPress={() => retryMutation.mutate(pub.id)}
                />
              ) : null}
              <Button
                label={pickLang(language, { pt: 'Eliminar', en: 'Delete', fr: 'Supprimer', es: 'Eliminar' })}
                variant="secondary"
                size="sm"
                icon={<Trash2 size={14} color={colors.danger} />}
                loading={deleteMutation.isPending && deleteMutation.variables === pub.id}
                onPress={() => confirmDelete(pub.id)}
              />
            </View>
          </Card>
        ))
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
          pt: 'Esta ação remove o registo do teu histórico no ZYVO Social.',
          en: 'This removes the record from your history in ZYVO Social.',
          fr: 'Cette action retire cet élément de votre historique dans ZYVO Social.',
          es: 'Esta acción elimina el registro de tu historial en ZYVO Social.',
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
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
});
