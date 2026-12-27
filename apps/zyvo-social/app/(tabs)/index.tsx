import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ArrowUpRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Sparkles,
  Video,
  Wallet,
} from 'lucide-react-native';
import { PLATFORM_META } from '@zyvo/social-contracts';
import { Button, Card, Screen, SectionTitle, StateView, StatusBadge } from '../../src/components/ui';
import { getDictionary } from '../../src/i18n/translations';
import { apiClient, useAuthStore } from '../../src/store/authStore';
import { radius, shadows, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

const DEMO_IMAGES = [
  require('../../assets/demo/espresso.jpg'),
  require('../../assets/demo/coldbrew.jpg'),
];

export default function DashboardScreen() {
  const router = useRouter();
  const { company, user, language } = useAuthStore();
  const { colors } = useTheme();
  const t = getDictionary(language);
  const [quickPrompt, setQuickPrompt] = useState('');

  const dashboardQuery = useQuery({
    queryKey: ['social-dashboard'],
    queryFn: () => apiClient.getDashboard(),
  });

  if (dashboardQuery.isLoading) {
    return (
      <Screen>
        <StateView kind="loading" message={t.common.loading} />
      </Screen>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <Screen>
        <StateView
          kind="error"
          title={t.common.errorTitle}
          message={(dashboardQuery.error as Error | undefined)?.message}
          actionLabel={t.common.retry}
          onAction={() => void dashboardQuery.refetch()}
        />
      </Screen>
    );
  }

  const { summary, wallet, ai_suggestions, accounts, upcoming_publications } = dashboardQuery.data;

  const launchCreate = (promptText?: string, productId?: number | null) => {
    router.push({
      pathname: '/(tabs)/studio',
      params: {
        prompt: promptText ?? quickPrompt.trim(),
        ...(productId ? { productId: String(productId) } : {}),
      },
    });
    setQuickPrompt('');
  };

  const pendingAccounts = accounts.filter((a) => !a.publishing_enabled);

  return (
    <Screen>
      {/* Editorial Top Bar — Greeting + Wallet Pill */}
      <View style={styles.topBar}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {company?.name ?? 'ZYVO Business'}
          </Text>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>
            {language === 'pt' ? `Olá, ${user?.name ?? 'Criador'}` : `Hello, ${user?.name ?? 'Creator'}`}
          </Text>
        </View>

        {wallet ? (
          <Pressable
            onPress={() => router.push('/wallet')}
            style={[styles.walletChip, { backgroundColor: colors.surface }]}
          >
            <Wallet size={14} color={colors.accent} />
            <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>
              {wallet.currency} {wallet.available.toFixed(2)}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Primary Action Hero — Create Once with AI */}
      <View style={[styles.heroCard, { backgroundColor: colors.navy }]}>
        <View style={styles.heroHeader}>
          <View style={styles.sparkBadge}>
            <Sparkles size={12} color="#FFFFFF" />
            <Text style={styles.sparkBadgeText}>AI CREATIVE ENGINE</Text>
          </View>
          <Text style={styles.heroLiveCount}>
            {summary.published_publications} {language === 'pt' ? 'publicados' : 'published'}
          </Text>
        </View>

        <Text style={[typography.hero, { color: '#FAF9F6' }]}>
          {language === 'pt' ? 'O que vamos publicar hoje?' : 'What shall we publish today?'}
        </Text>

        <View style={[styles.promptBox, { backgroundColor: colors.navyElevated }]}>
          <TextInput
            value={quickPrompt}
            onChangeText={setQuickPrompt}
            placeholder={
              language === 'pt'
                ? 'Ideia ou produto... ex: 15% OFF'
                : 'Idea or product... e.g. 15% OFF'
            }
            placeholderTextColor={colors.textOnDarkMuted}
            style={styles.promptInput}
          />
          <Pressable
            onPress={() => launchCreate()}
            style={[styles.promptGoBtn, { backgroundColor: colors.accent }]}
          >
            <ArrowUpRight size={18} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.studioShortcuts}>
          <Pressable
            onPress={() => router.push({ pathname: '/(tabs)/studio', params: { mode: 'assistant' } })}
            style={[styles.shortcutPill, { backgroundColor: colors.navyElevated }]}
          >
            <Bot size={14} color="#FFFFFF" />
            <Text style={styles.shortcutText}>{language === 'pt' ? 'Assistente' : 'Assistant'}</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/image-studio')}
            style={[styles.shortcutPill, { backgroundColor: colors.navyElevated }]}
          >
            <ImageIcon size={14} color="#FFFFFF" />
            <Text style={styles.shortcutText}>{language === 'pt' ? 'Imagem IA' : 'Image AI'}</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/video-studio')}
            style={[styles.shortcutPill, { backgroundColor: colors.navyElevated }]}
          >
            <Video size={14} color="#FFFFFF" />
            <Text style={styles.shortcutText}>{language === 'pt' ? 'Vídeo' : 'Video'}</Text>
          </Pressable>
        </View>
      </View>

      {/* Visual Swipeable AI Recommendations (Real Commercial Data) */}
      <SectionTitle
        title={language === 'pt' ? 'Recomendado pela IA hoje' : 'AI Recommends Today'}
        subtitle={
          language === 'pt'
            ? 'Dados reais do seu catálogo ZYVO Comercial'
            : 'From your live ZYVO Commercial catalog'
        }
        actionLabel={language === 'pt' ? 'Autopilot' : 'Autopilot'}
        onAction={() => router.push('/autopilot')}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalList}
      >
        {ai_suggestions.map((sug, idx) => (
          <Pressable
            key={sug.id}
            onPress={() => {
              if (sug.action === 'open_accounts') {
                router.push('/(tabs)/accounts');
              } else {
                launchCreate(sug.prompt ?? sug.title, sug.product_id);
              }
            }}
            style={[styles.visualCard, { backgroundColor: colors.surface }]}
          >
            <View style={styles.visualCardMedia}>
              <Image source={DEMO_IMAGES[idx % DEMO_IMAGES.length]} style={styles.fillImg} resizeMode="cover" />
              <View style={styles.visualCardBadge}>
                <StatusBadge
                  label={sug.type === 'promotion' ? 'OFERTA ATIVA' : 'CATÁLOGO'}
                  tone={sug.type === 'promotion' ? 'coral' : 'accent'}
                />
              </View>
            </View>
            <View style={styles.visualCardBody}>
              <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={2}>
                {sug.title}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                {sug.reason}
              </Text>
              <Text style={[typography.caption, { color: colors.accent, fontWeight: '700', marginTop: 4 }]}>
                {language === 'pt' ? 'Criar publicação →' : 'Create post →'}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      {/* Digital Presence & Attention */}
      <Card>
        <View style={styles.rowBetween}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>
            {language === 'pt' ? 'Presença Digital' : 'Digital Presence'}
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/accounts')}>
            <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>
              {language === 'pt' ? 'Gerir canais' : 'Manage'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.channelPills}>
          {accounts.map((acc) => (
            <Pressable
              key={acc.id}
              onPress={() => router.push('/(tabs)/accounts')}
              style={[styles.channelPill, { backgroundColor: colors.surfaceSubtle }]}
            >
              {acc.publishing_enabled ? (
                <CheckCircle2 size={14} color={colors.success} />
              ) : (
                <Clock size={14} color={colors.warning} />
              )}
              <Text style={[typography.caption, { color: colors.textPrimary }]}>
                {PLATFORM_META[acc.platform].shortLabel}
              </Text>
            </Pressable>
          ))}
        </View>

        {pendingAccounts.length > 0 ? (
          <View style={[styles.attentionBox, { backgroundColor: colors.warningBg }]}>
            <Text style={[typography.caption, { color: colors.warning, flex: 1 }]}>
              {language === 'pt'
                ? `${pendingAccounts.length} canal(is) aguardam aprovação ou localização para publicação direta.`
                : `${pendingAccounts.length} channel(s) need approval or location setup for direct publishing.`}
            </Text>
          </View>
        ) : null}
      </Card>

      {/* Upcoming Scheduled Preview */}
      <Card>
        <View style={styles.rowBetween}>
          <View style={styles.rowGapSm}>
            <CalendarClock size={17} color={colors.accent} />
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {language === 'pt' ? 'Próximo Agendamento' : 'Next Scheduled'}
            </Text>
          </View>
          <Pressable onPress={() => router.push('/(tabs)/calendar')}>
            <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>
              {language === 'pt' ? 'Ver agenda' : 'Calendar'}
            </Text>
          </Pressable>
        </View>

        {upcoming_publications.length === 0 ? (
          <Button
            label={language === 'pt' ? 'Agendar primeira publicação' : 'Schedule your first post'}
            variant="secondary"
            size="sm"
            onPress={() => launchCreate()}
          />
        ) : (
          upcoming_publications.slice(0, 2).map((pub) => (
            <Pressable
              key={pub.id}
              onPress={() => router.push({ pathname: '/editor', params: { id: String(pub.social_content_id) } })}
              style={[styles.scheduleRow, { backgroundColor: colors.surfaceSubtle }]}
            >
              <Image source={DEMO_IMAGES[0]} style={styles.scheduleThumb} resizeMode="cover" />
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                  {pub.content?.title ?? `Post #${pub.social_content_id}`}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {PLATFORM_META[pub.platform].shortLabel} · {pub.scheduled_at}
                </Text>
              </View>
              <StatusBadge label={pub.status} tone="info" />
            </Pressable>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  walletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: radius.full,
    ...shadows.card,
  },
  heroCard: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    ...shadows.floating,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sparkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(94,72,255,0.28)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  sparkBadgeText: {
    color: '#E5E0FF',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  heroLiveCount: {
    color: '#A1A0AA',
    fontSize: 12,
    fontWeight: '500',
  },
  promptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.full,
    paddingLeft: spacing.md,
    paddingRight: 6,
    paddingVertical: 6,
    gap: spacing.sm,
  },
  promptInput: {
    flex: 1,
    color: '#FAF9F6',
    fontSize: 14,
    paddingVertical: 6,
  },
  promptGoBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studioShortcuts: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  shortcutPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  shortcutText: {
    color: '#FAF9F6',
    fontSize: 12,
    fontWeight: '600',
  },
  horizontalList: {
    gap: spacing.md,
    paddingRight: spacing.lg,
  },
  visualCard: {
    width: 248,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  visualCardMedia: {
    width: '100%',
    height: 138,
    position: 'relative',
  },
  visualCardBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
  },
  visualCardBody: {
    padding: spacing.md,
    gap: 4,
  },
  fillImg: { width: '100%', height: '100%' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowGapSm: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  channelPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  channelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  attentionBox: {
    padding: spacing.md,
    borderRadius: radius.md,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  scheduleThumb: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
  },
});
