import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Globe,
  Image as ImageIcon,
  Layers,
  MapPin,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Wand2,
} from 'lucide-react-native';
import type {
  GooglePlaceAddressDetails,
  MarketplaceAddressParseResponse,
  MarketplaceBusinessType,
  MarketplaceCategoryItem,
  MarketplaceHoursParseResponse,
  MarketplaceProfilePayload,
  MarketplaceServiceModel,
} from '@zyvo/social-contracts';
import { AiFillButton } from '../src/components/AiFillButton';
import { GoogleAddressAutocomplete } from '../src/components/GoogleAddressAutocomplete';
import { ApiError } from '../src/api/client';
import { Button, Card, Chip, Input, Screen, StatusBadge } from '../src/components/ui';
import { getDictionary } from '../src/i18n/translations';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { radius, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';

const DEMO_COVER = require('../assets/demo/espresso.jpg');

type MarketplaceTab =
  | 'overview'
  | 'description'
  | 'address'
  | 'hours'
  | 'categories'
  | 'catalog'
  | 'preview'
  | 'completeness'
  | 'activate'
  | 'existing';

const TAB_IDS: MarketplaceTab[] = [
  'overview',
  'description',
  'address',
  'hours',
  'categories',
  'catalog',
  'preview',
  'completeness',
  'activate',
  'existing',
];

const SERVICE_MODEL_IDS: MarketplaceServiceModel[] = [
  'physical_storefront',
  'office',
  'home_based',
  'mobile_service',
  'online_only',
  'multi_location',
];

const BUSINESS_TYPE_IDS: MarketplaceBusinessType[] = ['restaurant', 'service', 'retail', 'hybrid'];

export default function MarketplaceOnboardingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; mode?: string }>();
  const { colors } = useTheme();
  const language = useAuthStore((s) => s.language);
  const t = getDictionary(language);
  const mk = t.marketplace;
  const qc = useQueryClient();

  const TABS = TAB_IDS.map((id) => ({ id, label: mk.tabs[id] }));
  const SERVICE_MODEL_OPTIONS = SERVICE_MODEL_IDS.map((id) => ({ id, label: mk.serviceModels[id] }));
  const BUSINESS_TYPE_OPTIONS = BUSINESS_TYPE_IDS.map((id) => ({ id, label: mk.businessTypes[id] }));
  const DAY_LABELS: Record<string, string> = mk.days;
  const FIELD_LABELS: Record<string, string> = mk.fields;

  const initialTab = (
    params.tab && TABS.some((item) => item.id === params.tab)
      ? params.tab
      : params.mode === 'existing'
        ? 'existing'
        : 'overview'
  ) as MarketplaceTab;

  const [tab, setTab] = useState<MarketplaceTab>(initialTab);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [shortDesc, setShortDesc] = useState('');
  const [fullDesc, setFullDesc] = useState('');
  const [descLang, setDescLang] = useState<'pt' | 'en' | 'fr' | 'es'>(language);
  useEffect(() => {
    setDescLang(language);
  }, [language]);
  const [rawAddress, setRawAddress] = useState('');
  const [serviceModel, setServiceModel] = useState<MarketplaceServiceModel>('physical_storefront');
  const [parsedAddress, setParsedAddress] = useState<MarketplaceAddressParseResponse | null>(null);
  const [selectedGoogleAddress, setSelectedGoogleAddress] = useState<GooglePlaceAddressDetails | null>(null);
  const [rawHours, setRawHours] = useState('Estamos abertos de segunda a sábado, das 9h às 18h. Fechamos aos domingos.');
  const [parsedHours, setParsedHours] = useState<MarketplaceHoursParseResponse | null>(null);
  const [appointmentOnly, setAppointmentOnly] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [businessType, setBusinessType] = useState<MarketplaceBusinessType>('hybrid');
  const [selectedLocationIds, setSelectedLocationIds] = useState<number[]>([]);
  const [showPrices, setShowPrices] = useState(true);
  const [showPhone, setShowPhone] = useState(true);
  const [showAddress, setShowAddress] = useState(true);
  const [acceptOrders, setAcceptOrders] = useState(true);
  const [explicitConsent, setExplicitConsent] = useState(false);

  const profileQuery = useQuery({
    queryKey: ['marketplace-profile'],
    queryFn: () => apiClient.getMarketplaceProfile(),
  });

  const categoriesQuery = useQuery({
    queryKey: ['marketplace-categories'],
    queryFn: () => apiClient.getMarketplaceCategories(),
  });

  const profile: MarketplaceProfilePayload | undefined = profileQuery.data?.profile;
  const categories: MarketplaceCategoryItem[] = categoriesQuery.data?.categories ?? [];

  useEffect(() => {
    if (!profile) return;
    setShortDesc(profile.short_description ?? '');
    setFullDesc(profile.description ?? '');
    setServiceModel(profile.location.service_model ?? 'physical_storefront');
    setRawAddress(
      [profile.location.address, profile.location.city, profile.location.country]
        .filter(Boolean)
        .join(', ')
    );
    setAppointmentOnly(Boolean(profile.appointment_only));
    setSelectedCategoryId(profile.primary_category?.id ?? null);
    setBusinessType(profile.business_type ?? 'hybrid');
    setSelectedLocationIds(profile.location.selected_location_ids ?? []);
    setShowPrices(Boolean(profile.visibility?.show_prices ?? true));
    setShowPhone(Boolean(profile.visibility?.show_phone ?? true));
    setShowAddress(Boolean(profile.visibility?.show_address ?? true));
    setAcceptOrders(Boolean(profile.visibility?.accept_orders ?? true));
  }, [profile]);

  const clearFeedback = () => {
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const saveMutation = useMutation({
    mutationFn: (patch: Record<string, unknown>) => apiClient.updateMarketplaceProfile(patch),
    onSuccess: (res) => {
      qc.setQueryData(['marketplace-profile'], res);
      setErrorMessage(null);
      setStatusMessage('Alterações guardadas no perfil Marketplace.');
    },
    onError: (err) => setErrorMessage(err instanceof ApiError ? err.message : 'Erro ao guardar alterações.'),
  });

  const generateDescMutation = useMutation({
    mutationFn: () =>
      apiClient.generateMarketplaceDescription({
        language: descLang,
        force_overwrite: true,
      }),
    onSuccess: (res) => {
      qc.setQueryData(['marketplace-profile'], { profile: res.profile });
      setErrorMessage(null);
      setStatusMessage(`Descrição gerada com IA (${res.provider} · ${res.model}).`);
    },
    onError: (err) =>
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Serviço de IA temporariamente indisponível. Podes editar manualmente.'
      ),
  });

  const parseAddressMutation = useMutation({
    mutationFn: () =>
      apiClient.parseMarketplaceAddress({
        address: rawAddress,
        country: profile?.location.country ?? undefined,
        service_model: serviceModel,
      }),
    onSuccess: (res) => {
      setParsedAddress(res);
      setErrorMessage(null);
      setStatusMessage(
        res.valid
          ? 'Morada analisada. Confirma para aplicar ao perfil Marketplace.'
          : 'Revê os detalhes de morada antes de confirmar.'
      );
    },
    onError: (err) => setErrorMessage(err instanceof ApiError ? err.message : 'Erro ao validar morada.'),
  });

  const parseHoursMutation = useMutation({
    mutationFn: () => apiClient.parseMarketplaceHours(rawHours, descLang),
    onSuccess: (res) => {
      setParsedHours(res);
      setAppointmentOnly(res.appointment_only);
      setErrorMessage(null);
      setStatusMessage(res.summary);
    },
    onError: (err) => setErrorMessage(err instanceof ApiError ? err.message : 'Erro ao interpretar horário.'),
  });

  const syncCatalogMutation = useMutation({
    mutationFn: () => apiClient.syncMarketplaceCatalog(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['marketplace-profile'] });
      setStatusMessage('Catálogo sincronizado com o ZYVO Comercial (sem alterar stock/preços ERP).');
    },
  });

  const syncChangesMutation = useMutation({
    mutationFn: () => apiClient.applyMarketplaceCommercialSync({ overwrite_owner_edited: false }),
    onSuccess: (res) => {
      qc.setQueryData(['marketplace-profile'], { profile: res.profile });
      setStatusMessage(
        res.applied_fields.length > 0
          ? `Sincronizado: ${res.applied_fields.join(', ')}. Campos editados manualmente foram preservados.`
          : 'Nenhuma alteração pendente aplicada.'
      );
    },
  });

  const toggleSyncPauseMutation = useMutation({
    mutationFn: (paused: boolean) => apiClient.toggleMarketplaceSyncPause(paused),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['marketplace-profile'] });
      setStatusMessage('Preferência de sincronização automática atualizada.');
    },
  });

  const activateMutation = useMutation({
    mutationFn: () =>
      apiClient.activateMarketplaceProfile({
        confirm_public_publication: explicitConsent,
        visibility: {
          show_phone: showPhone,
          show_address: showAddress,
          show_prices: showPrices,
          accept_orders: acceptOrders,
        },
      }),
    onSuccess: (res) => {
      qc.setQueryData(['marketplace-profile'], { profile: res.profile });
      setErrorMessage(null);
      setStatusMessage('Perfil publicado com sucesso no ZYVO Marketplace!');
    },
    onError: (err) => setErrorMessage(err instanceof ApiError ? err.message : 'Não foi possível ativar o perfil.'),
  });

  const completeness = profile?.completeness;
  const activeHours = parsedHours?.opening_hours ?? profile?.opening_hours ?? {};

  return (
    <Screen scroll={false} noPadding>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceSubtle }]}
          accessibilityLabel="Voltar"
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
            Marketplace AI Setup
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
            {profile?.public_name ?? 'A preparar perfil do negócio...'}
          </Text>
        </View>
        {profile && (
          <StatusBadge
            label={profile.is_published ? 'Publicado' : 'Rascunho'}
            tone={profile.is_published ? 'success' : 'warning'}
          />
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.tabBar, { borderBottomColor: colors.border }]}
        contentContainerStyle={styles.tabBarContent}
      >
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => {
                clearFeedback();
                setTab(t.id);
              }}
              style={[
                styles.tabPill,
                { backgroundColor: active ? colors.accent : colors.surfaceSubtle },
              ]}
            >
              <Text
                style={[
                  typography.caption,
                  {
                    color: active ? '#FFFFFF' : colors.textSecondary,
                    fontWeight: active ? '700' : '600',
                  },
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {profileQuery.isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={[typography.body, { color: colors.textMuted, marginTop: spacing.md }]}>
              A IA está a preparar o perfil Marketplace com os dados do ZYVO Comercial...
            </Text>
          </View>
        ) : !profile ? (
          <Card>
            <Text style={[typography.body, { color: colors.danger }]}>
              Não foi possível carregar o perfil Marketplace.
            </Text>
            <View style={{ marginTop: spacing.md }}>
              <Button label="Tentar novamente" onPress={() => void profileQuery.refetch()} />
            </View>
          </Card>
        ) : (
          <>
            {statusMessage && (
              <View style={[styles.banner, { backgroundColor: colors.successBg, borderColor: colors.success }]}>
                <CheckCircle2 size={16} color={colors.success} />
                <Text style={[typography.caption, { color: colors.textPrimary, flex: 1 }]}>{statusMessage}</Text>
              </View>
            )}
            {errorMessage && (
              <View style={[styles.banner, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}>
                <AlertCircle size={16} color={colors.danger} />
                <Text style={[typography.caption, { color: colors.danger, flex: 1 }]}>{errorMessage}</Text>
              </View>
            )}

            {/* 1. OVERVIEW / AI IDENTIFICATION */}
            {tab === 'overview' && (
              <View style={styles.stack}>
                <Card>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowGap}>
                      <Sparkles size={18} color={colors.accent} />
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>Identificação IA do Negócio</Text>
                    </View>
                    <StatusBadge
                      label={`${completeness?.score ?? 0}% pronto`}
                      tone={completeness?.ready_to_publish ? 'success' : 'accent'}
                    />
                  </View>
                  <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
                    Reutilizámos automaticamente os dados do ZYVO Comercial para preparar o rascunho oficial do teu perfil no Marketplace. Nada fica público sem a tua confirmação.
                  </Text>

                  <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSubtle }]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.min(100, completeness?.score ?? 0)}%`, backgroundColor: colors.accent },
                      ]}
                    />
                  </View>

                  <View style={styles.metaGrid}>
                    <View style={[styles.metaTile, { backgroundColor: colors.surfaceSubtle }]}>
                      <Store size={15} color={colors.accent} />
                      <Text style={[typography.micro, { color: colors.textMuted }]}>Categoria</Text>
                      <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                        {profile.primary_category?.name ?? profile.business_type}
                      </Text>
                    </View>
                    <View style={[styles.metaTile, { backgroundColor: colors.surfaceSubtle }]}>
                      <MapPin size={15} color={colors.accent} />
                      <Text style={[typography.micro, { color: colors.textMuted }]}>Localização</Text>
                      <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                        {profile.location.city || profile.location.country || 'Por definir'}
                      </Text>
                    </View>
                    <View style={[styles.metaTile, { backgroundColor: colors.surfaceSubtle }]}>
                      <ShoppingBag size={15} color={colors.accent} />
                      <Text style={[typography.micro, { color: colors.textMuted }]}>Catálogo</Text>
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>
                        {profile.catalog.products_count} prod · {profile.catalog.services_count} serv
                      </Text>
                    </View>
                    <View style={[styles.metaTile, { backgroundColor: colors.surfaceSubtle }]}>
                      <ImageIcon size={15} color={colors.accent} />
                      <Text style={[typography.micro, { color: colors.textMuted }]}>Media Pública</Text>
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>
                        {profile.media.approved_count} aprovados
                      </Text>
                    </View>
                  </View>
                </Card>

                <Card>
                  <Text style={[typography.micro, { color: colors.textMuted }]}>ACESSO RÁPIDO</Text>
                  <View style={styles.quickList}>
                    {[
                      { id: 'description' as MarketplaceTab, title: 'Descrição gerada por IA', sub: profile.short_description ? 'Pronta para revisão' : 'Gerar agora' },
                      { id: 'address' as MarketplaceTab, title: 'Morada & Locais', sub: profile.location.address || 'Configurar em linguagem natural' },
                      { id: 'hours' as MarketplaceTab, title: 'Horário de funcionamento', sub: profile.appointment_only ? 'Apenas por marcação' : 'Definir por texto simples' },
                      { id: 'catalog' as MarketplaceTab, title: 'Produtos, Serviços & Media', sub: `${profile.catalog.products_count + profile.catalog.services_count} itens sincronizados` },
                    ].map((item) => (
                      <Pressable
                        key={item.id}
                        onPress={() => setTab(item.id)}
                        style={[styles.quickRow, { borderColor: colors.border }]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[typography.h3, { color: colors.textPrimary }]}>{item.title}</Text>
                          <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>{item.sub}</Text>
                        </View>
                        <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>Editar</Text>
                      </Pressable>
                    ))}
                  </View>
                </Card>

                <Button
                  label="Pré-visualizar e Ativar Perfil"
                  onPress={() => setTab('preview')}
                  icon={<Eye size={16} color="#FFFFFF" />}
                />
              </View>
            )}

            {/* 2. AI BUSINESS DESCRIPTION */}
            {tab === 'description' && (
              <View style={styles.stack}>
                <Card>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowGap}>
                      <Wand2 size={18} color={colors.accent} />
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>Descrição Comercial IA</Text>
                    </View>
                    <StatusBadge label="Sem factos inventados" tone="accent" />
                  </View>
                  <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
                    Adaptada ao teu setor utilizando exclusivamente dados reais da empresa e do catálogo no ZYVO Comercial.
                  </Text>

                  <View style={[styles.chipRow, { marginTop: spacing.md }]}>
                    {(['pt', 'en', 'fr', 'es'] as const).map((lng) => (
                      <Chip
                        key={lng}
                        label={lng.toUpperCase()}
                        selected={descLang === lng}
                        onPress={() => setDescLang(lng)}
                      />
                    ))}
                  </View>

                  <View style={{ marginTop: spacing.md }}>
                    <Button
                      label={generateDescMutation.isPending ? 'A gerar com IA...' : 'Gerar / Regenerar com IA'}
                      variant="secondary"
                      loading={generateDescMutation.isPending}
                      onPress={() => generateDescMutation.mutate()}
                      icon={<Sparkles size={15} color={colors.accent} />}
                    />
                  </View>
                </Card>

                <Card>
                  <Input
                    label="Descrição curta (Marketplace card)"
                    labelRight={
                      <AiFillButton
                        field="short_description"
                        currentValue={shortDesc}
                        context={{ full_description: fullDesc, service_model: serviceModel }}
                        language={language}
                        onFilled={setShortDesc}
                        onError={setErrorMessage}
                      />
                    }
                    value={shortDesc}
                    onChangeText={setShortDesc}
                    placeholder="Resumo apelativo do teu negócio..."
                    multiline
                  />
                  <View style={{ height: spacing.md }} />
                  <Input
                    label="Descrição completa"
                    labelRight={
                      <AiFillButton
                        field="full_description"
                        currentValue={fullDesc}
                        context={{ short_description: shortDesc, service_model: serviceModel }}
                        language={language}
                        onFilled={setFullDesc}
                        onError={setErrorMessage}
                      />
                    }
                    value={fullDesc}
                    onChangeText={setFullDesc}
                    placeholder="Apresentação profissional dos serviços, produtos e experiência..."
                    multiline
                    numberOfLines={4}
                  />

                  {profile.specialties.length > 0 && (
                    <View style={{ marginTop: spacing.md }}>
                      <Text style={[typography.micro, { color: colors.textMuted, marginBottom: spacing.xs }]}>
                        ESPECIALIDADES & PALAVRAS-CHAVE SEO
                      </Text>
                      <View style={styles.chipRow}>
                        {profile.specialties.map((s) => (
                          <StatusBadge key={s} label={s} tone="neutral" />
                        ))}
                        {profile.keywords.slice(0, 4).map((k) => (
                          <StatusBadge key={k} label={`#${k}`} tone="accent" />
                        ))}
                      </View>
                    </View>
                  )}

                  <View style={{ marginTop: spacing.md }}>
                    <Button
                      label="Guardar Descrição"
                      loading={saveMutation.isPending}
                      onPress={() =>
                        saveMutation.mutate({
                          short_description: shortDesc,
                          description: fullDesc,
                          languages_supported: [descLang],
                        })
                      }
                    />
                  </View>
                </Card>
              </View>
            )}

            {/* 3. INTELLIGENT ADDRESS & LOCATIONS */}
            {tab === 'address' && (
              <View style={styles.stack}>
                <Card>
                  <View style={styles.rowGap}>
                    <MapPin size={18} color={colors.accent} />
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>Assistente de Morada</Text>
                  </View>
                  <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
                    Escreve a morada em linguagem natural. A IA organiza país, cidade, município e rua sem nunca inventar coordenadas GPS.
                  </Text>

                  <Text style={[typography.micro, { color: colors.textMuted, marginTop: spacing.md, marginBottom: spacing.xs }]}>
                    MODELO DE ATENDIMENTO
                  </Text>
                  <View style={styles.chipRow}>
                    {SERVICE_MODEL_OPTIONS.map((m) => (
                      <Chip
                        key={m.id}
                        label={m.label}
                        selected={serviceModel === m.id}
                        onPress={() => setServiceModel(m.id)}
                      />
                    ))}
                  </View>

                  <View style={{ marginTop: spacing.md }}>
                    <GoogleAddressAutocomplete
                      mode="marketplace"
                      label="Pesquisar morada exata (Google Maps)"
                      value={rawAddress}
                      onChangeText={(text) => {
                        setRawAddress(text);
                        setSelectedGoogleAddress(null);
                      }}
                      placeholder="Ex.: Rua da Missão 45, Luanda..."
                      language={descLang}
                      verifiedAddress={selectedGoogleAddress}
                      onSelectAddress={(details) => {
                        setSelectedGoogleAddress(details);
                        setParsedAddress({
                          valid: true,
                          needs_confirmation: false,
                          ambiguity_notes: [],
                          parsed: {
                            place_id: details.place_id,
                            country: details.country,
                            country_code: details.country_code,
                            state: details.state,
                            city: details.city,
                            municipality: details.municipality,
                            street: details.street,
                            building: details.building,
                            postal_code: details.postal_code,
                            latitude: details.latitude,
                            longitude: details.longitude,
                            service_model: serviceModel,
                            normalized_address: details.formatted_address,
                          },
                          geocoding_status: details.geocoding_status,
                        });
                        setStatusMessage('Endereço exato selecionado via Google Maps. Confirma para guardar.');
                      }}
                    />
                  </View>

                  <View style={{ marginTop: spacing.md }}>
                    <Button
                      label="Verificar / Geocodificar via Google API"
                      variant="secondary"
                      loading={parseAddressMutation.isPending}
                      onPress={() => parseAddressMutation.mutate()}
                    />
                  </View>

                  {parsedAddress && (
                    <View style={[styles.parsedBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>
                        {parsedAddress.parsed.normalized_address || 'Negócio 100% Online'}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                        País: {parsedAddress.parsed.country ?? '—'} · Cidade: {parsedAddress.parsed.city ?? '—'} · Rua: {parsedAddress.parsed.street ?? '—'}
                      </Text>
                      <Text style={[typography.micro, { color: colors.textMuted, marginTop: 4 }]}>
                        Coordenadas: {parsedAddress.parsed.latitude !== null && parsedAddress.parsed.longitude !== null
                          ? `${parsedAddress.parsed.latitude}, ${parsedAddress.parsed.longitude} (${parsedAddress.geocoding_status})`
                          : 'Aguardando seleção de morada verificada no Google Maps'}
                      </Text>
                      <View style={{ marginTop: spacing.sm }}>
                        <Button
                          label="Confirmar e Guardar Morada"
                          size="sm"
                          loading={saveMutation.isPending}
                          onPress={() =>
                            saveMutation.mutate({
                              country: parsedAddress.parsed.country,
                              state: parsedAddress.parsed.state,
                              city: parsedAddress.parsed.city,
                              address: parsedAddress.parsed.street ?? parsedAddress.parsed.normalized_address,
                              postal_code: parsedAddress.parsed.postal_code,
                              latitude: parsedAddress.parsed.latitude,
                              longitude: parsedAddress.parsed.longitude,
                              google_place_id: parsedAddress.parsed.place_id ?? null,
                              geocoding_status: parsedAddress.geocoding_status,
                              service_model: serviceModel,
                            })
                          }
                        />
                      </View>
                    </View>
                  )}
                </Card>

                {profile.locations.length > 0 && (
                  <Card>
                    <View style={styles.rowGap}>
                      <Building2 size={17} color={colors.accent} />
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>Unidades / Filiais no Comercial</Text>
                    </View>
                    <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                      Seleciona quais localizações desta empresa aparecem no Marketplace.
                    </Text>
                    <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
                      {profile.locations.map((loc) => {
                        const checked = selectedLocationIds.includes(loc.id);
                        return (
                          <Pressable
                            key={loc.id}
                            onPress={() =>
                              setSelectedLocationIds((prev) =>
                                prev.includes(loc.id) ? prev.filter((id) => id !== loc.id) : [...prev, loc.id]
                              )
                            }
                            style={[styles.quickRow, { borderColor: checked ? colors.accent : colors.border }]}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={[typography.h3, { color: colors.textPrimary }]}>{loc.name}</Text>
                              <Text style={[typography.caption, { color: colors.textMuted }]}>
                                {[loc.neighborhood, loc.city].filter(Boolean).join(', ') || 'Unidade ativa'}
                              </Text>
                            </View>
                            {checked && <Check size={18} color={colors.accent} />}
                          </Pressable>
                        );
                      })}
                    </View>
                    <View style={{ marginTop: spacing.md }}>
                      <Button
                        label="Guardar Unidades Selecionadas"
                        variant="secondary"
                        onPress={() => saveMutation.mutate({ selected_location_ids: selectedLocationIds, service_model: serviceModel })}
                      />
                    </View>
                  </Card>
                )}
              </View>
            )}

            {/* 4. CONVERSATIONAL OPENING HOURS */}
            {tab === 'hours' && (
              <View style={styles.stack}>
                <Card>
                  <View style={styles.rowGap}>
                    <Clock size={18} color={colors.accent} />
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>Horário por Conversa IA</Text>
                  </View>
                  <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
                    Descreve o teu horário naturalmente (ex.: &ldquo;Segunda a sábado das 9h às 18h. Fechamos aos domingos.&rdquo;).
                  </Text>

                  <View style={{ marginTop: spacing.md }}>
                    <Input
                      label="Descreve o teu horário"
                      value={rawHours}
                      onChangeText={setRawHours}
                      multiline
                    />
                  </View>

                  <View style={[styles.switchRow, { marginTop: spacing.md }]}>
                    <Text style={[typography.body, { color: colors.textPrimary }]}>Apenas por marcação</Text>
                    <Switch value={appointmentOnly} onValueChange={setAppointmentOnly} />
                  </View>

                  <View style={{ marginTop: spacing.md }}>
                    <Button
                      label="Interpretar Horário com IA"
                      variant="secondary"
                      loading={parseHoursMutation.isPending}
                      onPress={() => parseHoursMutation.mutate()}
                    />
                  </View>
                </Card>

                <Card>
                  <Text style={[typography.micro, { color: colors.textMuted, marginBottom: spacing.sm }]}>
                    HORÁRIO ESTRUTURADO DO MARKETPLACE
                  </Text>
                  {Object.keys(DAY_LABELS).map((dayKey) => {
                    const slots = activeHours[dayKey] ?? [];
                    return (
                      <View key={dayKey} style={[styles.hoursRow, { borderBottomColor: colors.border }]}>
                        <Text style={[typography.h3, { color: colors.textPrimary }]}>{DAY_LABELS[dayKey]}</Text>
                        <Text style={[typography.body, { color: slots.length > 0 ? colors.success : colors.textMuted }]}>
                          {appointmentOnly
                            ? 'Por marcação'
                            : slots.length > 0
                              ? slots.map((s) => `${s.open} – ${s.close}`).join(', ')
                              : 'Fechado'}
                        </Text>
                      </View>
                    );
                  })}

                  <View style={{ marginTop: spacing.md }}>
                    <Button
                      label="Confirmar e Guardar Horário"
                      loading={saveMutation.isPending}
                      onPress={() =>
                        saveMutation.mutate({
                          opening_hours: activeHours,
                          appointment_only: appointmentOnly,
                        })
                      }
                    />
                  </View>
                </Card>
              </View>
            )}

            {/* 5. CATEGORY SELECTION */}
            {tab === 'categories' && (
              <View style={styles.stack}>
                <Card>
                  <View style={styles.rowGap}>
                    <Tag size={18} color={colors.accent} />
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>Tipo e Categoria no Marketplace</Text>
                  </View>
                  <Text style={[typography.micro, { color: colors.textMuted, marginTop: spacing.md, marginBottom: spacing.xs }]}>
                    MODELO DE NEGÓCIO
                  </Text>
                  <View style={styles.chipRow}>
                    {BUSINESS_TYPE_OPTIONS.map((bt) => (
                      <Chip
                        key={bt.id}
                        label={bt.label}
                        selected={businessType === bt.id}
                        onPress={() => setBusinessType(bt.id)}
                      />
                    ))}
                  </View>

                  <Text style={[typography.micro, { color: colors.textMuted, marginTop: spacing.md, marginBottom: spacing.xs }]}>
                    CATEGORIA PRINCIPAL
                  </Text>
                  <View style={{ gap: spacing.xs }}>
                    {categories.map((cat) => {
                      const active = selectedCategoryId === cat.id;
                      return (
                        <Pressable
                          key={cat.id}
                          onPress={() => setSelectedCategoryId(cat.id)}
                          style={[
                            styles.quickRow,
                            {
                              borderColor: active ? colors.accent : colors.border,
                              backgroundColor: active ? colors.accentSoft : 'transparent',
                            },
                          ]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={[typography.h3, { color: colors.textPrimary }]}>{cat.name}</Text>
                            <Text style={[typography.micro, { color: colors.textMuted }]}>{cat.slug}</Text>
                          </View>
                          {active && <CheckCircle2 size={18} color={colors.accent} />}
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={{ marginTop: spacing.md }}>
                    <Button
                      label="Guardar Categoria"
                      loading={saveMutation.isPending}
                      onPress={() =>
                        saveMutation.mutate({
                          business_type: businessType,
                          primary_category_id: selectedCategoryId,
                        })
                      }
                    />
                  </View>
                </Card>
              </View>
            )}

            {/* 6. PRODUCTS, SERVICES & PUBLIC MEDIA */}
            {tab === 'catalog' && (
              <View style={styles.stack}>
                <Card>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowGap}>
                      <ShoppingBag size={18} color={colors.accent} />
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>Produtos & Serviços</Text>
                    </View>
                    <Pressable onPress={() => syncCatalogMutation.mutate()}>
                      <RefreshCw size={16} color={colors.accent} />
                    </Pressable>
                  </View>
                  <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                    Sincronizados diretamente do ZYVO Comercial. O inventário, preços e impostos do ERP nunca são alterados.
                  </Text>

                  <View style={[styles.switchRow, { marginTop: spacing.md }]}>
                    <Text style={[typography.body, { color: colors.textPrimary }]}>Exibir preços publicamente</Text>
                    <Switch
                      value={showPrices}
                      onValueChange={(v) => {
                        setShowPrices(v);
                        saveMutation.mutate({ visibility: { show_prices: v } });
                      }}
                    />
                  </View>

                  {[...profile.catalog.products, ...profile.catalog.services].slice(0, 8).map((item) => (
                    <View key={item.id} style={[styles.quickRow, { borderColor: colors.border, marginTop: spacing.xs }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.h3, { color: colors.textPrimary }]}>{item.name}</Text>
                        <Text style={[typography.caption, { color: colors.textMuted }]}>
                          {item.type === 'service' ? 'Serviço' : 'Produto'}
                          {item.category ? ` · ${item.category}` : ''}
                        </Text>
                      </View>
                      <Text style={[typography.h3, { color: colors.accent }]}>
                        {item.price_visible && item.price !== null
                          ? `${item.price.toLocaleString()} ${item.currency ?? ''}`
                          : 'Sob consulta'}
                      </Text>
                    </View>
                  ))}
                </Card>

                <Card>
                  <View style={styles.rowGap}>
                    <ImageIcon size={18} color={colors.accent} />
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>Media Pública Aprovada</Text>
                  </View>
                  <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                    Apenas ativos marcados como &ldquo;Aprovado Automático&rdquo; na Biblioteca são utilizados. Media privada nunca é publicada.
                  </Text>
                  <Text style={[typography.h3, { color: colors.textPrimary, marginTop: spacing.sm }]}>
                    {profile.media.approved_count} ativo(s) público(s) selecionado(s)
                  </Text>
                  {profile.media.missing_recommendations.map((rec) => (
                    <Text key={rec} style={[typography.caption, { color: colors.warning, marginTop: 4 }]}>
                      • {rec}
                    </Text>
                  ))}
                </Card>
              </View>
            )}

            {/* 7. MARKETPLACE PROFILE PREVIEW */}
            {tab === 'preview' && (
              <View style={styles.stack}>
                <Card style={{ padding: 0, overflow: 'hidden' }}>
                  <Image
                    source={profile.cover_url ? { uri: profile.cover_url } : DEMO_COVER}
                    style={styles.coverImage}
                    resizeMode="cover"
                  />
                  <View style={{ padding: spacing.md }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.h2, { color: colors.textPrimary }]}>{profile.public_name}</Text>
                        <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
                          {profile.primary_category?.name ?? profile.business_type} · {profile.location.city ?? 'Online'}
                        </Text>
                      </View>
                      <StatusBadge
                        label={profile.is_published ? 'Ativo' : 'Pré-visualização'}
                        tone={profile.is_published ? 'success' : 'accent'}
                      />
                    </View>

                    <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
                      {profile.short_description || 'Adiciona uma descrição curta gerada por IA para atrair clientes no Marketplace.'}
                    </Text>

                    {profile.specialties.length > 0 && (
                      <View style={[styles.chipRow, { marginTop: spacing.sm }]}>
                        {profile.specialties.map((s) => (
                          <StatusBadge key={s} label={s} tone="neutral" />
                        ))}
                      </View>
                    )}

                    <View style={[styles.previewMeta, { borderTopColor: colors.border }]}>
                      <View style={styles.rowGap}>
                        <MapPin size={14} color={colors.textMuted} />
                        <Text style={[typography.caption, { color: colors.textSecondary }]}>
                          {profile.location.address || profile.location.city || 'Atendimento online'}
                        </Text>
                      </View>
                      <View style={styles.rowGap}>
                        <Clock size={14} color={colors.textMuted} />
                        <Text style={[typography.caption, { color: colors.textSecondary }]}>
                          {profile.appointment_only ? 'Apenas por marcação' : 'Horário configurado no Marketplace'}
                        </Text>
                      </View>
                      <View style={styles.rowGap}>
                        <Globe size={14} color={colors.textMuted} />
                        <Text style={[typography.caption, { color: colors.textSecondary }]}>
                          zyvomarketplace.com/{profile.slug}
                        </Text>
                      </View>
                    </View>
                  </View>
                </Card>

                <Button
                  label="Avançar para Confirmação e Ativação"
                  onPress={() => setTab('activate')}
                  icon={<ShieldCheck size={16} color="#FFFFFF" />}
                />
              </View>
            )}

            {/* 8. PROFILE COMPLETENESS & COMMERCIAL SYNC */}
            {tab === 'completeness' && (
              <View style={styles.stack}>
                <Card>
                  <View style={styles.rowBetween}>
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>Completude do Perfil</Text>
                    <Text style={[typography.h2, { color: colors.accent }]}>{completeness?.score ?? 0}%</Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSubtle }]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${completeness?.score ?? 0}%`, backgroundColor: colors.accent },
                      ]}
                    />
                  </View>

                  {(completeness?.missing_essential_fields.length ?? 0) > 0 ? (
                    <View style={{ marginTop: spacing.md }}>
                      <Text style={[typography.micro, { color: colors.danger }]}>CAMPOS ESSENCIAIS EM FALTA</Text>
                      {completeness?.missing_essential_fields.map((f) => (
                        <Text key={f} style={[typography.body, { color: colors.textPrimary, marginTop: 4 }]}>
                          • {FIELD_LABELS[f] ?? f}
                        </Text>
                      ))}
                    </View>
                  ) : (
                    <Text style={[typography.h3, { color: colors.success, marginTop: spacing.md }]}>
                      Todos os campos essenciais estão completos!
                    </Text>
                  )}

                  {(completeness?.optional_improvements.length ?? 0) > 0 && (
                    <View style={{ marginTop: spacing.md }}>
                      <Text style={[typography.micro, { color: colors.textMuted }]}>MELHORIAS OPCIONAIS</Text>
                      {completeness?.optional_improvements.map((f) => (
                        <Text key={f} style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                          • {FIELD_LABELS[f] ?? f}
                        </Text>
                      ))}
                    </View>
                  )}
                </Card>

                <Card>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowGap}>
                      <Layers size={17} color={colors.accent} />
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>Manutenção & Sync Comercial</Text>
                    </View>
                    <StatusBadge
                      label={profile.sync.auto_sync_enabled ? 'Ativo' : 'Pausado'}
                      tone={profile.sync.auto_sync_enabled ? 'success' : 'neutral'}
                    />
                  </View>
                  <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                    {profile.sync.pending_changes_count} alteração(ões) detetada(s) no ZYVO Comercial. Descrições editadas manualmente nunca são sobrescritas sem autorização.
                  </Text>

                  <View style={[styles.rowGap, { marginTop: spacing.md }]}>
                    <View style={{ flex: 1 }}>
                      <Button
                        label={profile.sync.auto_sync_enabled ? 'Pausar Sync' : 'Retomar Sync'}
                        variant="secondary"
                        size="sm"
                        onPress={() => toggleSyncPauseMutation.mutate(profile.sync.auto_sync_enabled)}
                        icon={
                          profile.sync.auto_sync_enabled ? (
                            <PauseCircle size={14} color={colors.textPrimary} />
                          ) : (
                            <PlayCircle size={14} color={colors.accent} />
                          )
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button
                        label="Aplicar Mudanças"
                        size="sm"
                        disabled={profile.sync.pending_changes_count === 0}
                        onPress={() => syncChangesMutation.mutate()}
                      />
                    </View>
                  </View>
                </Card>
              </View>
            )}

            {/* 9. FINAL ACTIVATION CONFIRMATION */}
            {tab === 'activate' && (
              <View style={styles.stack}>
                <Card>
                  <View style={styles.rowGap}>
                    <ShieldCheck size={20} color={colors.accent} />
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>Ativação Pública no Marketplace</Text>
                  </View>
                  <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
                    O teu perfil encontra-se atualmente em modo {profile.status === 'published' ? 'Publicado' : 'Rascunho privado'}. Confirma as regras de visibilidade antes de publicar.
                  </Text>

                  <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
                    <View style={styles.switchRow}>
                      <Text style={[typography.body, { color: colors.textPrimary }]}>Mostrar telefone / WhatsApp</Text>
                      <Switch value={showPhone} onValueChange={setShowPhone} />
                    </View>
                    <View style={styles.switchRow}>
                      <Text style={[typography.body, { color: colors.textPrimary }]}>Mostrar morada pública</Text>
                      <Switch value={showAddress} onValueChange={setShowAddress} />
                    </View>
                    <View style={styles.switchRow}>
                      <Text style={[typography.body, { color: colors.textPrimary }]}>Mostrar preços do catálogo</Text>
                      <Switch value={showPrices} onValueChange={setShowPrices} />
                    </View>
                    <View style={styles.switchRow}>
                      <Text style={[typography.body, { color: colors.textPrimary }]}>Aceitar pedidos / marcações</Text>
                      <Switch value={acceptOrders} onValueChange={setAcceptOrders} />
                    </View>
                  </View>

                  <Pressable
                    onPress={() => setExplicitConsent((v) => !v)}
                    style={[
                      styles.consentBox,
                      {
                        borderColor: explicitConsent ? colors.accent : colors.border,
                        backgroundColor: explicitConsent ? colors.accentSoft : colors.surfaceSubtle,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        {
                          borderColor: explicitConsent ? colors.accent : colors.textMuted,
                          backgroundColor: explicitConsent ? colors.accent : 'transparent',
                        },
                      ]}
                    >
                      {explicitConsent && <Check size={13} color="#FFFFFF" />}
                    </View>
                    <Text style={[typography.caption, { color: colors.textPrimary, flex: 1 }]}>
                      Confirmo que os dados são verdadeiros e autorizo explicitamente a publicação pública deste perfil no ZYVO Marketplace.
                    </Text>
                  </Pressable>

                  <View style={{ marginTop: spacing.md }}>
                    <Button
                      label={profile.is_published ? 'Atualizar Publicação' : 'Confirmar e Ativar no Marketplace'}
                      loading={activateMutation.isPending}
                      disabled={!explicitConsent}
                      onPress={() => activateMutation.mutate()}
                    />
                  </View>
                </Card>
              </View>
            )}

            {/* 10. EXISTING COMPANY COMPLETION FLOW */}
            {tab === 'existing' && (
              <View style={styles.stack}>
                <Card>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowGap}>
                      <Building2 size={18} color={colors.accent} />
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>Empresa Existente Detetada</Text>
                    </View>
                    <StatusBadge label="Sem duplicados" tone="success" />
                  </View>
                  <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
                    Recuperámos automaticamente o perfil de {profile.public_name} no ZYVO Comercial. Não precisas de voltar a preencher os dados já existentes.
                  </Text>

                  <View style={[styles.parsedBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                    <Text style={[typography.micro, { color: colors.textMuted }]}>JÁ RECUPERADO DO COMERCIAL</Text>
                    <Text style={[typography.caption, { color: colors.textPrimary, marginTop: 4 }]}>
                      • Nome: {profile.public_name}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textPrimary, marginTop: 2 }]}>
                      • Contacto: {profile.contact.email || profile.contact.phone || 'Por confirmar'}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textPrimary, marginTop: 2 }]}>
                      • Catálogo: {profile.catalog.products_count} produtos e {profile.catalog.services_count} serviços
                    </Text>
                  </View>

                  <Text style={[typography.micro, { color: colors.textMuted, marginTop: spacing.md }]}>
                    O QUE FALTA PARA COMPLETAR ({completeness?.score ?? 0}%)
                  </Text>
                  {(completeness?.missing_essential_fields ?? []).concat(completeness?.optional_improvements ?? []).slice(0, 4).map((f) => (
                    <Text key={f} style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                      • {FIELD_LABELS[f] ?? f}
                    </Text>
                  ))}

                  <View style={[styles.rowGap, { marginTop: spacing.md }]}>
                    <View style={{ flex: 1 }}>
                      <Button label="Completar com IA" onPress={() => setTab('description')} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button label="Terminar depois" variant="secondary" onPress={() => router.replace('/(tabs)')} />
                    </View>
                  </View>
                </Card>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    maxHeight: 50,
    borderBottomWidth: 1,
  },
  tabBarContent: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
    alignItems: 'center',
  },
  tabPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  body: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  centerBox: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  stack: {
    gap: spacing.md,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  progressTrack: {
    height: 8,
    borderRadius: radius.full,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  metaTile: {
    width: '48%',
    padding: spacing.sm,
    borderRadius: radius.md,
    gap: 3,
  },
  quickList: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  parsedBox: {
    marginTop: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  coverImage: {
    width: '100%',
    height: 168,
  },
  previewMeta: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    gap: 6,
  },
  consentBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: spacing.md,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
});
