import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import type { SupportedLanguage, ToneOfVoice } from '@zyvo/social-contracts';
import { AiFillButton } from '../src/components/AiFillButton';
import { Button, Card, Chip, Input, PageHeader, Screen, StateView } from '../src/components/ui';
import { getDictionary } from '../src/i18n/translations';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';
import { formatToneLabel } from '../src/utils/formatters';

const TONES: ToneOfVoice[] = ['professional', 'friendly', 'bold', 'luxury', 'educational', 'playful'];

export default function BrandSettingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const appLang = useAuthStore((s) => s.language);
  const { colors } = useTheme();
  const t = getDictionary(appLang);

  const brandQuery = useQuery({
    queryKey: ['social-brand-profile'],
    queryFn: () => apiClient.getBrandProfile(),
  });

  const [brandName, setBrandName] = useState('');
  const [tagline, setTagline] = useState('');
  const [industry, setIndustry] = useState('');
  const [description, setDescription] = useState('');
  const [audience, setAudience] = useState('');
  const [tone, setTone] = useState<ToneOfVoice>('professional');
  const [defaultLanguage, setDefaultLanguage] = useState<SupportedLanguage>('pt');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [defaultCta, setDefaultCta] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#121216');
  const [accentColor, setAccentColor] = useState('#5E48FF');
  const [isOnlineOnly, setIsOnlineOnly] = useState(false);
  const [showAddressInContent, setShowAddressInContent] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    const p = brandQuery.data?.data;
    if (!p) return;
    setBrandName(p.brand_name ?? '');
    setTagline(p.tagline ?? '');
    setIndustry(p.industry ?? '');
    setDescription(p.business_description ?? '');
    setAudience(p.target_audience ?? '');
    setTone(p.tone_of_voice ?? 'professional');
    setDefaultLanguage(p.default_language ?? 'pt');
    setWebsiteUrl(p.website_url ?? '');
    setDefaultCta(p.default_cta ?? '');
    setHashtagsText((p.default_hashtags ?? []).join(', '));
    setPrimaryColor(p.primary_color || '#121216');
    setAccentColor(p.accent_color || '#5E48FF');
    setIsOnlineOnly(Boolean(p.is_online_only));
    setShowAddressInContent(p.is_online_only ? false : Boolean(p.show_address_in_content));
  }, [brandQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiClient.updateBrandProfile({
        brand_name: brandName.trim(),
        tagline: tagline.trim() || null,
        industry: industry.trim() || null,
        business_description: description.trim() || null,
        target_audience: audience.trim() || null,
        tone_of_voice: tone,
        default_language: defaultLanguage,
        website_url: websiteUrl.trim() || null,
        default_cta: defaultCta.trim() || null,
        default_hashtags: hashtagsText.split(',').map((s) => s.trim()).filter(Boolean),
        is_online_only: isOnlineOnly,
        show_address_in_content: isOnlineOnly ? false : showAddressInContent,
      }),
    onSuccess: () => {
      setSavedNotice(t.brand.saved);
      void queryClient.invalidateQueries({ queryKey: ['social-brand-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
    },
  });

  if (brandQuery.isLoading) {
    return (
      <Screen>
        <PageHeader title={t.brand.title} onBack={() => router.back()} />
        <StateView kind="loading" message={t.common.loading} />
      </Screen>
    );
  }

  const aiFieldContext = {
    brand_name: brandName,
    industry,
    tagline,
    description,
    target_audience: audience,
  };

  return (
    <Screen>
      <PageHeader
        title={t.brand.title}
        subtitle={appLang === 'pt' ? 'A IA usa esta identidade em todas as criações' : 'AI applies this brand kit across every post'}
        onBack={() => router.back()}
      />

      {/* Brand Identity Preview Banner */}
      <View style={[styles.brandBanner, { backgroundColor: primaryColor }]}>
        <View style={[styles.brandMark, { backgroundColor: accentColor }]}>
          <Text style={styles.brandMarkLetter}>{(brandName || 'Z').charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.h2, { color: '#FAF9F6' }]}>{brandName || 'Sua Marca'}</Text>
          <Text style={[typography.caption, { color: '#B8B7C2' }]}>{tagline || industry || 'Identidade Visual ZYVO'}</Text>
        </View>
        <View style={styles.swatches}>
          <View style={[styles.swatch, { backgroundColor: primaryColor, borderColor: '#FFFFFF' }]} />
          <View style={[styles.swatch, { backgroundColor: accentColor, borderColor: '#FFFFFF' }]} />
        </View>
      </View>

      <Card>
        {aiError ? <Text style={[typography.caption, { color: colors.danger }]}>{aiError}</Text> : null}

        <Input
          label={t.brand.brandName}
          labelRight={
            <AiFillButton
              field="business_name"
              currentValue={brandName}
              context={aiFieldContext}
              language={appLang}
              onFilled={(v) => { setAiError(null); setBrandName(v); }}
              onError={setAiError}
            />
          }
          value={brandName}
          onChangeText={setBrandName}
        />
        <Input
          label={t.brand.tagline}
          labelRight={
            <AiFillButton
              field="tagline"
              currentValue={tagline}
              context={aiFieldContext}
              language={appLang}
              onFilled={(v) => { setAiError(null); setTagline(v); }}
              onError={setAiError}
            />
          }
          value={tagline}
          onChangeText={setTagline}
        />
        <Input
          label={t.brand.description}
          labelRight={
            <AiFillButton
              field="description"
              currentValue={description}
              context={aiFieldContext}
              language={appLang}
              onFilled={(v) => { setAiError(null); setDescription(v); }}
              onError={setAiError}
            />
          }
          value={description}
          onChangeText={setDescription}
          multiline
        />
        <Input
          label={t.brand.audience}
          labelRight={
            <AiFillButton
              field="target_audience"
              currentValue={audience}
              context={aiFieldContext}
              language={appLang}
              onFilled={(v) => { setAiError(null); setAudience(v); }}
              onError={setAiError}
            />
          }
          value={audience}
          onChangeText={setAudience}
        />

        {/* Operation Mode & Content Privacy Rules */}
        <View style={[styles.toggleBox, { backgroundColor: colors.surfaceSubtle }]}>
          <View style={styles.toggleRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[typography.label, { color: colors.textPrimary }]}>
                {appLang === 'pt'
                  ? 'Empresa 100% online'
                  : appLang === 'fr'
                    ? 'Entreprise 100 % en ligne'
                    : appLang === 'es'
                      ? 'Empresa 100 % en línea'
                      : '100% online business'}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {appLang === 'pt'
                  ? 'A IA nunca incluirá endereço físico nem convites para loja presencial.'
                  : appLang === 'fr'
                    ? "L'IA n'inclura jamais d'adresse physique dans les contenus générés."
                    : appLang === 'es'
                      ? 'La IA nunca incluirá dirección física en los contenidos generados.'
                      : 'AI will never include a physical address or in-store visit copy.'}
              </Text>
            </View>
            <Switch
              value={isOnlineOnly}
              onValueChange={(val) => {
                setIsOnlineOnly(val);
                if (val) setShowAddressInContent(false);
              }}
              thumbColor="#FFFFFF"
              ios_backgroundColor={colors.border}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          </View>

          {!isOnlineOnly ? (
            <View style={[styles.toggleRow, { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[typography.label, { color: colors.textPrimary }]}>
                  {appLang === 'pt'
                    ? 'Permitir endereço nos conteúdos'
                    : appLang === 'fr'
                      ? "Autoriser l'adresse dans les contenus"
                      : appLang === 'es'
                        ? 'Permitir dirección en los contenidos'
                        : 'Allow address in generated content'}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {appLang === 'pt'
                    ? 'Desativado por padrão para proteger a privacidade da empresa.'
                    : appLang === 'fr'
                      ? 'Désactivé par défaut pour protéger la confidentialité.'
                      : appLang === 'es'
                        ? 'Desactivado por defecto para proteger la privacidad.'
                        : 'Off by default so physical addresses are never added unintentionally.'}
                </Text>
              </View>
              <Switch
                value={showAddressInContent}
                onValueChange={setShowAddressInContent}
                thumbColor="#FFFFFF"
                ios_backgroundColor={colors.border}
                trackColor={{ false: colors.border, true: colors.accent }}
              />
            </View>
          ) : null}
        </View>

        <View style={{ gap: 6 }}>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>{t.brand.tone}</Text>
          <View style={styles.chipWrap}>
            {TONES.map((item) => (
              <Chip key={item} label={formatToneLabel(item, appLang)} selected={tone === item} onPress={() => setTone(item)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>{t.brand.language}</Text>
          <View style={styles.chipWrap}>
            <Chip label="Português" selected={defaultLanguage === 'pt'} onPress={() => setDefaultLanguage('pt')} />
            <Chip label="English" selected={defaultLanguage === 'en'} onPress={() => setDefaultLanguage('en')} />
            <Chip label="Français" selected={defaultLanguage === 'fr'} onPress={() => setDefaultLanguage('fr')} />
            <Chip label="Español" selected={defaultLanguage === 'es'} onPress={() => setDefaultLanguage('es')} />
          </View>
        </View>

        <Input
          label={t.brand.cta}
          labelRight={
            <AiFillButton
              field="cta"
              currentValue={defaultCta}
              context={aiFieldContext}
              language={appLang}
              onFilled={(v) => { setAiError(null); setDefaultCta(v); }}
              onError={setAiError}
            />
          }
          value={defaultCta}
          onChangeText={setDefaultCta}
        />
        <Input
          label={t.brand.hashtags}
          labelRight={
            <AiFillButton
              field="hashtags"
              currentValue={hashtagsText}
              context={aiFieldContext}
              language={appLang}
              onFilled={(v) => { setAiError(null); setHashtagsText(v.split(/\s+/).join(', ')); }}
              onError={setAiError}
            />
          }
          value={hashtagsText}
          onChangeText={setHashtagsText}
        />

        {savedNotice ? <Text style={[typography.caption, { color: colors.success }]}>{savedNotice}</Text> : null}

        <Button
          label={t.brand.save}
          loading={saveMutation.isPending}
          disabled={!brandName.trim()}
          onPress={() => saveMutation.mutate()}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
  },
  brandMark: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkLetter: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  swatches: { flexDirection: 'row', gap: 6 },
  swatch: { width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  toggleBox: {
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});
