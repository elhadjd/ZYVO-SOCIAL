import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import type { AiFillFieldName, SupportedLanguage } from '@zyvo/social-contracts';
import { apiClient, useAuthStore } from '../store/authStore';
import { useTheme } from '../theme/useTheme';

const LABELS: Record<SupportedLanguage, string> = {
  pt: 'Preencher com IA',
  en: 'Fill with AI',
  fr: 'Remplir par IA',
  es: 'Rellenar con IA',
};

const LOADING_LABELS: Record<SupportedLanguage, string> = {
  pt: 'A gerar...',
  en: 'Generating...',
  fr: 'Génération...',
  es: 'Generando...',
};

export function AiFillButton({
  field,
  currentValue,
  context,
  productId,
  language,
  onFilled,
  onError,
}: {
  field: AiFillFieldName;
  currentValue?: string;
  context?: Record<string, unknown>;
  productId?: number | null;
  language?: SupportedLanguage;
  onFilled: (value: string) => void;
  onError?: (message: string) => void;
}) {
  const { colors } = useTheme();
  const appLang = useAuthStore((s) => s.language);
  const effectiveLang = language ?? appLang;
  const [loading, setLoading] = useState(false);

  const handlePress = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await apiClient.fillFieldWithAi({
        field,
        current_value: currentValue?.trim() || undefined,
        context,
        product_id: productId ?? undefined,
        language: effectiveLang,
      });
      if (res.data?.value) {
        onFilled(res.data.value);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI unavailable';
      onError?.(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Pressable
      onPress={() => void handlePress()}
      disabled={loading}
      hitSlop={6}
      style={({ pressed }) => [
        styles.pill,
        {
          backgroundColor: colors.accentSoft,
          borderColor: colors.accentBorder,
          opacity: loading ? 0.78 : pressed ? 0.8 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={LABELS[effectiveLang] ?? LABELS.pt}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.accent} style={{ transform: [{ scale: 0.7 }] }} />
      ) : (
        <Sparkles size={11} color={colors.accent} />
      )}
      <Text maxFontSizeMultiplier={1.2} style={[styles.label, { color: colors.accent }]}>
        {loading ? LOADING_LABELS[effectiveLang] ?? LOADING_LABELS.pt : LABELS[effectiveLang] ?? LABELS.pt}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 0.75,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 14,
  },
});
