import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Check,
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react-native';
import {
  PLATFORM_META,
  type AutopilotAutomationLevel,
  type SocialPlatform,
} from '@zyvo/social-contracts';
import { formatFriendlyDate } from '../src/components/OnboardingUI';
import { Button, Card, Chip, PageHeader, Screen, StateView, StatusBadge } from '../src/components/ui';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';

const PLATFORMS: SocialPlatform[] = [
  'instagram_professional',
  'facebook_page',
  'google_business_profile',
  'tiktok',
];

type AutopilotTab = 'settings' | 'approvals' | 'runs';

const LEVELS: Array<{
  id: AutopilotAutomationLevel;
  pt: string;
  en: string;
  descPt: string;
  descEn: string;
}> = [
  {
    id: 'assisted',
    pt: '1. Tu aprovas tudo',
    en: '1. You approve everything',
    descPt: 'A IA escreve e prepara os rascunhos. Nada é publicado sem a tua revisão.',
    descEn: 'AI prepares drafts for you. Nothing is published without your review.',
  },
  {
    id: 'semi_automatic',
    pt: '2. Aprovação em 1 toque (Recomendado)',
    en: '2. 1-Tap Approval (Recommended)',
    descPt: 'A IA cria, escolhe imagens e sugere horários. Só precisas tocar em Aprovar.',
    descEn: 'AI creates, selects visuals, and schedules. Just tap Approve.',
  },
  {
    id: 'full_autopilot',
    pt: '3. 100% Automático',
    en: '3. 100% Automatic',
    descPt: 'A IA cria, adapta e publica sozinha nos teus canais autorizados.',
    descEn: 'AI creates, adapts, and publishes automatically to your connected channels.',
  },
];

