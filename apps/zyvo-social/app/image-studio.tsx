import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Sparkles, Upload } from 'lucide-react-native';
import { ApiError } from '../src/api/client';
import { Button, Card, Chip, Input, PageHeader, Screen, SectionTitle, StateView, StatusBadge } from '../src/components/ui';
import { useSubscriptionGuard } from '../src/hooks/useSubscriptionGuard';
import { getDictionary } from '../src/i18n/translations';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { handleBillingErrorRedirect } from '../src/utils/walletTopup';

const SIZES = [
  { key: '1024x1024', label: '1:1 Feed' },
  { key: '1024x1536', label: '4:5 Portrait' },
  { key: '1536x1024', label: '16:9 Cover' },
] as const;

export default function AiImageStudioScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { language, token } = useAuthStore();
  const { colors } = useTheme();
  const { ensureActiveSubscriptionForUpload } = useSubscriptionGuard();
  const t = getDictionary(language);

  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState<(typeof SIZES)[number]['key']>('1024x1024');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const aiStatusQuery = useQuery({
    queryKey: ['social-ai-status'],
    queryFn: () => apiClient.getAiStatus(),
  });

  const assetsQuery = useQuery({
    queryKey: ['social-assets'],
    queryFn: () => apiClient.listAssets(),
  });

  const generateMutation = useMutation({
    mutationFn: () => apiClient.generateImage({ prompt: prompt.trim(), size }),
    onSuccess: () => {
      setPrompt('');
      setErrorMessage(null);
      void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
    onError: (err) => {
      if (handleBillingErrorRedirect(err, router)) return;
      setErrorMessage(err instanceof ApiError ? err.message : (err as Error).message);
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const allowed = await ensureActiveSubscriptionForUpload();
      if (!allowed) return null;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        quality: 0.75,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      });
      if (result.canceled || !result.assets?.[0]) {
        return null;
      }
      const picked = result.assets[0];
      const name = picked.fileName || `upload_${Date.now()}.${picked.type === 'video' ? 'mp4' : 'jpg'}`;
      const mime = picked.mimeType || (picked.type === 'video' ? 'video/mp4' : 'image/jpeg');
      return apiClient.uploadAsset({ uri: picked.uri, name, type: mime });
    },
    onSuccess: (res) => {
      if (res) {
        setErrorMessage(null);
        void queryClient.invalidateQueries({ queryKey: ['social-assets'] });
      }
    },
    onError: (err) => setErrorMessage((err as Error).message),
  });

  const imageAvailable = aiStatusQuery.data?.image_generation.available ?? true;
  const assets = assetsQuery.data?.data ?? [];

  return (
    <Screen>
      <PageHeader
        title="Image Studio"
        subtitle={
          language === 'pt'
            ? 'Crie visuais de estúdio alinhados à identidade da sua marca.'
            : 'Create studio visuals aligned with your brand identity.'
        }
        onBack={() => router.back()}
        right={
          <StatusBadge
            label={imageAvailable ? 'AI READY' : 'UPLOAD MODE'}
            tone={imageAvailable ? 'success' : 'warning'}
          />
        }
      />

      <Card>
        <Input
          label={t.aiImage.prompt}
          value={prompt}
          onChangeText={setPrompt}
          multiline
          placeholder={t.aiImage.promptPlaceholder}
        />

        <View style={styles.chipRow}>
          {SIZES.map((item) => (
            <Chip
              key={item.key}
              label={item.label}
              selected={size === item.key}
              onPress={() => setSize(item.key)}
            />
          ))}
        </View>

        {!imageAvailable ? (
          <View style={[styles.notice, { backgroundColor: colors.warningBg }]}>
            <Text style={[typography.caption, { color: colors.warning }]}>
              {t.aiImage.unavailableBody}
            </Text>
          </View>
        ) : null}

        {errorMessage ? <Text style={[typography.caption, { color: colors.danger }]}>{errorMessage}</Text> : null}

        <Button
          label={generateMutation.isPending ? t.aiImage.generating : t.aiImage.generate}
          variant="spark"
          icon={<Sparkles size={16} color="#FFFFFF" />}
          loading={generateMutation.isPending}
          disabled={!prompt.trim() || !imageAvailable}
          onPress={() => generateMutation.mutate()}
        />

        <Button
          label={t.aiImage.uploadInstead}
          variant="secondary"
          icon={<Upload size={16} color={colors.textPrimary} />}
          loading={uploadMutation.isPending}
          onPress={() => uploadMutation.mutate()}
        />
      </Card>

      <SectionTitle
        title={t.aiImage.recentAssets}
        subtitle={language === 'pt' ? 'Armazenamento privado da empresa' : 'Company private media vault'}
      />

      {assetsQuery.isLoading ? (
        <StateView kind="loading" message={t.common.loading} />
      ) : assets.length === 0 ? (
        <StateView kind="empty" message={language === 'pt' ? 'Sem visuais guardados ainda.' : 'No media assets stored yet.'} />
      ) : (
        <View style={styles.assetGrid}>
          {assets.map((asset) => (
            <View key={asset.id} style={[styles.assetCard, { backgroundColor: colors.surface }]}>
              {asset.asset_type === 'image' && token ? (
                <Image
                  source={{
                    uri: apiClient.getAssetFileUrl(asset.id),
                    headers: { Authorization: `Bearer ${token}` },
                  }}
                  style={styles.assetImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.videoPlaceholder, { backgroundColor: colors.navy }]}>
                  <Text style={styles.videoTag}>VIDEO</Text>
                </View>
              )}
              <View style={styles.assetFooter}>
                <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]} numberOfLines={1}>
                  {asset.original_filename ?? `Asset #${asset.id}`}
                </Text>
                <StatusBadge
                  label={asset.source === 'ai_generated' ? 'AI' : 'UPLOAD'}
                  tone={asset.source === 'ai_generated' ? 'accent' : 'neutral'}
                />
              </View>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  notice: { padding: spacing.md, borderRadius: radius.md },
  assetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  assetCard: {
    flexBasis: '47%',
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  assetImage: { width: '100%', height: 146 },
  videoPlaceholder: {
    width: '100%',
    height: 146,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoTag: { color: '#FAF9F6', fontWeight: '700', letterSpacing: 1 },
  assetFooter: {
    padding: spacing.sm,
    gap: 6,
  },
});
