import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Calendar, Clock, Plus, Sparkles } from 'lucide-react-native';
import { PLATFORM_META } from '@zyvo/social-contracts';
import { formatFriendlyDate } from '../../src/components/OnboardingUI';
import { Button, Card, Chip, PageHeader, Screen, StateView, StatusBadge } from '../../src/components/ui';
import { getDictionary } from '../../src/i18n/translations';
import { apiClient, useAuthStore } from '../../src/store/authStore';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';
import { formatPublicationStatus, pickLang } from '../../src/utils/formatters';

type CalendarFilter = 'all' | 'scheduled' | 'published';

export default function PublishingCalendarScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const language = useAuthStore((s) => s.language);
  const { colors } = useTheme();
  const t = getDictionary(language);
  const [filter, setFilter] = useState<CalendarFilter>('all');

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

  const allItems = calendarQuery.data?.data ?? [];
  const items = useMemo(() => {
    if (filter === 'scheduled') {
      return allItems.filter((p) => p.status === 'scheduled' || p.status === 'queued');
    }
    if (filter === 'published') {
      return allItems.filter((p) => p.status === 'published');
    }
    return allItems;
  }, [allItems, filter]);

  return (
    <Screen>
      <PageHeader
        title={pickLang(language, { pt: 'Agenda Editorial', en: 'Editorial Schedule', fr: 'Calendrier Éditorial', es: 'Agenda Editorial' })}
        subtitle={pickLang(language, {
          pt: 'Publicações agendadas e publicadas',
          en: 'Scheduled and published posts',
          fr: 'Publications planifiées et publiées',
          es: 'Publicaciones programadas y publicadas',
        })}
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

      {/* Quick status filter */}
      <View style={styles.filterRow}>
        <Chip
          label={pickLang(language, { pt: `Todos (${allItems.length})`, en: `All (${allItems.length})`, fr: `Tous (${allItems.length})`, es: `Todos (${allItems.length})` })}
          selected={filter === 'all'}
          onPress={() => setFilter('all')}
        />
        <Chip
          label={pickLang(language, { pt: 'Agendados', en: 'Scheduled', fr: 'Planifiés', es: 'Programados' })}
          selected={filter === 'scheduled'}
          onPress={() => setFilter('scheduled')}
        />
        <Chip
          label={pickLang(language, { pt: 'Publicados', en: 'Published', fr: 'Publiés', es: 'Publicados' })}
          selected={filter === 'published'}
          onPress={() => setFilter('published')}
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
          title={pickLang(language, { pt: 'Agenda livre', en: 'Your schedule is clear', fr: 'Calendrier libre', es: 'Agenda libre' })}
          message={pickLang(language, {
            pt: 'Cria uma publicação em segundos com a IA e escolhe o melhor horário com 1 toque.',
            en: 'Create a post with AI in seconds and pick the best publishing time in 1 tap.',
            fr: "Créez une publication avec l'IA en quelques secondes et planifiez-la en 1 clic.",
            es: 'Crea una publicación con IA en segundos y prográmala con 1 toque.',
          })}
          actionLabel={pickLang(language, { pt: 'Criar publicação com IA', en: 'Create post with AI', fr: 'Créer avec IA', es: 'Crear con IA' })}
          onAction={() => router.push('/(tabs)/studio')}
        />
      ) : (
        <View style={{ gap: spacing.md, paddingBottom: 92 }}>
          {items.map((pub) => {
            const meta = PLATFORM_META[pub.platform];
            const dateStr = pub.scheduled_at ?? pub.published_at ?? pub.created_at;
            return (
              <Card key={pub.id}>
                <Pressable
                  onPress={() => router.push({ pathname: '/editor', params: { id: String(pub.social_content_id) } })}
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
                        label={formatPublicationStatus(pub.status, language)}
                        tone={pub.status === 'published' ? 'success' : pub.status === 'failed' ? 'danger' : 'info'}
                      />
                    </View>
                    <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                      {pub.content?.title ?? `Post #${pub.social_content_id}`}
                    </Text>
                    <View style={styles.timeRow}>
                      <Clock size={12} color={colors.textMuted} />
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>
                        {formatFriendlyDate(dateStr, language)}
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
            );
          })}

          <Button
            label={pickLang(language, { pt: 'Agendar nova publicação', en: 'Schedule new post', fr: 'Planifier un post', es: 'Programar publicación' })}
            variant="spark"
            icon={<Plus size={16} color="#FFFFFF" />}
            onPress={() => router.push('/(tabs)/studio')}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  timelineRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  platformTile: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  platformTileMark: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
