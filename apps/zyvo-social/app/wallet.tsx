import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, ExternalLink, Wallet } from 'lucide-react-native';
import { formatFriendlyDate } from '../src/components/OnboardingUI';
import { Button, Card, PageHeader, RefreshIconButton, Screen, SectionTitle, StateView, StatusBadge } from '../src/components/ui';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { formatCreditsCompact, formatWalletStatus } from '../src/utils/formatters';
import { openTokenizedWalletTopup } from '../src/utils/walletTopup';

function formatAmount(amount: number, currency: string, language: 'pt' | 'en' | 'fr' | 'es'): string {
  return formatCreditsCompact(amount, currency, language);
}

export default function WalletScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ topup?: string; reason?: string; message?: string }>();
  const queryClient = useQueryClient();
  const language = useAuthStore((s) => s.language);
  const { colors } = useTheme();
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning' | 'danger'; text: string } | null>(null);

  const walletQuery = useQuery({
    queryKey: ['social-wallet'],
    queryFn: () => apiClient.getWallet(),
  });

  useEffect(() => {
    if (params.topup === 'success') {
      setFeedback({
        tone: 'success',
        text:
          language === 'pt'
            ? 'Créditos IA carregados com sucesso na tua conta!'
            : 'AI credits added to your account!',
      });
      void queryClient.invalidateQueries({ queryKey: ['social-wallet'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    } else if (params.topup === 'pending') {
      setFeedback({
        tone: 'warning',
        text:
          language === 'pt'
            ? 'Pedido de recarga registado. Os créditos serão adicionados assim que confirmado.'
            : 'Top-up request submitted. Credits will appear once confirmed.',
      });
    } else if (params.topup === 'error') {
      setFeedback({
        tone: 'danger',
        text: params.message || (language === 'pt' ? 'Não foi possível concluir a recarga.' : 'Could not complete top-up.'),
      });
    } else if (params.reason === 'insufficient_credits') {
      setFeedback({
        tone: 'warning',
        text:
          params.message ||
          (language === 'pt'
            ? 'Os teus créditos IA acabaram. Carrega créditos abaixo para continuar a criar conteúdos.'
            : 'Your AI credits ran out. Top up credits below to continue creating content.'),
      });
    }
  }, [params.topup, params.reason, params.message]);

  const topupMutation = useMutation({
    mutationFn: () => openTokenizedWalletTopup('/wallet', language),
    onSuccess: (res) => {
      if (res.status === 'success') {
        setFeedback({
          tone: 'success',
          text:
            language === 'pt'
              ? 'Créditos IA carregados com sucesso na tua conta!'
              : 'AI credits added to your account!',
        });
      } else if (res.status === 'pending') {
        setFeedback({
          tone: 'warning',
          text:
            language === 'pt'
              ? 'Pedido de recarga registado. Os créditos serão adicionados assim que confirmado.'
              : 'Top-up request submitted. Credits will appear once confirmed.',
        });
      } else if (res.status === 'error') {
        setFeedback({
          tone: 'danger',
          text: res.message || (language === 'pt' ? 'Não foi possível concluir a recarga.' : 'Could not complete top-up.'),
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['social-wallet'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err) => {
      setFeedback({
        tone: 'danger',
        text: err instanceof Error ? err.message : 'Unable to start credit top-up.',
      });
    },
  });

  if (walletQuery.isLoading) {
    return (
      <Screen>
        <PageHeader title={language === 'pt' ? 'Carteira & Créditos' : 'Wallet & Credits'} onBack={() => router.back()} />
        <StateView kind="loading" message={language === 'pt' ? 'A carregar carteira...' : 'Loading wallet...'} />
      </Screen>
    );
  }

  if (walletQuery.isError || !walletQuery.data) {
    return (
      <Screen>
        <PageHeader title={language === 'pt' ? 'Carteira & Créditos' : 'Wallet & Credits'} onBack={() => router.back()} />
        <StateView
          kind="error"
          title={language === 'pt' ? 'Erro ao carregar carteira' : 'Unable to load wallet'}
          message={(walletQuery.error as Error | undefined)?.message}
          actionLabel={language === 'pt' ? 'Tentar novamente' : 'Retry'}
          onAction={() => void walletQuery.refetch()}
        />
      </Screen>
    );
  }

  const wallet = walletQuery.data.data;

  return (
    <Screen refreshing={walletQuery.isRefetching} onRefresh={() => void walletQuery.refetch()}>
      <PageHeader
        title={language === 'pt' ? 'Carteira & Créditos' : 'Wallet & Credits'}
        subtitle={language === 'pt' ? 'Créditos IA sincronizados com a tua conta conectada' : 'AI credits synced with your connected account'}
        onBack={() => router.back()}
        right={
          <RefreshIconButton
            refreshing={walletQuery.isRefetching}
            onPress={() => void walletQuery.refetch()}
          />
        }
      />

      {feedback ? (
        <Card
          style={{
            backgroundColor:
              feedback.tone === 'success'
                ? colors.successBg
                : feedback.tone === 'warning'
                  ? colors.warningBg
                  : colors.dangerBg,
          }}
        >
          <Text style={[typography.body, { color: colors.textPrimary }]}>{feedback.text}</Text>
        </Card>
      ) : null}

      {/* Sleek Obsidian Credit Card */}
      <View style={[styles.hero, { backgroundColor: colors.navy }]}>
        <View style={styles.heroTop}>
          <View style={styles.rowGapSm}>
            <Wallet size={16} color="#E5E0FF" />
            <Text style={styles.cardTag}>ZYVO AI CREDITS</Text>
          </View>
          <StatusBadge label={formatWalletStatus(wallet.status, language)} tone="success" />
        </View>

        <View style={{ marginVertical: spacing.xs }}>
          <Text style={[typography.caption, { color: colors.textOnDarkMuted }]}>
            {language === 'pt' ? 'Saldo Disponível' : 'Available Balance'}
          </Text>
          <Text style={styles.balance}>
            {formatAmount(wallet.available, wallet.currency, language)}
          </Text>
        </View>

        <View style={styles.subRow}>
          <View style={[styles.miniStat, { backgroundColor: colors.navyElevated }]}>
            <Text style={[typography.micro, { color: colors.textOnDarkMuted }]}>
              {language === 'pt' ? 'RESERVADO' : 'RESERVED'}
            </Text>
            <Text style={[typography.h3, { color: '#FAF9F6' }]}>
              {formatAmount(wallet.reserved, wallet.currency, language)}
            </Text>
          </View>
          <View style={[styles.miniStat, { backgroundColor: colors.navyElevated }]}>
            <Text style={[typography.micro, { color: colors.textOnDarkMuted }]}>
              {language === 'pt' ? 'CONSUMO SOCIAL' : 'SOCIAL SPENT'}
            </Text>
            <Text style={[typography.h3, { color: '#FAF9F6' }]}>
              {formatAmount(wallet.total_social_spent, wallet.currency, language)}
            </Text>
          </View>
        </View>

        <Button
          label={language === 'pt' ? 'Carregar Créditos IA' : 'Top Up AI Credits'}
          variant="spark"
          loading={topupMutation.isPending}
          icon={<ExternalLink size={15} color="#FFFFFF" />}
          onPress={() => topupMutation.mutate()}
        />
      </View>

      <Card>
        <SectionTitle
          title={language === 'pt' ? 'Utilização dos Créditos' : language === 'fr' ? 'Utilisation des Crédits' : language === 'es' ? 'Uso de Créditos' : 'Credit Usage'}
          subtitle={
            language === 'pt'
              ? 'Os teus créditos funcionam para qualquer conteúdo IA. Publicar sem IA é gratuito.'
              : 'Your credits work for any AI content type. Publishing without AI is free.'
          }
        />
        {Object.entries(wallet.pricing_table).map(([key, item]) => {
          const localizedLabel =
            language === 'pt'
              ? (
                  {
                    ai_text_generation: 'Geração de Texto IA',
                    ai_image_generation: 'Geração de Imagem IA',
                    ai_assistant: 'Assistente de Marketing IA',
                    ai_video_processing: 'Edição de Vídeo IA',
                    social_publish: 'Publicação Social',
                  }[key] ?? item.label
                )
              : item.label;
          return (
            <View key={key} style={[styles.row, { borderTopColor: colors.border }]}>
              <Text style={[typography.body, { color: colors.textPrimary, flex: 1 }]}>{localizedLabel}</Text>
              <StatusBadge
                label={
                  item.configured
                    ? formatAmount(item.cost, wallet.currency, language)
                    : language === 'pt'
                      ? 'Gratuito'
                      : 'Free'
                }
                tone={item.configured ? 'accent' : 'neutral'}
              />
            </View>
          );
        })}
      </Card>

      <Card>
        <SectionTitle title={language === 'pt' ? 'Movimentos Recentes' : 'Recent Activity'} />
        {wallet.recent_ledger.length === 0 ? (
          <Text style={[typography.body, { color: colors.textMuted }]}>
            {language === 'pt' ? 'Sem movimentos registados.' : 'No transactions yet.'}
          </Text>
        ) : (
          wallet.recent_ledger.map((entry) => {
            const isCredit = entry.amount >= 0;
            return (
              <View key={entry.id} style={[styles.row, { borderTopColor: colors.border }]}>
                <View
                  style={[
                    styles.txIcon,
                    { backgroundColor: isCredit ? colors.successBg : colors.accentSoft },
                  ]}
                >
                  {isCredit ? (
                    <ArrowDownLeft size={15} color={colors.success} />
                  ) : (
                    <ArrowUpRight size={15} color={colors.accent} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 13.5 }]} numberOfLines={1}>
                    {entry.description || entry.entry_type}
                  </Text>
                  <Text style={[typography.micro, { color: colors.textMuted }]}>
                    {formatFriendlyDate(entry.created_at, language)}
                  </Text>
                </View>
                <Text style={[typography.h3, { color: isCredit ? colors.success : colors.textPrimary }]}>
                  {isCredit ? '+' : ''}
                  {entry.amount.toFixed(2)}
                </Text>
              </View>
            );
          })
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    ...shadows.floating,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGapSm: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTag: { color: '#E5E0FF', fontSize: 11, fontWeight: '700', letterSpacing: 0.7 },
  balance: { color: '#FAF9F6', fontSize: 34, fontWeight: '700', letterSpacing: -0.8 },
  subRow: { flexDirection: 'row', gap: spacing.sm },
  miniStat: { flex: 1, padding: spacing.md, borderRadius: radius.md, gap: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderTopWidth: 1,
    paddingTop: spacing.sm,
  },
  txIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
