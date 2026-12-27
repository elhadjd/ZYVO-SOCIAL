import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react-native';
import { PLATFORM_META } from '@zyvo/social-contracts';
import { formatFriendlyDate } from '../src/components/OnboardingUI';
import { Button, Card, PageHeader, Screen, StateView, StatusBadge } from '../src/components/ui';
import { getDictionary } from '../src/i18n/translations';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';

export default function PublicationHistoryScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const language = useAuthStore((s) => s.language);
  const { colors } = useTheme();
  const t = getDictionary(language);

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

  const items = historyQuery.data?.data ?? [];

  return (
    <Screen>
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
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
