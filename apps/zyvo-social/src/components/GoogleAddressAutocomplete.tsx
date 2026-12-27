import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, MapPin, Search } from 'lucide-react-native';
import type { GooglePlaceAddressDetails, GooglePlacePrediction } from '@zyvo/social-contracts';
import { ApiError } from '../api/client';
import { apiClient } from '../store/authStore';
import { useTheme } from '../theme/useTheme';
import { radius, spacing, typography } from '../theme/tokens';
import { Input, StatusBadge } from './ui';

interface GoogleAddressAutocompleteProps {
  mode: 'marketplace' | 'onboarding';
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  onSelectAddress: (details: GooglePlaceAddressDetails) => void;
  countryCode?: string;
  language?: 'pt' | 'en' | 'fr' | 'es';
  verifiedAddress?: GooglePlaceAddressDetails | null;
}

function createSessionToken(): string {
  return `zyvo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

const COPY = {
  pt: {
    searching: 'A pesquisar no Google Maps...',
    verified: 'Endereço exato verificado via Google Maps',
    selectHint: 'Seleciona uma morada exata das sugestões do Google Maps.',
    noResults: 'Nenhuma morada encontrada no Google Maps. Tenta incluir rua e cidade.',
    notConfigured: 'Google Maps API não configurada no servidor (GOOGLE_MAPS_API_KEY).',
    unavailable: 'Serviço Google Places temporariamente indisponível.',
  },
  en: {
    searching: 'Searching Google Maps...',
    verified: 'Exact address verified via Google Maps',
    selectHint: 'Select an exact address from Google Maps suggestions.',
    noResults: 'No address found on Google Maps. Try adding street and city.',
    notConfigured: 'Google Maps API is not configured on the server (GOOGLE_MAPS_API_KEY).',
    unavailable: 'Google Places service is temporarily unavailable.',
  },
  fr: {
    searching: 'Recherche sur Google Maps...',
    verified: 'Adresse exacte vérifiée via Google Maps',
    selectHint: 'Sélectionnez une adresse exacte dans les suggestions Google Maps.',
    noResults: 'Aucune adresse trouvée sur Google Maps. Ajoutez la rue et la ville.',
    notConfigured: 'API Google Maps non configurée sur le serveur (GOOGLE_MAPS_API_KEY).',
    unavailable: 'Le service Google Places est temporairement indisponible.',
  },
  es: {
    searching: 'Buscando en Google Maps...',
    verified: 'Dirección exacta verificada vía Google Maps',
    selectHint: 'Selecciona una dirección exacta de las sugerencias de Google Maps.',
    noResults: 'No se encontró ninguna dirección en Google Maps. Incluye calle y ciudad.',
    notConfigured: 'API de Google Maps no configurada en el servidor (GOOGLE_MAPS_API_KEY).',
    unavailable: 'El servicio de Google Places no está disponible temporalmente.',
  },
} as const;

export function GoogleAddressAutocomplete({
  mode,
  label,
  placeholder,
  value,
  onChangeText,
  onSelectAddress,
  countryCode,
  language = 'pt',
  verifiedAddress,
}: GoogleAddressAutocompleteProps) {
  const { colors } = useTheme();
  const copy = COPY[language] ?? COPY.pt;

  const [predictions, setPredictions] = useState<GooglePlacePrediction[]>([]);
  const [searching, setSearching] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const sessionTokenRef = useRef<string>(createSessionToken());
  const suppressNextSearchRef = useRef<boolean>(false);

  useEffect(() => {
    if (suppressNextSearchRef.current) {
      suppressNextSearchRef.current = false;
      return;
    }

    const q = value.trim();
    if (q.length < 3) {
      setPredictions([]);
      setLookupError(null);
      setHasSearched(false);
      setDropdownOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      setLookupError(null);
      try {
        const params = {
          q,
          country: countryCode && countryCode.length === 2 ? countryCode : undefined,
          language,
          session_token: sessionTokenRef.current,
        };
        const res =
          mode === 'marketplace'
            ? await apiClient.searchMarketplacePlaces(params)
            : await apiClient.searchOnboardingPlaces(params);

        setPredictions(res.predictions ?? []);
        setHasSearched(true);
        setDropdownOpen(true);
        if (!res.ok) {
          setLookupError(res.message ?? (res.configured ? copy.unavailable : copy.notConfigured));
        }
      } catch (err) {
        setPredictions([]);
        setHasSearched(true);
        setDropdownOpen(true);
        if (err instanceof ApiError) {
          setLookupError(err.message || copy.unavailable);
        } else {
          setLookupError(copy.unavailable);
        }
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [value, countryCode, language, mode, copy.notConfigured, copy.unavailable]);

  const handleSelectPrediction = async (item: GooglePlacePrediction) => {
    setResolvingId(item.place_id);
    setLookupError(null);
    try {
      const params = {
        place_id: item.place_id,
        language,
        session_token: sessionTokenRef.current,
      };
      const res =
        mode === 'marketplace'
          ? await apiClient.getMarketplacePlaceDetails(params)
          : await apiClient.getOnboardingPlaceDetails(params);

      if (res.ok && res.address) {
        suppressNextSearchRef.current = true;
        onChangeText(res.address.formatted_address || item.description);
        onSelectAddress(res.address);
        setDropdownOpen(false);
        setPredictions([]);
        // Start a fresh Google Places billing session token after completing a selection
        sessionTokenRef.current = createSessionToken();
      } else {
        setLookupError(res.message ?? copy.unavailable);
      }
    } catch (err) {
      setLookupError(err instanceof ApiError ? err.message : copy.unavailable);
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <View style={styles.wrap}>
      <Input
        label={label}
        value={value}
        onChangeText={(text) => {
          setLookupError(null);
          onChangeText(text);
        }}
        placeholder={placeholder}
      />
      {!lookupError && (
        <Text style={[typography.caption, { color: colors.textMuted }]}>{copy.selectHint}</Text>
      )}

      {searching && (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={[typography.caption, { color: colors.textSecondary }]}>{copy.searching}</Text>
        </View>
      )}

      {lookupError && (
        <View style={[styles.errorBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.warning }]}>
          <Text style={[typography.caption, { color: colors.textPrimary }]}>{lookupError}</Text>
        </View>
      )}

      {dropdownOpen && !searching && predictions.length > 0 && (
        <View style={[styles.dropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {predictions.map((item, idx) => {
            const isResolving = resolvingId === item.place_id;
            return (
              <Pressable
                key={item.place_id}
                onPress={() => void handleSelectPrediction(item)}
                disabled={Boolean(resolvingId)}
                style={[
                  styles.predictionRow,
                  idx < predictions.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                ]}
              >
                <View style={[styles.pinBadge, { backgroundColor: colors.accentSoft }]}>
                  {isResolving ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : (
                    <MapPin size={15} color={colors.accent} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]} numberOfLines={1}>
                    {item.main_text}
                  </Text>
                  {!!item.secondary_text && (
                    <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={1}>
                      {item.secondary_text}
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          })}
          <View style={[styles.attributionRow, { borderTopColor: colors.border }]}>
            <Search size={11} color={colors.textMuted} />
            <Text style={[typography.metadata, { color: colors.textMuted }]}>Powered by Google</Text>
          </View>
        </View>
      )}

      {dropdownOpen && !searching && !lookupError && hasSearched && predictions.length === 0 && (
        <View style={[styles.emptyBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>{copy.noResults}</Text>
        </View>
      )}

      {verifiedAddress && (
        <View style={[styles.verifiedBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.success }]}>
          <View style={styles.verifiedHeader}>
            <CheckCircle2 size={15} color={colors.success} />
            <Text style={[typography.label, { color: colors.textPrimary, flex: 1 }]}>{copy.verified}</Text>
            <StatusBadge label="Google API" tone="success" />
          </View>
          <Text style={[typography.secondary, { color: colors.textPrimary, marginTop: 4 }]}>
            {verifiedAddress.formatted_address}
          </Text>
          {verifiedAddress.latitude !== null && verifiedAddress.longitude !== null && (
            <Text style={[typography.metadata, { color: colors.textSecondary, marginTop: 4 }]}>
              GPS: {verifiedAddress.latitude.toFixed(6)}, {verifiedAddress.longitude.toFixed(6)}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 4,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  dropdown: {
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginTop: 4,
  },
  predictionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
  },
  pinBadge: {
    width: 30,
    height: 30,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attributionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderTopWidth: 1,
  },
  emptyBox: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  verifiedBox: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginTop: 4,
  },
  verifiedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
