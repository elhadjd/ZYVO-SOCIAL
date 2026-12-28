import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CheckCircle2, AlertCircle } from 'lucide-react-native';
import { PLATFORM_META, type SocialPlatform } from '@zyvo/social-contracts';
import { PlatformMockup } from '../src/components/PlatformMockups';
import { Button, Card, Chip, PageHeader, Screen, StateView, StatusBadge } from '../src/components/ui';
import { getDictionary } from '../src/i18n/translations';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';

const PLATFORMS: SocialPlatform[] = [
  'instagram_professional',
  'facebook_page',
  'google_business_profile',
  'tiktok',
];

export default function PlatformPreviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; platform?: string }>();
  const contentId = Number(params.id || 0);
  const { language, company, token } = useAuthStore();
  const { colors } = useTheme();
  const t = getDictionary(language);

  const initialPlatform: SocialPlatform = PLATFORMS.includes(params.platform as SocialPlatform)
    ? (params.platform as SocialPlatform)
    : 'instagram_professional';

  const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatform>(initialPlatform);

  useEffect(() => {
    if (params.platform && PLATFORMS.includes(params.platform as SocialPlatform)) {
      setSelectedPlatform(params.platform as SocialPlatform);
    }
  }, [params.platform]);

  const previewQuery = useQuery({
    queryKey: ['social-preview', contentId],
    queryFn: () => apiClient.previewContent(contentId),
    enabled: contentId > 0,
  });

  const contentQuery = useQuery({
    queryKey: ['social-content', contentId],
    queryFn: () => apiClient.getContent(contentId),
    enabled: contentId > 0,
  });

  if (!contentId) {
    return (
      <Screen>
        <PageHeader title={t.preview.title} onBack={() => router.back()} />
        <StateView kind="empty" title={t.preview.title} message="Select a draft from Content Library to preview." />
      </Screen>
    );
  }

  if (previewQuery.isLoading) {
    return (
      <Screen>
        <PageHeader title={t.preview.title} onBack={() => router.back()} />
        <StateView kind="loading" message={t.common.loading} />
      </Screen>
    );
  }

  if (previewQuery.isError || !previewQuery.data) {
    return (
      <Screen>
        <PageHeader title={t.preview.title} onBack={() => router.back()} />
        <StateView
          kind="error"
          title={t.common.errorTitle}
          message={(previewQuery.error as Error | undefined)?.message}
          actionLabel={t.common.retry}
          onAction={() => void previewQuery.refetch()}
        />
      </Screen>
    );
  }

  const current = previewQuery.data.previews[selectedPlatform];
  const captionText =
    (current?.formatted_payload.caption as string | undefined) ||
    (current?.formatted_payload.message as string | undefined) ||
    (current?.formatted_payload.summary as string | undefined) ||
    contentQuery.data?.data.body ||
    '';

  const firstAsset = contentQuery.data?.data.assets?.[0];
  const imageUri = firstAsset
    ? apiClient.getAssetFileUrl(firstAsset.id)
    : (current?.formatted_payload.image_url as string | undefined) || undefined;

  return (
    <Screen>
      <PageHeader
        title={`Preview · ${PLATFORM_META[selectedPlatform].shortLabel}`}
        subtitle={PLATFORM_META[selectedPlatform].label}
        onBack={() => router.back()}
        right={
          <StatusBadge
            label={current?.valid ? (language === 'pt' ? 'PRONTO' : 'READY') : (language === 'pt' ? 'AJUSTAR' : 'CHECK')}
            tone={current?.valid ? 'success' : 'warning'}
          />
        }
      />

      {/* Platform Switcher Pills */}
      <View style={styles.chipWrap}>
        {PLATFORMS.map((p) => (
          <Chip
            key={p}
            label={PLATFORM_META[p].shortLabel}
            selected={selectedPlatform === p}
            onPress={() => setSelectedPlatform(p)}
          />
        ))}
      </View>

      {/* Authentic Native Platform Visual Mockup */}
      <PlatformMockup
        platform={selectedPlatform}
        brandName={company?.name || 'ZYVO Social'}
        handle={`@${(company?.name || 'zyvosocial').toLowerCase().replace(/[^a-z0-9]+/g, '') || 'zyvosocial'}`}
        caption={captionText}
        cta={contentQuery.data?.data.call_to_action}
        imageUri={imageUri}
        authHeaders={token ? { Authorization: `Bearer ${token}` } : undefined}
      />

      {/* Validation Status Card */}
      {current ? (
        <Card>
          <View style={styles.statusRow}>
            {current.valid ? (
              <CheckCircle2 size={18} color={colors.success} />
            ) : (
              <AlertCircle size={18} color={colors.warning} />
            )}
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {current.valid ? t.preview.noIssues : t.preview.issues}
            </Text>
          </View>
          {current.validation_errors.map((err, idx) => (
            <Text key={idx} style={[typography.caption, { color: colors.danger }]}>
              • {err}
            </Text>
          ))}
          <Button
            label={language === 'pt' ? 'Editar esta versão' : 'Edit this adaptation'}
            variant="secondary"
            size="sm"
            onPress={() => router.push({ pathname: '/editor', params: { id: String(contentId) } })}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
