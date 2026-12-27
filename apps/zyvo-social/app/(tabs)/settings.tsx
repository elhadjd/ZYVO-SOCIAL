import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChevronRight,
  History,
  Image as ImageIcon,
  Link2,
  LogOut,
  Palette,
  Store,
  Video,
  Wallet,
  Zap,
} from 'lucide-react-native';
import { Button, Card, Chip, PageHeader, Screen } from '../../src/components/ui';
import { getDictionary, SUPPORTED_LANGUAGES } from '../../src/i18n/translations';
import { useAuthStore, type ThemeMode } from '../../src/store/authStore';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

export default function AccountSettingsScreen() {
  const router = useRouter();
  const { user, company, language, setLanguage, themeMode, setThemeMode, logout } = useAuthStore();
  const { colors } = useTheme();
  const t = getDictionary(language);

  const themes: Array<{ key: ThemeMode; label: string }> = [
    { key: 'system', label: t.settings.themes.system },
    { key: 'light', label: t.settings.themes.light },
    { key: 'dark', label: t.settings.themes.dark },
  ];

  const initial = (company?.name || user?.name || 'Z').charAt(0).toUpperCase();

  const navItems = [
    { label: t.settings.walletCredits, icon: Wallet, color: colors.accent, route: '/wallet' as const },
    { label: t.settings.marketplaceSetup, icon: Store, color: colors.success, route: '/marketplace-onboarding' as const },
    { label: t.settings.socialAccounts, icon: Link2, color: colors.info, route: '/(tabs)/accounts' as const },
    { label: t.settings.brandSettings, icon: Palette, color: colors.coral, route: '/brand-settings' as const },
    { label: t.settings.autopilot, icon: Zap, color: colors.warning, route: '/autopilot' as const },
    { label: t.settings.imageStudio, icon: ImageIcon, color: colors.accent, route: '/image-studio' as const },
    { label: t.settings.videoStudio, icon: Video, color: colors.coral, route: '/video-studio' as const },
    { label: t.settings.history, icon: History, color: colors.success, route: '/history' as const },
  ];

  return (
    <Screen>
      <PageHeader title={t.settings.title} />

      {/* Clean Profile Card */}
      <Card>
        <View style={styles.profileRow}>
          <View style={[styles.avatar, { backgroundColor: colors.navy }]}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>{company?.name ?? 'ZYVO Business'}</Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {[user?.name, user?.surname].filter(Boolean).join(' ')} · {user?.email ?? ''}
            </Text>
          </View>
        </View>
      </Card>

      {/* Studio & Workspace Menu List */}
      <Card style={{ paddingVertical: spacing.xs, gap: 0 }}>
        {navItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.route}
              onPress={() => router.push(item.route)}
              style={[
                styles.menuRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
              ]}
            >
              <View style={[styles.menuIcon, { backgroundColor: colors.surfaceSubtle }]}>
                <Icon size={17} color={item.color} />
              </View>
              <Text style={[typography.h3, { color: colors.textPrimary, flex: 1, fontSize: 14.5 }]}>
                {item.label}
              </Text>
              <ChevronRight size={17} color={colors.textMuted} />
            </Pressable>
          );
        })}
      </Card>

      {/* 4-Language Selector (PT · EN · FR · ES) & Appearance */}
      <Card>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>{t.settings.language}</Text>
        <View style={styles.row}>
          {SUPPORTED_LANGUAGES.map((lng) => (
            <Chip
              key={lng.code}
              label={lng.label}
              selected={language === lng.code}
              onPress={() => void setLanguage(lng.code)}
            />
          ))}
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
          {t.settings.appearance}
        </Text>
        <View style={styles.row}>
          {themes.map((item) => (
            <Chip
              key={item.key}
              label={item.label}
              selected={themeMode === item.key}
              onPress={() => void setThemeMode(item.key)}
            />
          ))}
        </View>
      </Card>

      <Button
        label={t.settings.logout}
        variant="danger"
        icon={<LogOut size={16} color={colors.danger} />}
        onPress={() => void logout()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FAF9F6', fontSize: 20, fontWeight: '700' },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 13,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
