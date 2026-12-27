import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Clock, Sparkles } from 'lucide-react-native';
import { PLATFORM_META } from '@zyvo/social-contracts';
import { Button, Card, PageHeader, Screen, StateView, StatusBadge } from '../../src/components/ui';
import { getDictionary } from '../../src/i18n/translations';
import { apiClient, useAuthStore } from '../../src/store/authStore';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

const THUMBS = [
  require('../../assets/demo/espresso.jpg'),
  require('../../assets/demo/coldbrew.jpg'),
];

export default function PublishingCalendarScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const language = useAuthStore((s) => s.language);
  const { colors } = useTheme();
  const t = getDictionary(language);

  const calendarQuery = useQuery({
    queryKey: ['social-publications', 'calendar'],
    queryFn: () => apiClient.listPublications({ view: 'calendar' }),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => apiClient.cancelPublication(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social-publications'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
  });

  const items = calendarQuery.data?.data ?? [];

  return (
    <Screen>
      <PageHeader
        title={language === 'pt' ? 'Agenda Editorial' : 'Editorial Schedule'}
        subtitle={language === 'pt' ? 'Linha editorial das suas publicações' : 'Editorial timeline of your scheduled posts'}
        right={
          <Button
            label="Autopilot"
            size="sm"
            variant="secondary"
            icon={<Sparkles size={13} color={colors.accent} />}
            onPress={() => router.push('/autopilot')}
          />
        }
      />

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
          title={t.calendar.title}
          message={t.calendar.empty}
          actionLabel={language === 'pt' ? 'Criar publicação com IA' : 'Create post with AI'}
          onAction={() => router.push('/(tabs)/studio')}
        />
      ) : (
        items.map((pub, idx) => (
          <Card key={pub.id}>
            <Pressable
              onPress={() => router.push({ pathname: '/editor', params: { id: String(pub.social_content_id) } })}
              style={styles.timelineRow}
            >
              <Image source={THUMBS[idx % THUMBS.length]} style={styles.thumb} resizeMode="cover" />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.rowBetween}>
                  <StatusBadge label={PLATFORM_META[pub.platform].shortLabel} tone="accent" />
                  <StatusBadge
                    label={pub.status}
                    tone={pub.status === 'published' ? 'success' : 'info'}
                  />
                </View>
                <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                  {pub.content?.title ?? `Post #${pub.social_content_id}`}
                </Text>
                <View style={styles.timeRow}>
                  <Clock size={12} color={colors.textMuted} />
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    {pub.scheduled_at ?? pub.published_at ?? pub.created_at} · {pub.timezone}
                  </Text>
                </View>
              </View>
            </Pressable>
            {pub.status === 'scheduled' || pub.status === 'queued' ? (
              <Button
                label={t.calendar.cancel}
                variant="secondary"
                size="sm"
                loading={cancelMutation.isPending}
                onPress={() => cancelMutation.mutate(pub.id)}
              />
            ) : null}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  timelineRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  thumb: { width: 64, height: 64, borderRadius: radius.md },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
