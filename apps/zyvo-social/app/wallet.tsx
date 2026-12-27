import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ArrowDownLeft, ArrowUpRight, ExternalLink, Wallet } from 'lucide-react-native';
import { formatFriendlyDate } from '../src/components/OnboardingUI';
import { Button, Card, PageHeader, Screen, SectionTitle, StateView, StatusBadge } from '../src/components/ui';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';

export default function WalletScreen() {
  const router = useRouter();
  const language = useAuthStore((s) => s.language);
  const { colors } = useTheme();

  const walletQuery = useQuery({
    queryKey: ['social-wallet'],
    queryFn: () => apiClient.getWallet(),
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
    <Screen>
      <PageHeader
        title={language === 'pt' ? 'Carteira & Créditos' : 'Wallet & Credits'}
        subtitle={language === 'pt' ? 'Autoridade financeira: ZYVO Comercial' : 'Financial authority: ZYVO Commercial'}
        onBack={() => router.back()}
      />

      {/* Sleek Obsidian Credit Card */}
      <View style={[styles.hero, { backgroundColor: colors.navy }]}>
        <View style={styles.heroTop}>
          <View style={styles.rowGapSm}>
            <Wallet size={16} color="#E5E0FF" />
            <Text style={styles.cardTag}>ZYVO COMERCIAL WALLET</Text>
          </View>
          <StatusBadge label={wallet.status.toUpperCase()} tone="success" />
        </View>

        <View style={{ marginVertical: spacing.xs }}>
          <Text style={[typography.caption, { color: colors.textOnDarkMuted }]}>
            {language === 'pt' ? 'Saldo Disponível' : 'Available Balance'}
          </Text>
          <Text style={styles.balance}>
            {wallet.currency} {wallet.available.toFixed(2)}
          </Text>
        </View>

        <View style={styles.subRow}>
          <View style={[styles.miniStat, { backgroundColor: colors.navyElevated }]}>
            <Text style={[typography.micro, { color: colors.textOnDarkMuted }]}>
              {language === 'pt' ? 'RESERVADO' : 'RESERVED'}
            </Text>
            <Text style={[typography.h3, { color: '#FAF9F6' }]}>
              {wallet.currency} {wallet.reserved.toFixed(2)}
            </Text>
          </View>
          <View style={[styles.miniStat, { backgroundColor: colors.navyElevated }]}>
            <Text style={[typography.micro, { color: colors.textOnDarkMuted }]}>
              {language === 'pt' ? 'CONSUMO SOCIAL' : 'SOCIAL SPENT'}
            </Text>
            <Text style={[typography.h3, { color: '#FAF9F6' }]}>
              {wallet.currency} {wallet.total_social_spent.toFixed(2)}
            </Text>
          </View>
        </View>

        <Button
          label={language === 'pt' ? 'Recarregar no ZYVO Comercial' : 'Top Up in ZYVO Commercial'}
          variant="spark"
          icon={<ExternalLink size={15} color="#FFFFFF" />}
          onPress={() => void WebBrowser.openBrowserAsync(wallet.topup_url)}
        />
      </View>

      <Card>
        <SectionTitle
          title={language === 'pt' ? 'Custo por Operação' : 'Operation Cost Policy'}
          subtitle={
            language === 'pt'
              ? 'Publicações sociais sem IA não consomem créditos.'
              : 'Standard social publishing without AI costs zero credits.'
          }
        />
        {Object.entries(wallet.pricing_table).map(([key, item]) => (
          <View key={key} style={[styles.row, { borderTopColor: colors.border }]}>
            <Text style={[typography.body, { color: colors.textPrimary, flex: 1 }]}>{item.label}</Text>
            <StatusBadge
              label={item.configured ? `${wallet.currency} ${item.cost.toFixed(2)}` : language === 'pt' ? 'Gratuito' : 'Free'}
              tone={item.configured ? 'accent' : 'neutral'}
            />
          </View>
        ))}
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