export default function AutopilotScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const queryClient = useQueryClient();
  const language = useAuthStore((s) => s.language);
  const { colors, isDark } = useTheme();
  const pt = language === 'pt';

  const [tab, setTab] = useState<AutopilotTab>(
    params.tab === 'approvals' || params.tab === 'runs' ? params.tab : 'settings'
  );
  const [enabled, setEnabled] = useState(true);
  const [paused, setPaused] = useState(false);
  const [level, setLevel] = useState<AutopilotAutomationLevel>('semi_automatic');
  const [postsPerWeek, setPostsPerWeek] = useState(3);
  const [targetPlatforms, setTargetPlatforms] = useState<SocialPlatform[]>([
    'instagram_professional',
    'facebook_page',
    'google_business_profile',
  ]);
  const [preferredFormats, setPreferredFormats] = useState<string[]>(['post', 'carousel', 'story', 'reel']);
  const [useLibraryAssets, setUseLibraryAssets] = useState(true);
  const [avoidRepeats, setAvoidRepeats] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (params.tab === 'settings' || params.tab === 'approvals' || params.tab === 'runs') {
      setTab(params.tab);
    }
  }, [params.tab]);

  const query = useQuery({
    queryKey: ['social-autopilot'],
    queryFn: () => apiClient.getAutopilot(),
  });

  const runsQuery = useQuery({
    queryKey: ['social-autopilot-runs'],
    queryFn: () => apiClient.getAutopilotRuns(),
    enabled: tab !== 'settings',
  });

  useEffect(() => {
    const d = query.data?.data as (Record<string, unknown> | undefined);
    if (!d) return;
    setEnabled(Boolean(d.enabled));
    setPaused(Boolean(d.paused));
    if (d.posts_per_week) setPostsPerWeek(Number(d.posts_per_week));
    if (Array.isArray(d.target_platforms)) setTargetPlatforms(d.target_platforms as SocialPlatform[]);
    if (d.automation_level === 'assisted' || d.automation_level === 'semi_automatic' || d.automation_level === 'full_autopilot') {
      setLevel(d.automation_level);
    }
  }, [query.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiClient.updateAutopilot({
        enabled,
        posts_per_week: postsPerWeek,
        target_platforms: targetPlatforms,
        priority_product_ids: [],
        languages: [language],
        tone_of_voice: 'friendly',
        content_categories: ['product_spotlight', 'educational', 'offer'],
        preferred_times: ['09:00', '13:00', '18:00'],
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        approval_mode: level === 'full_autopilot' ? 'auto_publish_when_authorized' : 'manual_approval',
      }),
    onSuccess: () => {
      setFeedback(pt ? 'Configurações do Autopilot guardadas.' : 'Autopilot settings saved.');
      void queryClient.invalidateQueries({ queryKey: ['social-autopilot'] });
    },
    onError: (err) => setFeedback((err as Error).message),
  });

  const togglePauseMutation = useMutation({
    mutationFn: () => (paused ? apiClient.resumeAutopilot() : apiClient.pauseAutopilot()),
    onSuccess: () => {
      setPaused((p) => !p);
      setFeedback(paused ? (pt ? 'Autopilot retomado.' : 'Autopilot resumed.') : pt ? 'Autopilot pausado imediatamente.' : 'Autopilot paused immediately.');
      void queryClient.invalidateQueries({ queryKey: ['social-autopilot'] });
    },
  });

  if (query.isLoading) {
    return (
      <Screen>
        <PageHeader title="AI Autopilot" onBack={() => router.back()} />
        <StateView kind="loading" message={pt ? 'A carregar...' : 'Loading...'} />
      </Screen>
    );
  }

  const runs = runsQuery.data?.data ?? [];

  return (
    <Screen>
      <PageHeader
        title="AI Autopilot"
        subtitle={
          paused
            ? pt
              ? 'Pausado · Nenhuma publicação automática ativa'
              : 'Paused · No automatic publishing active'
            : pt
              ? 'Motor autónomo de criação, média e agendamento'
              : 'Autonomous creation, media selection & scheduling'
        }
        onBack={() => router.back()}
        right={
          <Pressable
            onPress={() => togglePauseMutation.mutate()}
            style={[
              styles.pausePill,
              { backgroundColor: paused ? colors.successBg : colors.warningBg },
            ]}
          >
            {paused ? <PlayCircle size={15} color={colors.success} /> : <PauseCircle size={15} color={colors.warning} />}
            <Text style={[typography.micro, { color: paused ? colors.success : colors.warning }]}>
              {paused ? (pt ? 'Retomar' : 'Resume') : pt ? 'Pausar' : 'Pause'}
            </Text>
          </Pressable>
        }
      />

      {/* 3-Tab Switcher */}
      <View style={[styles.segmentBar, { backgroundColor: colors.surfaceSubtle }]}>
        {(
          [
            ['settings', pt ? 'Configuração' : 'Settings'],
            ['approvals', pt ? 'Aprovações' : 'Approvals'],
            ['runs', pt ? 'Histórico' : 'History'],
          ] as Array<[AutopilotTab, string]>
        ).map(([k, lbl]) => {
          const active = tab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              style={[styles.segmentItem, active && { backgroundColor: isDark ? colors.surfaceElevated : colors.surface }]}
            >
              <Text
                style={[
                  typography.caption,
                  { color: active ? colors.textPrimary : colors.textSecondary, fontWeight: active ? '700' : '600' },
                ]}
              >
                {lbl}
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

      {/* TAB 1: 3-TIER AUTOPILOT SETTINGS */}
      {tab === 'settings' && (
        <View style={{ gap: 14 }}>
          <Card style={{ gap: 10 }}>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>
              {pt ? 'Nível de Automação' : 'Automation Level'}
            </Text>
            {LEVELS.map((item) => {
              const selected = level === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setLevel(item.id)}
                  style={[
                    styles.levelCard,
                    {
                      backgroundColor: selected ? (isDark ? 'rgba(123,105,255,0.16)' : '#F5F3FF') : colors.surfaceSubtle,
                      borderColor: selected ? colors.accent : 'transparent',
                      borderWidth: 1.5,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>{pt ? item.pt : item.en}</Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                      {pt ? item.descPt : item.descEn}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.checkDot,
                      {
                        backgroundColor: selected ? colors.accent : 'transparent',
                        borderColor: selected ? colors.accent : colors.borderStrong,
                      },
                    ]}
                  >
                    {selected ? <Check size={13} color="#FFFFFF" strokeWidth={3} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </Card>

          <Card style={{ gap: 12 }}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {pt ? 'Preferências de Média & Formatos' : 'Media & Format Preferences'}
            </Text>
            <View style={styles.chipWrap}>
              <Chip
                label={pt ? 'Usar biblioteca aprovada' : 'Use approved library'}
                selected={useLibraryAssets}
                onPress={() => setUseLibraryAssets((v) => !v)}
              />
              <Chip
                label={pt ? 'Evitar visuais repetidos' : 'Avoid repeated visuals'}
                selected={avoidRepeats}
                onPress={() => setAvoidRepeats((v) => !v)}
              />
            </View>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {pt ? 'Formatos permitidos' : 'Allowed formats'}
            </Text>
            <View style={styles.chipWrap}>
              {(
                [
                  ['post', 'Post'],
                  ['carousel', pt ? 'Carrossel' : 'Carousel'],
                  ['story', 'Story'],
                  ['reel', 'Reel'],
                ] as const
              ).map(([f, lbl]) => (
                <Chip
                  key={f}
                  label={lbl}
                  selected={preferredFormats.includes(f)}
                  onPress={() =>
                    setPreferredFormats((prev) =>
                      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
                    )
                  }
                />
              ))}
            </View>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {pt ? 'Frequência semanal' : 'Weekly cadence'}
            </Text>
            <View style={styles.chipWrap}>
              {[3, 5, 7, 14].map((n) => (
                <Chip
                  key={n}
                  label={n === 7 ? (pt ? 'Diário (7/sem)' : 'Daily (7/wk)') : `${n}x / ${pt ? 'sem' : 'wk'}`}
                  selected={postsPerWeek === n}
                  onPress={() => setPostsPerWeek(n)}
                />
              ))}
            </View>
            <View style={styles.chipWrap}>
              {PLATFORMS.map((p) => (
                <Chip
                  key={p}
                  label={PLATFORM_META[p].shortLabel}
                  selected={targetPlatforms.includes(p)}
                  onPress={() =>
                    setTargetPlatforms((prev) =>
                      prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]
                    )
                  }
                />
              ))}
            </View>
          </Card>

          <Button
            label={pt ? 'Guardar Estratégia Autopilot' : 'Save Autopilot Strategy'}
            variant="spark"
            loading={saveMutation.isPending}
            icon={<Zap size={16} color="#FFFFFF" />}
            onPress={() => saveMutation.mutate()}
          />
        </View>
      )}

      {/* TAB 2: APPROVAL WORKFLOW QUEUE */}
      {tab === 'approvals' && (
        <View style={{ gap: 14 }}>
          <View style={[styles.darkBanner, { backgroundColor: colors.navy }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={14} color="#C4BAFF" />
              <Text style={styles.sparkLabel}>{pt ? 'FILA DE APROVAÇÃO & SEGURANÇA DE MARCA' : 'APPROVAL QUEUE & BRAND SAFETY'}</Text>
            </View>
            <Text style={[typography.h2, { color: '#FAF9F6', marginTop: 8 }]}>
              {pt ? 'Rever antes de publicar' : 'Review before publishing'}
            </Text>
          </View>

          <Card style={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <StatusBadge label={pt ? 'AGUARDA APROVAÇÃO' : 'PENDING APPROVAL'} tone="warning" />
              <StatusBadge label="BRAND SAFE ✓" tone="success" />
            </View>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>
              Weekend Espresso Special — 15% Off
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {pt
                ? 'Média selecionada da biblioteca: espresso_campaign_studio.jpg (1/3 usos) · Destinos: Facebook (2), Instagram (1), Google (2) · Terça 10:00'
                : 'Library asset: espresso_campaign_studio.jpg (1/3 uses) · Targets: Facebook (2), Instagram (1), Google (2) · Tue 10:00'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button
                  label={pt ? 'Aprovar e Agendar' : 'Approve & Schedule'}
                  variant="spark"
                  size="sm"
                  icon={<CheckCircle2 size={14} color="#FFFFFF" />}
                  onPress={() => setFeedback(pt ? 'Publicação aprovada e agendada.' : 'Approved and scheduled.')}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label={pt ? 'Editar' : 'Edit'}
                  variant="secondary"
                  size="sm"
                  onPress={() => router.push('/editor?id=101')}
                />
              </View>
            </View>
          </Card>
        </View>
      )}

      {/* TAB 3: AUDIT LOG OF AUTOPILOT DECISIONS */}
      {tab === 'runs' && (
        <View style={{ gap: 12 }}>
          {runs.length === 0 ? (
            <StateView
              kind="empty"
              title={pt ? 'Sem execuções registadas' : 'No runs recorded yet'}
              message={pt ? 'As decisões do Autopilot e verificações de segurança aparecerão aqui.' : 'Autopilot decisions and brand safety logs will appear here.'}
            />
          ) : (
            runs.map((run) => (
              <Card key={run.id} style={{ gap: 6 }}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={15} color={colors.accent} />
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>
                      {run.automation_level.replace('_', ' ').toUpperCase()}
                    </Text>
                  </View>
                  <StatusBadge
                    label={run.decision}
                    tone={
                      run.decision === 'auto_published'
                        ? 'success'
                        : run.decision === 'blocked_safety' || run.decision === 'failed'
                          ? 'danger'
                          : 'accent'
                    }
                  />
                </View>
                {run.notes ? <Text style={[typography.caption, { color: colors.textSecondary }]}>{run.notes}</Text> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Clock size={12} color={colors.textMuted} />
                  <Text style={[typography.micro, { color: colors.textMuted }]}>
                    {formatFriendlyDate(run.created_at, language)}
                  </Text>
                </View>
              </Card>
            ))
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pausePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  segmentBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.full,
    marginBottom: spacing.md,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radius.full,
    alignItems: 'center',
  },
  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.md,
  },
  checkDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
