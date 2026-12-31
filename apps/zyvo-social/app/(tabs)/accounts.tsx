import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  ExternalLink,
  Link2,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Unlink,
} from 'lucide-react-native';
import {
  PLATFORM_META,
  type ConnectionAssistantResponse,
  type ConnectionStatus,
  type SocialPlatform,
} from '@zyvo/social-contracts';
import { ApiError } from '../../src/api/client';
import { Button, Card, Chip, Input, PageHeader, Screen, StateView, StatusBadge } from '../../src/components/ui';
import { getDictionary } from '../../src/i18n/translations';
import { apiClient, useAuthStore } from '../../src/store/authStore';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

type AccountsTab = 'overview' | 'relationships' | 'assistant';

const PLATFORM_MARKS: Record<SocialPlatform, string> = {
  google_business_profile: 'G',
  facebook_page: 'f',
  instagram_professional: 'IG',
  tiktok: '♪',
};

function statusTone(status: ConnectionStatus) {
  switch (status) {
    case 'publishing_enabled':
      return 'success' as const;
    case 'connected':
      return 'info' as const;
    case 'pending_approval':
    case 'authorization_required':
      return 'warning' as const;
    case 'expired':
    case 'error':
      return 'danger' as const;
  }
}

export default function SocialAccountsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; platform?: string; oauth?: string; connected_count?: string; message?: string }>();
  const queryClient = useQueryClient();
  const language = useAuthStore((s) => s.language);
  const { colors, isDark } = useTheme();
  const t = getDictionary(language);
  const pt = language === 'pt';

  const [activeTab, setActiveTab] = useState<AccountsTab>(
    params.tab === 'relationships' || params.tab === 'assistant' ? params.tab : 'overview'
  );
  const [platformFilter, setPlatformFilter] = useState<SocialPlatform | 'all'>(
    params.platform && params.platform in PLATFORM_META ? (params.platform as SocialPlatform) : 'all'
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantReply, setAssistantReply] = useState<ConnectionAssistantResponse | null>(null);

  useEffect(() => {
    if (params.tab === 'overview' || params.tab === 'relationships' || params.tab === 'assistant') {
      setActiveTab(params.tab);
    }
    if (params.platform && params.platform in PLATFORM_META) {
      setPlatformFilter(params.platform as SocialPlatform);
    }
    if (params.oauth === 'success') {
      const zeroConnected = params.connected_count === '0';
      setFeedback(
        zeroConnected && params.message
          ? params.message
          : pt
            ? 'Conta social conectada com sucesso.'
            : 'Social account connected successfully.'
      );
      void queryClient.invalidateQueries({ queryKey: ['social-accounts'] });
      void queryClient.invalidateQueries({ queryKey: ['social-accounts-relationships'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    } else if (params.oauth === 'error') {
      setFeedback(params.message || (pt ? 'Não foi possível concluir a ligação.' : 'Could not complete social connection.'));
    }
  }, [params.tab, params.platform, params.oauth, params.connected_count, params.message]);

  const accountsQuery = useQuery({
    queryKey: ['social-accounts'],
    queryFn: () => apiClient.getAccounts(),
  });

  const relQuery = useQuery({
    queryKey: ['social-accounts-relationships'],
    queryFn: () => apiClient.getAccountRelationships(),
    enabled: activeTab === 'relationships',
  });

  const syncMutation = useMutation({
    mutationFn: () => apiClient.syncExistingAccounts(),
    onSuccess: () => {
      setFeedback(pt ? 'Descoberta de contas atualizada com sucesso.' : 'Account discovery refreshed.');
      void queryClient.invalidateQueries({ queryKey: ['social-accounts'] });
      void queryClient.invalidateQueries({ queryKey: ['social-accounts-relationships'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err) => setFeedback((err as Error).message),
  });

  const refreshOneMutation = useMutation({
    mutationFn: (accountId: number) => apiClient.refreshAccount(accountId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social-accounts'] });
      void queryClient.invalidateQueries({ queryKey: ['social-accounts-relationships'] });
    },
    onError: (err) => setFeedback((err as Error).message),
  });

  const connectMutation = useMutation({
    mutationFn: async (platform: SocialPlatform) => {
      const appRedirectUri = Linking.createURL('/accounts');
      const res = await apiClient.startOAuth(platform, appRedirectUri);
      if (!res.configured || !res.authorization_url) {
        throw new Error(res.message || t.accounts.notConfigured);
      }
      const returnUrl = res.app_return_url || appRedirectUri;
      const authResult = await WebBrowser.openAuthSessionAsync(res.authorization_url, returnUrl);
      if (authResult.type === 'success' && authResult.url) {
        const parsed = Linking.parse(authResult.url);
        const oauthStatus = typeof parsed.queryParams?.oauth === 'string' ? parsed.queryParams.oauth : undefined;
        const oauthMsg = typeof parsed.queryParams?.message === 'string' ? parsed.queryParams.message : undefined;
        const connectedCount = typeof parsed.queryParams?.connected_count === 'string' ? parsed.queryParams.connected_count : undefined;
        if (oauthStatus === 'error') {
          throw new Error(oauthMsg || (pt ? 'Não foi possível concluir a ligação.' : 'Could not complete social connection.'));
        }
        return { res, oauthStatus, oauthMsg, connectedCount };
      }
      return { res, oauthStatus: undefined, oauthMsg: undefined, connectedCount: undefined };
    },
    onSuccess: (payload) => {
      setFeedback(
        payload.oauthStatus === 'success'
          ? payload.connectedCount === '0' && payload.oauthMsg
            ? payload.oauthMsg
            : pt
              ? 'Conta social conectada com sucesso.'
              : 'Social account connected successfully.'
          : null
      );
      void queryClient.invalidateQueries({ queryKey: ['social-accounts'] });
      void queryClient.invalidateQueries({ queryKey: ['social-accounts-relationships'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err) => {
      setFeedback(err instanceof ApiError ? err.message : (err as Error).message);
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: (accountId: number) => apiClient.disconnectAccount(accountId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['social-accounts'] });
      void queryClient.invalidateQueries({ queryKey: ['social-accounts-relationships'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
  });

  const assistantMutation = useMutation({
    mutationFn: (msg: string) => apiClient.askConnectionAssistant(msg, language),
    onSuccess: (res) => {
      setAssistantReply(res);
    },
    onError: (err) => setFeedback((err as Error).message),
  });

  useEffect(() => {
    if (activeTab === 'assistant' && !assistantReply && !assistantMutation.isPending) {
      assistantMutation.mutate(
        pt ? 'Quero ligar o meu Instagram à minha página Facebook.' : 'How do I link my Instagram to my Facebook Page?'
      );
    }
  }, [activeTab]);

  if (accountsQuery.isLoading) {
    return (
      <Screen>
        <PageHeader title={t.accounts.title} onBack={() => router.back()} />
        <StateView kind="loading" message={t.common.loading} />
      </Screen>
    );
  }

  if (accountsQuery.isError || !accountsQuery.data) {
    return (
      <Screen>
        <PageHeader title={t.accounts.title} onBack={() => router.back()} />
        <StateView
          kind="error"
          title={t.common.errorTitle}
          message={(accountsQuery.error as Error | undefined)?.message}
          actionLabel={t.common.retry}
          onAction={() => void accountsQuery.refetch()}
        />
      </Screen>
    );
  }

  const allAccounts = accountsQuery.data.accounts;
  const eligibleCount = allAccounts.filter((a) => a.publishing_enabled && a.connection_status === 'publishing_enabled').length;
  const visiblePlatforms = accountsQuery.data.platforms.filter(
    (p) => platformFilter === 'all' || p.platform === platformFilter
  );

  return (
    <Screen
      refreshing={accountsQuery.isRefetching || relQuery.isRefetching || syncMutation.isPending}
      onRefresh={() => {
        void accountsQuery.refetch();
        if (activeTab === 'relationships') void relQuery.refetch();
      }}
    >
      <PageHeader
        title={pt ? 'Contas Sociais' : 'Social Accounts'}
        subtitle={
          pt
            ? `${allAccounts.length} destinos ligados · ${eligibleCount} prontos para publicar`
            : `${allAccounts.length} connected destinations · ${eligibleCount} ready to publish`
        }
        onBack={() => router.back()}
        right={
          <Pressable
            onPress={() => syncMutation.mutate()}
            style={[styles.syncIconBtn, { backgroundColor: colors.surface }]}
          >
            <RefreshCw size={17} color={colors.accent} />
          </Pressable>
        }
      />

      {/* 3-Tab Segmented Switcher: Overview | FB + IG Linking | AI Connection Assistant */}
      <View style={[styles.segmentBar, { backgroundColor: colors.surfaceSubtle }]}>
        {(
          [
            ['overview', pt ? 'Contas' : 'Accounts'],
            ['relationships', pt ? 'FB + IG' : 'FB + IG'],
            ['assistant', pt ? 'Assistente IA' : 'AI Guide'],
          ] as Array<[AccountsTab, string]>
        ).map(([key, label]) => {
          const active = activeTab === key;
          return (
            <Pressable
              key={key}
              onPress={() => setActiveTab(key)}
              style={[
                styles.segmentItem,
                active && { backgroundColor: isDark ? colors.surfaceElevated : colors.surface },
              ]}
            >
              <Text
                style={[
                  typography.caption,
                  {
                    color: active ? colors.textPrimary : colors.textSecondary,
                    fontWeight: active ? '700' : '600',
                  },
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

      {/* TAB 1: MULTI-ACCOUNT OVERVIEW */}
      {activeTab === 'overview' && (
        <View style={{ gap: 14, paddingBottom: 92 }}>
          <View style={styles.filterRow}>
            <Chip label={pt ? 'Todas' : 'All'} selected={platformFilter === 'all'} onPress={() => setPlatformFilter('all')} />
            {(Object.keys(PLATFORM_META) as SocialPlatform[]).map((p) => (
              <Chip
                key={p}
                label={PLATFORM_META[p].shortLabel}
                selected={platformFilter === p}
                onPress={() => setPlatformFilter(p)}
              />
            ))}
          </View>

          {visiblePlatforms.map((item) => {
            const meta = PLATFORM_META[item.platform];
            return (
              <Card key={item.platform} style={{ gap: 12 }}>
                <View style={styles.headerRow}>
                  <View style={[styles.platBadge, { backgroundColor: meta.accentColor }]}>
                    <Text style={styles.platMark}>{PLATFORM_MARKS[item.platform]}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.h2, { color: colors.textPrimary }]}>{meta.label}</Text>
                    <Text style={[typography.micro, { color: colors.textMuted }]}>
                      {item.connected_count} {pt ? 'conta(s)' : 'account(s)'} · {item.publishing_enabled_count}{' '}
                      {pt ? 'ativa(s)' : 'publishable'}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => connectMutation.mutate(item.platform)}
                    style={[styles.addMiniBtn, { backgroundColor: colors.surfaceSubtle }]}
                  >
                    <Plus size={14} color={colors.textPrimary} />
                    <Text style={[typography.micro, { color: colors.textPrimary }]}>
                      {pt ? 'Adicionar' : 'Add'}
                    </Text>
                  </Pressable>
                </View>

                {item.accounts.length === 0 ? (
                  <Text style={[typography.caption, { color: colors.textMuted }]}>{t.accounts.noAccounts}</Text>
                ) : (
                  item.accounts.map((acc) => (
                    <View key={acc.id} style={[styles.accountBox, { backgroundColor: colors.surfaceSubtle }]}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={styles.accTitleRow}>
                          <Text style={[typography.h3, { color: colors.textPrimary, flexShrink: 1 }]} numberOfLines={1}>
                            {acc.account_name ?? acc.external_account_id}
                          </Text>
                          {acc.publishing_enabled ? (
                            <ShieldCheck size={15} color={colors.success} />
                          ) : (
                            <AlertCircle size={15} color={colors.warning} />
                          )}
                        </View>
                        {acc.account_handle ? (
                          <Text style={[typography.caption, { color: colors.textSecondary }]}>{acc.account_handle}</Text>
                        ) : null}
                        <View style={styles.accMetaRow}>
                          <StatusBadge
                            label={t.accounts.statuses[acc.connection_status]}
                            tone={statusTone(acc.connection_status)}
                          />
                        </View>
                        {acc.last_error ? (
                          <Text style={[typography.micro, { color: colors.danger, marginTop: 2 }]}>{acc.last_error}</Text>
                        ) : null}
                      </View>
                      <View style={styles.accActions}>
                        <Pressable
                          onPress={() => refreshOneMutation.mutate(acc.id)}
                          style={[styles.smallIconBtn, { backgroundColor: colors.surface }]}
                        >
                          <RefreshCw size={13} color={colors.textPrimary} />
                        </Pressable>
                        <Pressable
                          onPress={() => disconnectMutation.mutate(acc.id)}
                          style={[styles.smallIconBtn, { backgroundColor: colors.surface }]}
                        >
                          <Unlink size={13} color={colors.danger} />
                        </Pressable>
                      </View>
                    </View>
                  ))
                )}
              </Card>
            );
          })}
        </View>
      )}

      {/* TAB 2: FACEBOOK PAGE <-> INSTAGRAM PROFESSIONAL RELATIONSHIP VIEW */}
      {activeTab === 'relationships' && (
        <View style={{ gap: 14, paddingBottom: 92 }}>
          <View style={[styles.darkBanner, { backgroundColor: colors.navy }]}>
            <View style={styles.sparkRow}>
              <Link2 size={14} color="#C4BAFF" />
              <Text style={styles.sparkLabel}>
                {pt ? 'MAPA DE LIGAÇÕES META (FB ↔ IG)' : 'META RELATIONSHIP MAP (FB ↔ IG)'}
              </Text>
            </View>
            <Text style={[typography.h2, { color: '#FAF9F6', marginTop: 8 }]}>
              {pt ? 'Páginas Facebook e Instagram Profissional' : 'Facebook Pages & Instagram Professional'}
            </Text>
            <Text style={[typography.caption, { color: '#B8B7C2', marginTop: 4 }]}>
              {pt
                ? 'Validamos as permissões de publicação de forma independente para Facebook e Instagram.'
                : 'Publishing permissions are verified independently for each Facebook Page and Instagram account.'}
            </Text>
          </View>

          {(relQuery.data?.meta_relationships ?? []).map((pair, idx) => (
            <Card key={pair.facebook_page.id || idx} style={{ gap: 12 }}>
              <View style={styles.relHeaderRow}>
                <StatusBadge
                  label={
                    pair.relationship_status === 'linked'
                      ? pt
                        ? 'LIGADOS'
                        : 'LINKED'
                      : pt
                        ? 'SEM INSTAGRAM LIGADO'
                        : 'NO INSTAGRAM LINKED'
                  }
                  tone={pair.relationship_status === 'linked' ? 'success' : 'warning'}
                />
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  ID: {pair.facebook_page.external_account_id}
                </Text>
              </View>

              {/* Facebook Page Box */}
              <View style={[styles.relNode, { backgroundColor: colors.surfaceSubtle }]}>
                <View style={[styles.platBadgeSm, { backgroundColor: '#1877F2' }]}>
                  <Text style={styles.platMarkSm}>f</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>{pair.facebook_page.account_name}</Text>
                  <Text style={[typography.micro, { color: colors.textSecondary }]}>
                    {pair.facebook_publishable
                      ? pt
                        ? 'Facebook: Publicação ativa'
                        : 'Facebook: Publishing enabled'
                      : pt
                        ? 'Facebook: Requer permissão'
                        : 'Facebook: Permission required'}
                  </Text>
                </View>
                {pair.facebook_publishable ? (
                  <CheckCircle2 size={17} color={colors.success} />
                ) : (
                  <AlertCircle size={17} color={colors.warning} />
                )}
              </View>

              {/* Linked Instagram Box OR Guided Linking Assistant */}
              {pair.instagram_account ? (
                <View style={[styles.relNode, { backgroundColor: colors.surfaceSubtle }]}>
                  <View style={[styles.platBadgeSm, { backgroundColor: '#E1306C' }]}>
                    <Text style={styles.platMarkSm}>IG</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>
                      {pair.instagram_account.account_name}
                    </Text>
                    <Text style={[typography.micro, { color: colors.textSecondary }]}>
                      {pair.instagram_account.account_handle} ·{' '}
                      {pair.instagram_publishable
                        ? pt
                          ? 'Instagram: Publicação ativa'
                          : 'Instagram: Publishing enabled'
                        : pt
                          ? 'Instagram: Permissões pendentes'
                          : 'Instagram: Permissions pending'}
                    </Text>
                  </View>
                  {pair.instagram_publishable ? (
                    <CheckCircle2 size={17} color={colors.success} />
                  ) : (
                    <AlertCircle size={17} color={colors.warning} />
                  )}
                </View>
              ) : (
                <View style={[styles.guideBox, { backgroundColor: colors.warningBg }]}>
                  <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 13.5 }]}>
                    {pt ? 'Como ligar o Instagram a esta Página:' : 'How to link Instagram to this Page:'}
                  </Text>
                  {(pair.linking_guide ?? []).slice(0, 3).map((stepText, i) => (
                    <Text key={i} style={[typography.caption, { color: colors.textSecondary }]}>
                      {i + 1}. {stepText}
                    </Text>
                  ))}
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                    <View style={{ flex: 1 }}>
                      <Button
                        label={pt ? 'Abrir Meta' : 'Open Meta'}
                        size="sm"
                        variant="primary"
                        icon={<ExternalLink size={13} color={isDark ? '#121216' : '#FFFFFF'} />}
                        onPress={() =>
                          void WebBrowser.openBrowserAsync('https://business.facebook.com/settings/instagram-account')
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button
                        label={pt ? 'Atualizar' : 'Refresh'}
                        size="sm"
                        variant="secondary"
                        icon={<RefreshCw size={13} color={colors.textPrimary} />}
                        onPress={() => syncMutation.mutate()}
                      />
                    </View>
                  </View>
                </View>
              )}
            </Card>
          ))}

          {(relQuery.data?.unmatched_instagram ?? []).map((item, idx) => (
            <Card key={item.instagram_account.id || idx} style={{ gap: 10, borderColor: colors.warning, borderWidth: 1 }}>
              <View style={styles.relHeaderRow}>
                <StatusBadge label={pt ? 'INSTAGRAM SEM PÁGINA AUTORIZADA' : 'UNLINKED INSTAGRAM'} tone="warning" />
              </View>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {item.instagram_account.account_name} ({item.instagram_account.account_handle})
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>{item.reason}</Text>
            </Card>
          ))}
        </View>
      )}

      {/* TAB 3: AI CONNECTION ASSISTANT */}
      {activeTab === 'assistant' && (
        <View style={{ gap: 14, paddingBottom: 92 }}>
          <View style={[styles.darkBanner, { backgroundColor: colors.navy }]}>
            <View style={styles.sparkRow}>
              <Bot size={14} color="#C4BAFF" />
              <Text style={styles.sparkLabel}>{pt ? 'ASSISTENTE IA DE CONEXÕES' : 'AI CONNECTION ASSISTANT'}</Text>
            </View>
            <Text style={[typography.h2, { color: '#FAF9F6', marginTop: 8 }]}>
              {pt ? 'Como posso ajudar a ligar as tuas contas?' : 'How can I help connect your accounts?'}
            </Text>
          </View>

          <View style={styles.filterRow}>
            {(pt
              ? [
                  'Quero ligar o meu Instagram à minha página Facebook.',
                  'Tenho duas lojas no Google Maps.',
                  'Porque não consigo publicar nesta conta?',
                ]
              : [
                  'Link my Instagram to my Facebook Page',
                  'I have two Google Business locations',
                  'Why cannot I publish to this account?',
                ]
            ).map((q) => (
              <Chip
                key={q}
                label={q}
                selected={assistantInput === q}
                onPress={() => {
                  setAssistantInput(q);
                  assistantMutation.mutate(q);
                }}
              />
            ))}
          </View>

          <Card style={{ gap: 10 }}>
            <Input
              placeholder={pt ? 'Escreve a tua dúvida sobre contas sociais...' : 'Ask about your social accounts...'}
              value={assistantInput}
              onChangeText={setAssistantInput}
            />
            <Button
              label={pt ? 'Perguntar ao Assistente IA' : 'Ask AI Assistant'}
              variant="spark"
              size="sm"
              loading={assistantMutation.isPending}
              icon={<Send size={14} color="#FFFFFF" />}
              onPress={() => {
                if (assistantInput.trim()) assistantMutation.mutate(assistantInput.trim());
              }}
            />
          </Card>

          {assistantReply ? (
            <Card style={{ gap: 12 }}>
              <View style={styles.relHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={16} color={colors.accent} />
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>
                    {pt ? 'Diagnóstico em tempo real' : 'Live diagnosis'}
                  </Text>
                </View>
                <StatusBadge label="ZYVO IA" tone="accent" />
              </View>
              <Text style={[typography.body, { color: colors.textPrimary, lineHeight: 22 }]}>
                {assistantReply.reply}
              </Text>

              {assistantReply.guided_steps && assistantReply.guided_steps.length > 0 ? (
                <View style={[styles.guideBox, { backgroundColor: colors.surfaceSubtle }]}>
                  {assistantReply.guided_steps.map((s, idx) => (
                    <Text key={idx} style={[typography.caption, { color: colors.textSecondary }]}>
                      {idx + 1}. {s}
                    </Text>
                  ))}
                </View>
              ) : null}

              {assistantReply.diagnostics && assistantReply.diagnostics.length > 0 ? (
                <View style={{ gap: 8 }}>
                  {assistantReply.diagnostics.map((d) => (
                    <View key={d.id} style={[styles.relNode, { backgroundColor: colors.dangerBg }]}>
                      <AlertCircle size={16} color={colors.danger} />
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 13.5 }]}>
                          {d.account_name}
                        </Text>
                        <Text style={[typography.micro, { color: colors.danger }]}>{d.reason}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}

              {assistantReply.official_url ? (
                <Button
                  label={pt ? 'Abrir página oficial' : 'Open official settings'}
                  variant="primary"
                  size="sm"
                  icon={<ExternalLink size={14} color={isDark ? '#121216' : '#FFFFFF'} />}
                  onPress={() => void WebBrowser.openBrowserAsync(assistantReply.official_url!)}
                />
              ) : null}
            </Card>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  syncIconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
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
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  platBadge: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platMark: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  platBadgeSm: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platMarkSm: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  addMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  accountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  accTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  accActions: {
    flexDirection: 'row',
    gap: 6,
  },
  smallIconBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkBanner: {
    borderRadius: 24,
    padding: 20,
  },
  sparkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sparkLabel: {
    color: '#D5CEFF',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  relHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  relNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
  },
  guideBox: {
    padding: 12,
    borderRadius: radius.md,
    gap: 6,
  },
});
