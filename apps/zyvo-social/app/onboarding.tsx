import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ExternalLink,
  Globe,
  HeartPulse,
  Hotel,
  Mail,
  MapPin,
  Palette,
  RefreshCw,
  Scissors,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  Utensils,
  Wallet,
  Wand2,
} from 'lucide-react-native';
import type {
  AiWelcomePayload,
  BusinessCategoryId,
  CountryOption,
  DiscoveredCompanyChoice,
  GooglePlaceAddressDetails,
  MarketingGoalId,
  RegionOption,
  SocialContent,
  SocialPlatform,
  SupportedLanguage,
} from '@zyvo/social-contracts';
import { ApiError } from '../src/api/client';
import { GoogleAddressAutocomplete } from '../src/components/GoogleAddressAutocomplete';
import {
  OnboardingProgressHeader,
  OptionCard,
  OtpCodeInput,
} from '../src/components/OnboardingUI';
import { Button, Card, Chip, Input, Screen, StatusBadge } from '../src/components/ui';
import { apiClient, useAuthStore } from '../src/store/authStore';
import { openTokenizedWalletTopup } from '../src/utils/walletTopup';
import { radius, shadows, spacing, typography } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';

const DEMO_POST_IMAGE = require('../assets/demo/espresso.jpg');

type OnboardingStep =
  | 'email'
  | 'otp'
  | 'discovered'
  | 'select_company'
  | 'invitation_required'
  | 'intro_new'
  | 'business_name'
  | 'category'
  | 'goals'
  | 'location'
  | 'identity'
  | 'confirm'
  | 'ai_welcome'
  | 'auto_setup'
  | 'connect_social'
  | 'first_post'
  | 'first_post_result';

const CATEGORIES: Array<{
  id: BusinessCategoryId;
  pt: string;
  en: string;
  subPt: string;
  subEn: string;
  icon: (color: string) => React.ReactNode;
}> = [
  { id: 'restaurant', pt: 'Restaurante e alimentação', en: 'Restaurant & Food', subPt: 'Cafés, restaurantes, pastelarias', subEn: 'Cafes, dining, bakeries', icon: (c) => <Utensils size={19} color={c} /> },
  { id: 'beauty_salon', pt: 'Beleza e salão', en: 'Beauty & Salon', subPt: 'Estética, cabeleireiro, spa', subEn: 'Skincare, hair, spa', icon: (c) => <Sparkles size={19} color={c} /> },
  { id: 'barbershop', pt: 'Barbearia', en: 'Barbershop', subPt: 'Cortes, barba e cuidados masculinos', subEn: 'Grooming & barbering', icon: (c) => <Scissors size={19} color={c} /> },
  { id: 'health_wellness', pt: 'Saúde e bem-estar', en: 'Health & Wellness', subPt: 'Clínicas, ginásios, fisioterapia', subEn: 'Clinics, fitness, wellness', icon: (c) => <HeartPulse size={19} color={c} /> },
  { id: 'retail_shop', pt: 'Loja e comércio', en: 'Retail & Shop', subPt: 'Moda, eletrónica, retalho local', subEn: 'Fashion, electronics, local retail', icon: (c) => <Store size={19} color={c} /> },
  { id: 'professional_services', pt: 'Serviços profissionais', en: 'Professional Services', subPt: 'Consultoria, contabilidade, jurídico', subEn: 'Consulting, accounting, legal', icon: (c) => <Briefcase size={19} color={c} /> },
  { id: 'hospitality', pt: 'Hotelaria', en: 'Hospitality', subPt: 'Hotéis, alojamento local, turismo', subEn: 'Hotels, stays, travel', icon: (c) => <Hotel size={19} color={c} /> },
  { id: 'education', pt: 'Educação', en: 'Education', subPt: 'Escolas, formação, cursos', subEn: 'Schools, academies, coaching', icon: (c) => <BookOpen size={19} color={c} /> },
  { id: 'ecommerce', pt: 'E-commerce', en: 'E-commerce', subPt: 'Loja online e entregas', subEn: 'Online store & delivery', icon: (c) => <ShoppingCart size={19} color={c} /> },
  { id: 'other', pt: 'Outro', en: 'Other', subPt: 'Outro setor de atividade', subEn: 'Another industry', icon: (c) => <Building2 size={19} color={c} /> },
];

const GOALS: Array<{
  id: MarketingGoalId;
  pt: string;
  en: string;
  subPt: string;
  subEn: string;
  icon: (color: string) => React.ReactNode;
}> = [
  { id: 'attract_clients', pt: 'Atrair novos clientes', en: 'Attract new customers', subPt: 'Aumentar visitas à loja e contactos', subEn: 'Drive foot traffic & inquiries', icon: (c) => <Users size={18} color={c} /> },
  { id: 'increase_sales', pt: 'Aumentar as vendas', en: 'Increase sales', subPt: 'Converter seguidores em compras', subEn: 'Convert followers into buyers', icon: (c) => <TrendingUp size={18} color={c} /> },
  { id: 'promote_products', pt: 'Promover produtos e serviços', en: 'Promote products & services', subPt: 'Destacar catálogo e novidades', subEn: 'Spotlight catalog & launches', icon: (c) => <ShoppingBag size={18} color={c} /> },
  { id: 'increase_visibility', pt: 'Aumentar a visibilidade', en: 'Grow brand visibility', subPt: 'Alcançar mais pessoas na tua região', subEn: 'Reach more people locally', icon: (c) => <Globe size={18} color={c} /> },
  { id: 'professional_presence', pt: 'Criar uma presença profissional', en: 'Build a professional presence', subPt: 'Identidade cuidada e consistente', subEn: 'Polished, consistent brand feed', icon: (c) => <Sparkles size={18} color={c} /> },
  { id: 'keep_clients_informed', pt: 'Manter os clientes informados', en: 'Keep customers informed', subPt: 'Horários, avisos e promoções', subEn: 'Hours, updates & offers', icon: (c) => <Calendar size={18} color={c} /> },
];

const BRAND_SWATCHES = ['#5E48FF', '#121216', '#E1306C', '#059669', '#D97706', '#FF5C39'];

const FALLBACK_COUNTRIES: CountryOption[] = [
  { id: 1, code: 'AO', name: 'Angola', suggested_language: 'pt' },
  { id: 2, code: 'PT', name: 'Portugal', suggested_language: 'pt' },
  { id: 3, code: 'BR', name: 'Brasil', suggested_language: 'pt' },
  { id: 4, code: 'MZ', name: 'Moçambique', suggested_language: 'pt' },
  { id: 5, code: 'CV', name: 'Cabo Verde', suggested_language: 'pt' },
  { id: 6, code: 'US', name: 'United States', suggested_language: 'en' },
];

const SOCIAL_CHANNELS: Array<{
  id: SocialPlatform;
  name: string;
  mark: string;
  color: string;
  benefitPt: string;
  benefitEn: string;
}> = [
  {
    id: 'google_business_profile',
    name: 'Google Business Profile',
    mark: 'G',
    color: '#1A73E8',
    benefitPt: 'Aparece nas pesquisas do Google e Maps com novidades e ofertas.',
    benefitEn: 'Show up on Google Search & Maps with fresh updates and offers.',
  },
  {
    id: 'instagram_professional',
    name: 'Instagram Professional',
    mark: 'IG',
    color: '#E1306C',
    benefitPt: 'Publica fotos, carrosséis e Reels com legendas prontas.',
    benefitEn: 'Publish photos, carousels, and Reels with tailored captions.',
  },
  {
    id: 'facebook_page',
    name: 'Facebook Pages',
    mark: 'f',
    color: '#1877F2',
    benefitPt: 'Alcança clientes locais e partilha campanhas automaticamente.',
    benefitEn: 'Reach local communities and share campaigns automatically.',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    mark: '♪',
    color: '#121216',
    benefitPt: 'Prepara vídeos curtos e tendências adaptadas ao teu setor.',
    benefitEn: 'Prepare short-form video hooks tailored to your niche.',
  },
];

const STEP_INDEX: Partial<Record<OnboardingStep, number>> = {
  intro_new: 1,
  business_name: 2,
  category: 3,
  goals: 4,
  location: 5,
  identity: 6,
  confirm: 7,
};

export default function OnboardingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ step?: string; state?: string }>();
  const {
    language,
    setLanguage,
    company,
    onboardingEmail,
    onboardingToken,
    onboardingDraft,
    discoveredCompanies,
    aiWelcome,
    setOnboardingState,
    setAuthenticatedSession,
  } = useAuthStore();
  const { colors, isDark } = useTheme();
  const pt = language === 'pt';

  const initialStep = (params.step as OnboardingStep) || 'email';
  const [step, setStep] = useState<OnboardingStep>(initialStep);
  const [email, setEmail] = useState(onboardingEmail || onboardingDraft.email || '');
  const [otpCode, setOtpCode] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(45);
  const [otpError, setOtpError] = useState<string | null>(
    params.state === 'error'
      ? pt
        ? 'Código incorreto. Verifica o email e tenta novamente (restam 3 tentativas).'
        : 'Incorrect code. Please check your email and try again (3 attempts remaining).'
      : null
  );

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [invitationMsg, setInvitationMsg] = useState<string | null>(null);

  // Guided business creation state
  const [businessName, setBusinessName] = useState(onboardingDraft.business_name || '');
  const [category, setCategory] = useState<string>(onboardingDraft.business_category || 'restaurant');
  const [categoryQuery, setCategoryQuery] = useState('');
  const [goals, setGoals] = useState<string[]>(
    onboardingDraft.goals && onboardingDraft.goals.length > 0 ? onboardingDraft.goals : ['attract_clients', 'increase_sales']
  );
  const [countries, setCountries] = useState<CountryOption[]>(FALLBACK_COUNTRIES);
  const [regions, setRegions] = useState<RegionOption[]>([
    { id: 1, code: 'luanda', name: 'Luanda' },
    { id: 2, code: 'benguela', name: 'Benguela' },
    { id: 3, code: 'huambo', name: 'Huambo' },
    { id: 4, code: 'huila', name: 'Huíla' },
  ]);
  const [countryCode, setCountryCode] = useState(onboardingDraft.country_code || 'AO');
  const [countryName, setCountryName] = useState(onboardingDraft.country_name || 'Angola');
  const [region, setRegion] = useState(onboardingDraft.region || 'Luanda');
  const [city, setCity] = useState(onboardingDraft.city || 'Luanda');
  const [googleAddressQuery, setGoogleAddressQuery] = useState('');
  const [verifiedGooglePlace, setVerifiedGooglePlace] = useState<GooglePlaceAddressDetails | null>(null);
  const [brandLang, setBrandLang] = useState<SupportedLanguage>(onboardingDraft.language || 'pt');
  const [websiteUrl, setWebsiteUrl] = useState(onboardingDraft.website_url || '');
  const [brandColor, setBrandColor] = useState(onboardingDraft.primary_color || '#5E48FF');

  // Post-creation AI Welcome & First Post state
  const [welcomeData, setWelcomeData] = useState<AiWelcomePayload | null>(aiWelcome);
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(
    discoveredCompanies[0]?.company_id ?? null
  );
  const [firstPostPrompt, setFirstPostPrompt] = useState('');
  const [firstPostPlatforms, setFirstPostPlatforms] = useState<SocialPlatform[]>([
    'instagram_professional',
    'facebook_page',
    'google_business_profile',
  ]);
  const [generatedPost, setGeneratedPost] = useState<SocialContent | null>(null);
  const [insufficientBalance, setInsufficientBalance] = useState<{
    message: string;
    topupUrl: string;
  } | null>(
    params.state === 'insufficient_balance'
      ? {
          message: pt
            ? 'Saldo insuficiente na carteira do ZYVO Comercial para esta geração de IA (custo estimado: USD 0.25).'
            : 'Insufficient balance in your ZYVO Commercial wallet for this AI generation (estimated cost: USD 0.25).',
          topupUrl: 'https://app.zyvoerp.com/wallet',
        }
      : null
  );
  const [connectedMap, setConnectedMap] = useState<Record<string, boolean>>({});
  const [idempotencyKey] = useState(() => `zyvo-reg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    if (params.step && params.step !== step) {
      setStep(params.step as OnboardingStep);
    }
    if (params.state === 'error') {
      setOtpCode('482910');
      setOtpError(
        pt
          ? 'Código incorreto. Verifica o email e tenta novamente (restam 3 tentativas).'
          : 'Incorrect code. Please check your email and try again (3 attempts remaining).'
      );
    }
    if (params.state === 'insufficient_balance') {
      setInsufficientBalance({
        message: pt
          ? 'Saldo insuficiente na carteira do ZYVO Comercial para esta geração de IA (custo estimado: USD 0.25).'
          : 'Insufficient balance in your ZYVO Commercial wallet for this AI generation (estimated cost: USD 0.25).',
        topupUrl: 'https://app.zyvoerp.com/wallet',
      });
    }
  }, [params.step, params.state, pt]);

  useEffect(() => {
    if (step !== 'otp' || otpCooldown <= 0) return;
    const timer = setInterval(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [step, otpCooldown]);

  useEffect(() => {
    if (step === 'location') {
      apiClient
        .getCountries()
        .then((res) => {
          if (res.countries && res.countries.length > 0) {
            setCountries(res.countries);
          }
        })
        .catch(() => undefined);
    }
  }, [step]);

  useEffect(() => {
    if (step === 'location' && countryCode) {
      apiClient
        .getRegions(countryCode)
        .then((res) => {
          if (res.regions && res.regions.length > 0) {
            setRegions(res.regions);
          }
        })
        .catch(() => undefined);
    }
  }, [step, countryCode]);

  useEffect(() => {
    if ((step === 'ai_welcome' || step === 'auto_setup' || step === 'first_post') && !welcomeData) {
      apiClient
        .getAiWelcome()
        .then((res) => {
          setWelcomeData(res);
          if (!firstPostPrompt) setFirstPostPrompt(res.first_post_prompt);
        })
        .catch(() => {
          const fallbackName = businessName || company?.name || 'ZYVO Roasters';
          setWelcomeData({
            greeting: pt
              ? `Olá! Vamos preparar a presença digital de ${fallbackName}.`
              : `Hello! Let's build ${fallbackName}'s digital presence.`,
            summary: pt
              ? 'Já analisámos o perfil do teu negócio no ZYVO Comercial. Podemos começar por criar a tua primeira publicação.'
              : 'We analyzed your business profile in ZYVO Commercial. Let us create your very first post right now.',
            company_name: fallbackName,
            business_category: category,
            goals,
            products_found: 3,
            connected_accounts: 0,
            recommended_platforms: ['instagram', 'google_business', 'facebook', 'tiktok'],
            content_pillars: pt
              ? ['Produtos e serviços em destaque', 'Bastidores e confiança da marca', 'Ofertas e novidades locais']
              : ['Featured products & services', 'Behind-the-scenes brand trust', 'Local offers & updates'],
            suggested_schedule: { posts_per_week: 3, best_days: ['mon', 'wed', 'fri'], best_time: '10:00' },
            first_post_prompt: pt
              ? `Cria uma publicação envolvente de apresentação de ${fallbackName} convidando novos clientes a conhecer as nossas novidades.`
              : `Create an engaging launch post introducing ${fallbackName} and inviting new customers to visit.`,
          });
        });
    }
  }, [step, welcomeData, businessName, company?.name, category, goals, pt, firstPostPrompt]);

  useEffect(() => {
    if (welcomeData && !firstPostPrompt) {
      setFirstPostPrompt(welcomeData.first_post_prompt);
    }
  }, [welcomeData, firstPostPrompt]);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return CATEGORIES;
    return CATEGORIES.filter(
      (c) => c.pt.toLowerCase().includes(q) || c.en.toLowerCase().includes(q) || c.subPt.toLowerCase().includes(q)
    );
  }, [categoryQuery]);

  const persistDraftStep = async (nextStep: OnboardingStep) => {
    const draft = {
      email: email.trim(),
      current_step: nextStep,
      business_name: businessName.trim(),
      business_category: category,
      goals,
      country_code: countryCode,
      country_name: countryName,
      region,
      city,
      language: brandLang,
      website_url: websiteUrl.trim(),
      primary_color: brandColor,
    };
    await setOnboardingState({ draft });
    if (onboardingToken) {
      apiClient.saveOnboardingDraft(onboardingToken, draft).catch(() => undefined);
    }
    setStep(nextStep);
  };

  const handleRequestOtp = async () => {
    if (!emailValid || busy) return;
    setBusy(true);
    setErrorMsg(null);
    setOtpError(null);
    try {
      const res = await apiClient.requestOtp(email.trim(), language);
      await setOnboardingState({ email: email.trim() });
      setOtpCooldown(res.cooldown_seconds || 45);
      setOtpCode('');
      setStep('otp');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : pt ? 'Não foi possível enviar o código.' : 'Could not send code.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpCode.length < 6 || busy) return;
    setBusy(true);
    setOtpError(null);
    try {
      const res = await apiClient.verifyOtp(email.trim(), otpCode);
      if (res.resolution === 'authenticated' && res.token && res.user) {
        await setAuthenticatedSession({
          token: res.token,
          user: res.user,
          company: res.company ?? null,
          aiWelcome: res.ai_welcome ?? null,
        });
        if (res.ai_welcome) setWelcomeData(res.ai_welcome);
        setStep('discovered');
        return;
      }

      if (res.resolution === 'select_company' && res.onboarding_token && res.companies) {
        await setOnboardingState({
          token: res.onboarding_token,
          companies: res.companies,
        });
        setSelectedCompanyId(res.companies[0]?.company_id ?? null);
        setStep('select_company');
        return;
      }

      if (res.resolution === 'invitation_required') {
        setInvitationMsg(
          res.message ||
            (pt
              ? 'Este email pertence a uma empresa que requer autorização do administrador.'
              : 'This email belongs to a company that requires administrator approval.')
        );
        setStep('invitation_required');
        return;
      }

      if (res.resolution === 'onboarding_required' && res.onboarding_token) {
        await setOnboardingState({
          token: res.onboarding_token,
          draft: res.draft ?? {},
        });
        if (res.draft?.business_name) setBusinessName(res.draft.business_name);
        if (res.draft?.business_category) setCategory(res.draft.business_category);
        if (res.draft?.goals && res.draft.goals.length > 0) setGoals(res.draft.goals);
        if (res.draft?.country_code) setCountryCode(res.draft.country_code);
        if (res.draft?.region) setRegion(res.draft.region);
        if (res.draft?.city) setCity(res.draft.city);
        const resumeStep = (res.resumed && res.current_step ? res.current_step : 'intro_new') as OnboardingStep;
        setStep(resumeStep);
      }
    } catch (err) {
      setOtpError(
        err instanceof Error
          ? err.message
          : pt
            ? 'Código inválido ou expirado.'
            : 'Invalid or expired verification code.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSelectCompany = async () => {
    if (!selectedCompanyId || !onboardingToken || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.selectCompany(onboardingToken, selectedCompanyId);
      if (res.token && res.user) {
        await setAuthenticatedSession({
          token: res.token,
          user: res.user,
          company: res.company ?? null,
          aiWelcome: res.ai_welcome ?? null,
        });
        if (res.ai_welcome) setWelcomeData(res.ai_welcome);
        setStep('ai_welcome');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to select company.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteBusiness = async () => {
    if (busy) return;
    if (!onboardingToken) {
      setErrorMsg(
        pt
          ? 'Sessão de verificação em falta. Verifica o teu email primeiro.'
          : 'Verification session missing. Please verify your email first.'
      );
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.completeBusinessRegistration(onboardingToken, {
        business_name: businessName.trim() || 'Meu Negócio',
        business_category: category,
        goals,
        country_code: countryCode,
        country_name: countryName,
        region,
        city,
        language: brandLang,
        website_url: websiteUrl.trim() || undefined,
        primary_color: brandColor,
        idempotency_key: idempotencyKey,
      });
      await setAuthenticatedSession({
        token: res.token,
        user: res.user,
        company: res.company,
        aiWelcome: res.ai_welcome,
      });
      setWelcomeData(res.ai_welcome);
      setFirstPostPrompt(res.ai_welcome.first_post_prompt);
      setStep('ai_welcome');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : pt ? 'Erro ao criar empresa.' : 'Could not create business.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateFirstPost = async () => {
    if (busy) return;
    setBusy(true);
    setInsufficientBalance(null);
    setErrorMsg(null);
    try {
      const res = await apiClient.generateContent({
        instruction: firstPostPrompt || welcomeData?.first_post_prompt || 'Cria a primeira publicação do meu negócio',
        target_platforms: firstPostPlatforms,
        language: brandLang,
        content_format: 'post',
      });
      setGeneratedPost(res.data);
      setStep('first_post_result');
    } catch (err) {
      if (err instanceof ApiError && err.isInsufficientBalance) {
        setInsufficientBalance({
          message: err.message,
          topupUrl: err.topupUrl || 'https://app.zyvoerp.com/wallet',
        });
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : pt
              ? 'Serviço de IA temporariamente indisponível.'
              : 'AI service is currently unavailable.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleGoal = (id: string) => {
    setGoals((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));
  };

  const togglePlatform = (p: SocialPlatform) => {
    setFirstPostPlatforms((prev) =>
      prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]
    );
  };

  const activeCategoryObj = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];
  const displayCompanyName = businessName.trim() || welcomeData?.company_name || company?.name || 'Atelier Sol & Café';
  const companyChoices: DiscoveredCompanyChoice[] =
    discoveredCompanies.length > 0
      ? discoveredCompanies
      : [
          { company_id: 1, user_id: 1, name: 'ZYVO Roasters Luanda', role: 'owner_admin', city: 'Luanda', country: 'Angola' },
          { company_id: 2, user_id: 2, name: 'ZYVO Bakery Express', role: 'authorized_manager', city: 'Benguela', country: 'Angola' },
        ];

  return (
    <Screen scroll>
      {/* STEP: EMAIL */}
      {step === 'email' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader step={1} totalSteps={3} onBack={() => router.back()} />

          <View style={[styles.iconHalo, { backgroundColor: colors.accentSoft }]}>
            <Mail size={24} color={colors.accent} />
          </View>

          <Text style={[typography.display, { color: colors.textPrimary, marginTop: 18 }]}>
            {pt ? 'Qual é o teu email?' : "What's your email?"}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 8, marginBottom: 24 }]}>
            {pt
              ? 'Enviaremos um código de 6 dígitos. Se já tiveres empresa no ZYVO Comercial, ligamos tudo automaticamente.'
              : "We'll send a 6-digit code. If your business is already on ZYVO Commercial, we'll sync it automatically."}
          </Text>

          <Card style={styles.formCard}>
            <Input
              label={pt ? 'Email profissional ou pessoal' : 'Work or personal email'}
              placeholder="nome@teunegocio.com"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                setErrorMsg(null);
              }}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              error={errorMsg ?? undefined}
            />
          </Card>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Continuar' : 'Continue'}
              variant="primary"
              loading={busy}
              disabled={!emailValid}
              icon={<ArrowRight size={17} color={isDark ? '#121216' : '#FFFFFF'} />}
              onPress={() => void handleRequestOtp()}
            />
            <Text style={[typography.micro, { color: colors.textMuted, textAlign: 'center', marginTop: 10 }]}>
              {pt ? 'Sem palavras-passe longas · Verificação segura ZYVO' : 'Passwordless · Secure ZYVO verification'}
            </Text>
          </View>
        </View>
      )}

      {/* STEP: OTP */}
      {step === 'otp' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader step={2} totalSteps={3} onBack={() => setStep('email')} />

          <View style={[styles.iconHalo, { backgroundColor: colors.accentSoft }]}>
            <ShieldCheck size={24} color={colors.accent} />
          </View>

          <Text style={[typography.display, { color: colors.textPrimary, marginTop: 18 }]}>
            {pt ? 'Enviámos um código para o teu email.' : 'We sent a code to your email.'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 8, marginBottom: 24 }]}>
            {pt ? 'Introduz ou cola o código de 6 dígitos enviado para ' : 'Enter or paste the 6-digit code sent to '}
            <Text style={{ fontWeight: '700', color: colors.textPrimary }}>{email || 'carla@zyvoroasters.com'}</Text>
          </Text>

          <OtpCodeInput
            value={otpCode}
            onChange={(val) => {
              setOtpCode(val);
              setOtpError(null);
            }}
            hasError={Boolean(otpError)}
          />

          {otpError ? (
            <View style={[styles.alertBanner, { backgroundColor: colors.dangerBg, marginTop: 16 }]}>
              <AlertCircle size={18} color={colors.danger} />
              <Text style={[typography.caption, { color: colors.danger, flex: 1 }]}>{otpError}</Text>
            </View>
          ) : null}

          <View style={styles.otpMetaRow}>
            <Pressable
              disabled={otpCooldown > 0 || busy}
              onPress={() => void handleRequestOtp()}
            >
              <Text
                style={[
                  typography.caption,
                  {
                    color: otpCooldown > 0 ? colors.textMuted : colors.accent,
                    fontWeight: '600',
                  },
                ]}
              >
                {otpCooldown > 0
                  ? pt
                    ? `Reenviar código em ${otpCooldown}s`
                    : `Resend code in ${otpCooldown}s`
                  : pt
                    ? 'Reenviar código agora'
                    : 'Resend code now'}
              </Text>
            </Pressable>

            <Pressable onPress={() => setStep('email')}>
              <Text style={[typography.caption, { color: colors.textSecondary, fontWeight: '600' }]}>
                {pt ? 'Corrigir email' : 'Change email'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Confirmar código' : 'Verify code'}
              variant="spark"
              loading={busy}
              disabled={otpCode.length < 6}
              onPress={() => void handleVerifyOtp()}
            />
          </View>
        </View>
      )}

      {/* STEP: DISCOVERED EXISTING COMPANY */}
      {step === 'discovered' && (
        <View style={styles.stepWrap}>
          <View style={[styles.darkHeroCard, { backgroundColor: colors.navy }]}>
            <View style={styles.aiBadgeRow}>
              <Sparkles size={13} color="#C4BAFF" />
              <Text style={styles.aiBadgeText}>
                {pt ? 'ZYVO COMERCIAL · SINCRONIZADO' : 'ZYVO COMMERCIAL · SYNCED'}
              </Text>
            </View>

            <View style={styles.discoveredCompanyRow}>
              <View style={styles.companyMonogram}>
                <Text style={styles.companyMonogramText}>
                  {(company?.name || 'Z').slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.hero, { color: '#FAF9F6' }]}>
                  {company?.name || 'ZYVO Roasters'}
                </Text>
                <Text style={[typography.caption, { color: '#A1A0AA', marginTop: 2 }]}>
                  {pt ? 'Proprietário autorizado · Perfil recuperado' : 'Authorized owner · Profile synced'}
                </Text>
              </View>
            </View>

            <View style={styles.syncStatsRow}>
              <View style={styles.syncStatBox}>
                <Text style={styles.syncStatValue}>{welcomeData?.products_found ?? 3}</Text>
                <Text style={styles.syncStatLabel}>{pt ? 'Produtos' : 'Products'}</Text>
              </View>
              <View style={styles.syncStatBox}>
                <Text style={styles.syncStatValue}>100%</Text>
                <Text style={styles.syncStatLabel}>{pt ? 'Marca pronta' : 'Brand ready'}</Text>
              </View>
              <View style={styles.syncStatBox}>
                <Text style={styles.syncStatValue}>0</Text>
                <Text style={styles.syncStatLabel}>{pt ? 'Formulários' : 'Extra forms'}</Text>
              </View>
            </View>
          </View>

          <Card>
            <View style={styles.checkListRow}>
              <CheckCircle2 size={18} color={colors.success} />
              <Text style={[typography.body, { color: colors.textPrimary, flex: 1 }]}>
                {pt
                  ? 'Não precisas de preencher nada novamente — importámos os dados reais da tua empresa.'
                  : 'No repeated forms — we synced your real business data automatically.'}
              </Text>
            </View>
          </Card>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Continuar para o assistente IA' : 'Continue to AI Assistant'}
              variant="spark"
              icon={<ArrowRight size={17} color="#FFFFFF" />}
              onPress={() => setStep('ai_welcome')}
            />
            <View style={{ marginTop: 10 }}>
              <Button
                label={pt ? 'Completar perfil no Marketplace' : 'Complete Marketplace Profile'}
                variant="secondary"
                icon={<Store size={16} color={colors.accent} />}
                onPress={() => router.push('/marketplace-onboarding?mode=existing')}
              />
            </View>
          </View>
        </View>
      )}

      {/* STEP: MULTI-COMPANY SELECTOR */}
      {step === 'select_company' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader step={3} totalSteps={3} onBack={() => setStep('email')} />
          <Text style={[typography.display, { color: colors.textPrimary }]}>
            {pt ? 'Escolhe o teu negócio' : 'Choose your business'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 8, marginBottom: 20 }]}>
            {pt
              ? 'Encontrámos várias empresas associadas ao teu email no ZYVO Comercial.'
              : 'We found multiple companies linked to your email in ZYVO Commercial.'}
          </Text>

          <View style={{ gap: 12 }}>
            {companyChoices.map((c) => {
              const selected = selectedCompanyId === c.company_id;
              return (
                <OptionCard
                  key={c.company_id}
                  title={c.name}
                  subtitle={`${c.city || 'Luanda'}${c.country ? `, ${c.country}` : ''}`}
                  badge={c.role === 'owner_admin' ? (pt ? 'Admin' : 'Admin') : pt ? 'Gestor' : 'Manager'}
                  selected={selected}
                  icon={<Building2 size={18} color={selected ? '#FFFFFF' : colors.textPrimary} />}
                  onPress={() => setSelectedCompanyId(c.company_id)}
                />
              );
            })}
          </View>

          {errorMsg ? (
            <Text style={[typography.caption, { color: colors.danger, marginTop: 12 }]}>{errorMsg}</Text>
          ) : null}

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Entrar nesta empresa' : 'Continue with selected business'}
              variant="primary"
              loading={busy}
              disabled={!selectedCompanyId}
              onPress={() => void handleSelectCompany()}
            />
          </View>
        </View>
      )}

      {/* STEP: INVITATION REQUIRED (ANTI-TAKEOVER) */}
      {step === 'invitation_required' && (
        <View style={styles.stepWrap}>
          <View style={[styles.iconHalo, { backgroundColor: colors.warningBg }]}>
            <ShieldCheck size={24} color={colors.warning} />
          </View>
          <Text style={[typography.hero, { color: colors.textPrimary, marginTop: 18 }]}>
            {pt ? 'Autorização necessária' : 'Administrator approval required'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 10 }]}>
            {invitationMsg ||
              (pt
                ? 'O teu email está associado a uma empresa no ZYVO Comercial sem permissão de gestão de marketing. Pede um convite ao administrador.'
                : 'Your email is linked to a company without marketing management permission. Ask your administrator for an invitation.')}
          </Text>
          <View style={styles.footerCta}>
            <Button label={pt ? 'Usar outro email' : 'Use another email'} onPress={() => setStep('email')} />
          </View>
        </View>
      )}

      {/* STEP: INTRO NEW BUSINESS */}
      {step === 'intro_new' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader step={1} totalSteps={7} onBack={() => setStep('email')} />

          <View style={[styles.darkHeroCard, { backgroundColor: colors.navy }]}>
            <View style={styles.aiBadgeRow}>
              <Sparkles size={13} color="#C4BAFF" />
              <Text style={styles.aiBadgeText}>
                {pt ? 'CONFIGURAÇÃO IA · 60 SEG' : 'AI SETUP · 60 SEC'}
              </Text>
            </View>
            <Text style={[typography.display, { color: '#FAF9F6', marginTop: 14 }]}>
              {pt ? 'Vamos preparar o espaço digital do teu negócio.' : "Let's set up your business marketing space."}
            </Text>
            <Text style={[typography.body, { color: '#B8B7C2', marginTop: 10 }]}>
              {pt
                ? 'Responde a poucas perguntas rápidas. A IA trata da estratégia, identidade e da tua primeira publicação.'
                : 'Answer a few quick questions. AI handles your strategy, brand voice, and first campaign.'}
            </Text>
          </View>

          <Card style={{ gap: 14 }}>
            {[
              { n: '1', t: pt ? 'Conhecer o teu negócio' : 'Tell us about your business', s: pt ? 'Nome, setor e objetivos' : 'Name, category & goals' },
              { n: '2', t: pt ? 'IA prepara a estratégia' : 'AI crafts your strategy', s: pt ? 'Pilares, redes e horários ideais' : 'Pillars, channels & timing' },
              { n: '3', t: pt ? 'Primeira publicação pronta' : 'Your first post ready', s: pt ? 'Adaptada para publicar em minutos' : 'Adapted and ready to publish' },
            ].map((item) => (
              <View key={item.n} style={styles.milestoneRow}>
                <View style={[styles.milestoneDot, { backgroundColor: colors.accentSoft }]}>
                  <Text style={[typography.h3, { color: colors.accent }]}>{item.n}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>{item.t}</Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>{item.s}</Text>
                </View>
              </View>
            ))}
          </Card>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Começar agora' : 'Start setup'}
              variant="spark"
              icon={<ArrowRight size={17} color="#FFFFFF" />}
              onPress={() => void persistDraftStep('business_name')}
            />
          </View>
        </View>
      )}

      {/* STEP: BUSINESS NAME */}
      {step === 'business_name' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader step={2} totalSteps={7} onBack={() => setStep('intro_new')} />

          <Text style={[typography.display, { color: colors.textPrimary }]}>
            {pt ? 'Como se chama o teu negócio?' : "What's your business name?"}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 8, marginBottom: 22 }]}>
            {pt
              ? 'Usaremos este nome nas legendas, assinaturas e identidade da tua marca.'
              : 'We will use this name across your captions, brand signature, and previews.'}
          </Text>

          <Card style={styles.formCard}>
            <Input
              label={pt ? 'Nome comercial' : 'Business name'}
              placeholder={pt ? 'Ex: Atelier Sol & Café' : 'e.g. Sol & Coffee Studio'}
              value={businessName}
              onChangeText={setBusinessName}
            />
          </Card>

          <Text style={[typography.micro, { color: colors.textMuted, marginTop: 18, marginBottom: 10 }]}>
            {pt ? 'EXEMPLOS RÁPIDOS' : 'QUICK EXAMPLES'}
          </Text>
          <View style={styles.chipWrap}>
            {['Atelier Sol & Café', 'Barbearia Nobre', 'Clínica Vida Plena', 'Moda Atlântico'].map((ex) => (
              <Chip
                key={ex}
                label={ex}
                selected={businessName === ex}
                onPress={() => setBusinessName(ex)}
              />
            ))}
          </View>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Continuar' : 'Continue'}
              variant="primary"
              disabled={businessName.trim().length < 2}
              icon={<ArrowRight size={17} color={isDark ? '#121216' : '#FFFFFF'} />}
              onPress={() => void persistDraftStep('category')}
            />
          </View>
        </View>
      )}

      {/* STEP: BUSINESS CATEGORY */}
      {step === 'category' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader step={3} totalSteps={7} onBack={() => setStep('business_name')} />

          <Text style={[typography.display, { color: colors.textPrimary }]}>
            {pt ? 'Que tipo de negócio tens?' : 'What type of business do you run?'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 6, marginBottom: 16 }]}>
            {pt ? 'A IA adapta o tom, os visuais e as redes sociais ao teu setor.' : 'AI tailors tone, visuals, and channel advice to your industry.'}
          </Text>

          <View style={styles.searchWrap}>
            <Search size={16} color={colors.textMuted} style={styles.searchIcon} />
            <Input
              placeholder={pt ? 'Pesquisar categoria...' : 'Search categories...'}
              value={categoryQuery}
              onChangeText={setCategoryQuery}
            />
          </View>

          <View style={{ gap: 10, marginTop: 10 }}>
            {filteredCategories.map((c) => {
              const selected = category === c.id;
              return (
                <OptionCard
                  key={c.id}
                  compact
                  title={pt ? c.pt : c.en}
                  subtitle={pt ? c.subPt : c.subEn}
                  selected={selected}
                  icon={c.icon(selected ? '#FFFFFF' : colors.textPrimary)}
                  onPress={() => setCategory(c.id)}
                />
              );
            })}
          </View>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Continuar' : 'Continue'}
              variant="primary"
              icon={<ArrowRight size={17} color={isDark ? '#121216' : '#FFFFFF'} />}
              onPress={() => void persistDraftStep('goals')}
            />
          </View>
        </View>
      )}

      {/* STEP: GOALS */}
      {step === 'goals' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader step={4} totalSteps={7} onBack={() => setStep('category')} />

          <Text style={[typography.display, { color: colors.textPrimary }]}>
            {pt ? 'O que gostarias de conseguir?' : 'What are your main goals?'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 8, marginBottom: 18 }]}>
            {pt ? 'Podes escolher um ou vários objetivos para as tuas redes sociais.' : 'Select one or more goals for your social media marketing.'}
          </Text>

          <View style={{ gap: 10 }}>
            {GOALS.map((g) => {
              const selected = goals.includes(g.id);
              return (
                <OptionCard
                  key={g.id}
                  compact
                  title={pt ? g.pt : g.en}
                  subtitle={pt ? g.subPt : g.subEn}
                  selected={selected}
                  icon={g.icon(selected ? '#FFFFFF' : colors.textPrimary)}
                  onPress={() => toggleGoal(g.id)}
                />
              );
            })}
          </View>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Continuar' : 'Continue'}
              variant="primary"
              disabled={goals.length === 0}
              icon={<ArrowRight size={17} color={isDark ? '#121216' : '#FFFFFF'} />}
              onPress={() => void persistDraftStep('location')}
            />
          </View>
        </View>
      )}

      {/* STEP: LOCATION */}
      {step === 'location' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader step={5} totalSteps={7} onBack={() => setStep('goals')} />

          <View style={[styles.iconHalo, { backgroundColor: colors.accentSoft }]}>
            <MapPin size={22} color={colors.accent} />
          </View>

          <Text style={[typography.display, { color: colors.textPrimary, marginTop: 14 }]}>
            {pt ? 'Onde atua o teu negócio?' : 'Where is your business located?'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 6, marginBottom: 18 }]}>
            {pt
              ? 'Usamos esta localização para sugerir idioma, horários locais e SEO no Google Business.'
              : 'Used to personalize language, local posting times, and Google Business SEO.'}
          </Text>

          <Card style={{ gap: 16 }}>
            <GoogleAddressAutocomplete
              mode="onboarding"
              label={pt ? 'Pesquisar endereço exato (Google Maps)' : 'Search exact address (Google Maps)'}
              placeholder={pt ? 'Ex.: Rua da Missão 45, Luanda...' : 'e.g. 45 Mission St, Luanda...'}
              value={googleAddressQuery}
              onChangeText={(text) => {
                setGoogleAddressQuery(text);
                setVerifiedGooglePlace(null);
              }}
              countryCode={countryCode}
              language={brandLang}
              verifiedAddress={verifiedGooglePlace}
              onSelectAddress={(details) => {
                setVerifiedGooglePlace(details);
                if (details.country_code) setCountryCode(details.country_code);
                if (details.country) setCountryName(details.country);
                if (details.state) setRegion(details.state);
                if (details.city) setCity(details.city);
              }}
            />

            <View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 8 }]}>
                {pt ? 'País' : 'Country'}
              </Text>
              <View style={styles.chipWrap}>
                {countries.slice(0, 8).map((c) => (
                  <Chip
                    key={c.code}
                    label={c.name}
                    selected={countryCode === c.code}
                    onPress={() => {
                      setCountryCode(c.code);
                      setCountryName(c.name);
                      setBrandLang(c.suggested_language);
                    }}
                  />
                ))}
              </View>
            </View>

            <View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 8 }]}>
                {pt ? 'Província / Estado' : 'Province / State'}
              </Text>
              <View style={styles.chipWrap}>
                {regions.slice(0, 6).map((r) => (
                  <Chip
                    key={r.code}
                    label={r.name}
                    selected={region === r.name}
                    onPress={() => {
                      setRegion(r.name);
                      setCity(r.name);
                    }}
                  />
                ))}
              </View>
            </View>

            <Input
              label={pt ? 'Cidade principal' : 'Main city'}
              placeholder="Luanda"
              value={city}
              onChangeText={setCity}
            />
          </Card>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Continuar' : 'Continue'}
              variant="primary"
              icon={<ArrowRight size={17} color={isDark ? '#121216' : '#FFFFFF'} />}
              onPress={() => void persistDraftStep('identity')}
            />
          </View>
        </View>
      )}

      {/* STEP: LANGUAGE & BRAND IDENTITY */}
      {step === 'identity' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader
            step={6}
            totalSteps={7}
            onBack={() => setStep('location')}
            rightLabel={pt ? 'Saltar' : 'Skip'}
            onRightPress={() => void persistDraftStep('confirm')}
          />

          <View style={[styles.iconHalo, { backgroundColor: colors.accentSoft }]}>
            <Palette size={22} color={colors.accent} />
          </View>

          <Text style={[typography.display, { color: colors.textPrimary, marginTop: 14 }]}>
            {pt ? 'Idioma e identidade' : 'Language & brand style'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 6, marginBottom: 18 }]}>
            {pt
              ? 'Sugerimos o idioma automaticamente. Podes personalizar a cor ou adicionar o website agora ou mais tarde.'
              : 'We suggested your language automatically. Website and colors are optional.'}
          </Text>

          <Card style={{ gap: 18 }}>
            <View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 8 }]}>
                {pt ? 'Idioma principal das publicações (sugerido pela IA)' : 'Primary content language (AI suggested)'}
              </Text>
              <View style={styles.chipWrap}>
                <Chip
                  label="Português"
                  selected={brandLang === 'pt'}
                  onPress={() => {
                    setBrandLang('pt');
                    void setLanguage('pt');
                  }}
                />
                <Chip
                  label="English"
                  selected={brandLang === 'en'}
                  onPress={() => {
                    setBrandLang('en');
                    void setLanguage('en');
                  }}
                />
              </View>
            </View>

            <Input
              label={pt ? 'Website (opcional)' : 'Website (optional)'}
              placeholder="https://teunegocio.com"
              value={websiteUrl}
              onChangeText={setWebsiteUrl}
              autoCapitalize="none"
            />

            <View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 10 }]}>
                {pt ? 'Cor de destaque da marca (opcional)' : 'Brand accent color (optional)'}
              </Text>
              <View style={styles.swatchRow}>
                {BRAND_SWATCHES.map((hex) => {
                  const active = brandColor === hex;
                  return (
                    <Pressable
                      key={hex}
                      onPress={() => setBrandColor(hex)}
                      style={[
                        styles.swatchDot,
                        { backgroundColor: hex },
                        active && { borderWidth: 3, borderColor: colors.textPrimary, transform: [{ scale: 1.1 }] },
                      ]}
                    >
                      {active ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </Card>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Rever e criar espaço' : 'Review & create workspace'}
              variant="primary"
              icon={<ArrowRight size={17} color={isDark ? '#121216' : '#FFFFFF'} />}
              onPress={() => void persistDraftStep('confirm')}
            />
          </View>
        </View>
      )}

      {/* STEP: CONFIRM BUSINESS CREATION */}
      {step === 'confirm' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader step={7} totalSteps={7} onBack={() => setStep('identity')} />

          <Text style={[typography.display, { color: colors.textPrimary }]}>
            {pt ? 'Tudo pronto para começar' : 'Ready to launch your studio'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 6, marginBottom: 20 }]}>
            {pt
              ? 'Vamos criar o espaço do teu negócio no ZYVO Comercial e preparar o teu assistente de IA.'
              : 'We will create your business workspace in ZYVO Commercial and initialize your AI assistant.'}
          </Text>

          <Card style={{ gap: 14 }}>
            <View style={styles.summaryBrandRow}>
              <View style={[styles.summarySwatch, { backgroundColor: brandColor }]}>
                <Text style={styles.companyMonogramText}>{displayCompanyName.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h1, { color: colors.textPrimary }]}>{displayCompanyName}</Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {pt ? activeCategoryObj.pt : activeCategoryObj.en}
                </Text>
              </View>
            </View>

            <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />

            <View style={styles.summaryLine}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>{pt ? 'Localização' : 'Location'}</Text>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {city || region}, {countryName}
              </Text>
            </View>
            <View style={styles.summaryLine}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>{pt ? 'Idioma IA' : 'AI Language'}</Text>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {brandLang === 'pt' ? 'Português' : 'English'}
              </Text>
            </View>
            <View style={styles.summaryLine}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>{pt ? 'Objetivos' : 'Goals'}</Text>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {goals.length} {pt ? 'selecionados' : 'selected'}
              </Text>
            </View>
          </Card>

          {errorMsg ? (
            <View style={[styles.alertBanner, { backgroundColor: colors.dangerBg, marginTop: 12 }]}>
              <AlertCircle size={18} color={colors.danger} />
              <Text style={[typography.caption, { color: colors.danger, flex: 1 }]}>{errorMsg}</Text>
            </View>
          ) : null}

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Criar espaço do negócio' : 'Create business workspace'}
              variant="spark"
              loading={busy}
              icon={<Sparkles size={17} color="#FFFFFF" />}
              onPress={() => void handleCompleteBusiness()}
            />
          </View>
        </View>
      )}

      {/* STEP: AI WELCOME ASSISTANT */}
      {step === 'ai_welcome' && (
        <View style={styles.stepWrap}>
          <View style={[styles.darkHeroCard, { backgroundColor: colors.navy }]}>
            <View style={styles.aiBadgeRow}>
              <Sparkles size={13} color="#C4BAFF" />
              <Text style={styles.aiBadgeText}>{pt ? 'ASSISTENTE IA ZYVO' : 'ZYVO AI ASSISTANT'}</Text>
            </View>
            <Text style={[typography.display, { color: '#FAF9F6', marginTop: 14 }]}>
              {welcomeData?.greeting ||
                (pt
                  ? `Olá! Vamos preparar a presença digital de ${displayCompanyName}.`
                  : `Hello! Let's build ${displayCompanyName}'s digital presence.`)}
            </Text>
            <Text style={[typography.body, { color: '#B8B7C2', marginTop: 10, lineHeight: 22 }]}>
              {welcomeData?.summary ||
                (pt
                  ? 'Já analisei as informações da tua empresa. Preparei recomendações de redes sociais, pilares de conteúdo e a tua primeira publicação.'
                  : 'I analyzed your business profile and prepared tailored channels, content pillars, and your first post.')}
            </Text>
          </View>

          <Card style={{ gap: 12 }}>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>
              {pt ? 'O que preparei para ti' : 'What I prepared for you'}
            </Text>
            <View style={styles.checkListRow}>
              <CheckCircle2 size={18} color={colors.success} />
              <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>
                {pt ? 'Identidade inicial e tom de voz configurados' : 'Initial brand identity and tone of voice ready'}
              </Text>
            </View>
            <View style={styles.checkListRow}>
              <CheckCircle2 size={18} color={colors.success} />
              <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>
                {pt
                  ? `${welcomeData?.recommended_platforms?.length ?? 4} redes sociais recomendadas para o teu setor`
                  : `${welcomeData?.recommended_platforms?.length ?? 4} recommended channels for your niche`}
              </Text>
            </View>
            <View style={styles.checkListRow}>
              <CheckCircle2 size={18} color={colors.success} />
              <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>
                {pt ? 'Calendário semanal inteligente sugerido' : 'Smart weekly editorial rhythm suggested'}
              </Text>
            </View>
          </Card>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Ver plano sugerido pela IA' : 'See AI setup suggestions'}
              variant="spark"
              icon={<ArrowRight size={17} color="#FFFFFF" />}
              onPress={() => setStep('auto_setup')}
            />
            <View style={{ marginTop: 10 }}>
              <Button
                label={pt ? 'Rever e ativar perfil Marketplace' : 'Review & Activate Marketplace Profile'}
                variant="secondary"
                icon={<Store size={16} color={colors.accent} />}
                onPress={() => router.push('/marketplace-onboarding?tab=overview')}
              />
            </View>
          </View>
        </View>
      )}

      {/* STEP: AUTO-SETUP SUGGESTIONS */}
      {step === 'auto_setup' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader step={1} totalSteps={3} onBack={() => setStep('ai_welcome')} />

          <Text style={[typography.display, { color: colors.textPrimary }]}>
            {pt ? 'Configuração sugerida' : 'Smart setup plan'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 6, marginBottom: 18 }]}>
            {pt
              ? 'Baseada nos dados reais do teu negócio — podes ajustar tudo depois.'
              : 'Tailored to your real business profile — editable anytime.'}
          </Text>

          <Card style={{ gap: 14, marginBottom: 14 }}>
            <View style={styles.rowBetween}>
              <Text style={[typography.h2, { color: colors.textPrimary }]}>
                {pt ? 'Pilares de conteúdo' : 'Content pillars'}
              </Text>
              <StatusBadge label="IA" tone="accent" />
            </View>
            {(welcomeData?.content_pillars ?? [
              'Produtos e serviços em destaque',
              'Bastidores e confiança da marca',
              'Ofertas e novidades locais',
            ]).map((pillar, i) => (
              <View key={i} style={styles.pillarRow}>
                <View style={[styles.pillarDot, { backgroundColor: colors.accent }]} />
                <Text style={[typography.body, { color: colors.textPrimary, flex: 1 }]}>{pillar}</Text>
              </View>
            ))}
          </Card>

          <Card style={{ gap: 12 }}>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>
              {pt ? 'Ritmo editorial recomendado' : 'Recommended rhythm'}
            </Text>
            <View style={styles.chipWrap}>
              <StatusBadge label={pt ? '3 publicações / semana' : '3 posts / week'} tone="accent" />
              <StatusBadge label={pt ? 'Seg · Qua · Sex' : 'Mon · Wed · Fri'} tone="neutral" />
              <StatusBadge label="10:00" tone="success" />
            </View>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {pt
                ? 'Apenas sugestões editoriais — nunca publicamos sem a tua autorização explícita.'
                : 'Editorial suggestions only — we never publish without your explicit approval.'}
            </Text>
          </Card>

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Ligar redes sociais' : 'Connect social channels'}
              variant="primary"
              icon={<ArrowRight size={17} color={isDark ? '#121216' : '#FFFFFF'} />}
              onPress={() => setStep('connect_social')}
            />
          </View>
        </View>
      )}

      {/* STEP: CONNECT SOCIAL CHANNELS */}
      {step === 'connect_social' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader
            step={2}
            totalSteps={3}
            onBack={() => setStep('auto_setup')}
            rightLabel={pt ? 'Saltar' : 'Skip'}
            onRightPress={() => setStep('first_post')}
          />

          <Text style={[typography.display, { color: colors.textPrimary }]}>
            {pt ? 'Conecta as tuas redes' : 'Connect your channels'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 6, marginBottom: 18 }]}>
            {pt
              ? 'Liga agora por OAuth oficial ou salta esta etapa e conecta quando estiveres pronto.'
              : 'Connect via official OAuth now, or skip and connect anytime later.'}
          </Text>

          <View style={{ gap: 12 }}>
            {SOCIAL_CHANNELS.map((ch) => {
              const isPending = connectedMap[ch.id];
              return (
                <Card key={ch.id} style={styles.socialRowCard}>
                  <View style={[styles.socialDot, { backgroundColor: ch.color }]}>
                    <Text style={styles.socialMarkText}>{ch.mark}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.h3, { color: colors.textPrimary }]}>{ch.name}</Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                      {pt ? ch.benefitPt : ch.benefitEn}
                    </Text>
                  </View>
                  <Pressable
                    onPress={async () => {
                      setErrorMsg(null);
                      try {
                        const appRedirectUri = Linking.createURL('/onboarding');
                        const res = await apiClient.startOAuth(ch.id, appRedirectUri);
                        if (!res.configured || !res.authorization_url) {
                          setErrorMsg(
                            res.message ||
                              (pt
                                ? `Integração ${ch.name} ainda não está configurada no servidor.`
                                : `${ch.name} integration is not configured on the server yet.`)
                          );
                          return;
                        }
                        const returnUrl = res.app_return_url || appRedirectUri;
                        const authResult = await WebBrowser.openAuthSessionAsync(res.authorization_url, returnUrl);
                        if (authResult.type === 'success' && authResult.url) {
                          const parsed = Linking.parse(authResult.url);
                          const oauthStatus =
                            typeof parsed.queryParams?.oauth === 'string' ? parsed.queryParams.oauth : undefined;
                          const oauthMsg =
                            typeof parsed.queryParams?.message === 'string' ? parsed.queryParams.message : undefined;
                          if (oauthStatus === 'error') {
                            setErrorMsg(
                              oauthMsg ||
                                (pt
                                  ? `Não foi possível concluir OAuth para ${ch.name}.`
                                  : `Could not complete OAuth for ${ch.name}.`)
                            );
                            return;
                          }
                          setConnectedMap((m) => ({ ...m, [ch.id]: true }));
                        }
                      } catch (err) {
                        setErrorMsg(
                          err instanceof Error
                            ? err.message
                            : pt
                              ? `Não foi possível iniciar OAuth para ${ch.name}.`
                              : `Could not start OAuth for ${ch.name}.`
                        );
                      }
                    }}
                    style={[
                      styles.connectPill,
                      { backgroundColor: isPending ? colors.successBg : colors.surfaceSubtle },
                    ]}
                  >
                    <Text
                      style={[
                        typography.micro,
                        { color: isPending ? colors.success : colors.textPrimary },
                      ]}
                    >
                      {isPending ? (pt ? 'Iniciado' : 'Started') : pt ? 'Ligar' : 'Connect'}
                    </Text>
                  </Pressable>
                </Card>
              );
            })}
          </View>

          {errorMsg ? (
            <View style={[styles.alertBanner, { backgroundColor: colors.warningBg, marginTop: 14 }]}>
              <AlertCircle size={18} color={colors.warning} />
              <Text style={[typography.caption, { color: colors.textPrimary, flex: 1 }]}>{errorMsg}</Text>
            </View>
          ) : null}

          <View style={styles.footerCta}>
            <Button
              label={pt ? 'Criar primeira publicação com IA' : 'Create my first AI post'}
              variant="spark"
              icon={<Wand2 size={17} color="#FFFFFF" />}
              onPress={() => {
                setErrorMsg(null);
                setStep('first_post');
              }}
            />
          </View>
        </View>
      )}

      {/* STEP: FIRST AI POST COMPOSER */}
      {step === 'first_post' && (
        <View style={styles.stepWrap}>
          <OnboardingProgressHeader
            step={3}
            totalSteps={3}
            onBack={() => setStep('connect_social')}
            rightLabel={pt ? 'Dashboard' : 'Dashboard'}
            onRightPress={() => router.replace('/(tabs)')}
          />

          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.display, { color: colors.textPrimary }]}>
                {pt ? 'Vamos criar a tua primeira publicação.' : "Let's create your first post."}
              </Text>
            </View>
          </View>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 6, marginBottom: 18 }]}>
            {pt
              ? `A IA já preparou uma ideia para ${displayCompanyName}. Toca em gerar para ver o resultado adaptado.`
              : `AI pre-filled a launch idea for ${displayCompanyName}. Tap generate to see it adapted across channels.`}
          </Text>

          {insufficientBalance ? (
            <Card style={{ ...styles.walletAlertCard, borderColor: colors.accent, borderWidth: 1.5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                  <Sparkles size={18} color={colors.accent} />
                  <Text style={[typography.h3, { color: colors.textPrimary, flexShrink: 1 }]}>
                    {pt ? 'Ativa o teu plano ZYVO Social' : 'Activate your ZYVO Social plan'}
                  </Text>
                </View>
                <StatusBadge label="$1.03/day+" tone="accent" />
              </View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 8, marginBottom: 14 }]}>
                {pt
                  ? 'Escolhe quantas publicações diárias queres (a partir de $1.03/dia) para gerar conteúdos com IA, carregar imagens/vídeos e publicar automaticamente.'
                  : 'Choose your daily publishing plan (from $1.03/day) to generate AI posts, upload media and publish automatically.'}
              </Text>
              <View style={{ gap: 8 }}>
                <Button
                  label={pt ? 'Escolher Plano e Ativar' : 'Choose Plan & Activate'}
                  variant="spark"
                  size="sm"
                  icon={<Sparkles size={14} color="#FFFFFF" />}
                  onPress={() => router.push('/subscription')}
                />
                <Button
                  label={pt ? 'Continuar para o Dashboard' : 'Continue to Dashboard'}
                  variant="secondary"
                  size="sm"
                  onPress={() => router.replace('/(tabs)')}
                />
              </View>
            </Card>
          ) : null}

          <Card style={{ gap: 16 }}>
            <Input
              label={pt ? 'Ideia da primeira publicação' : 'First post idea'}
              multiline
              value={firstPostPrompt}
              onChangeText={setFirstPostPrompt}
              placeholder={
                pt
                  ? `Apresenta ${displayCompanyName} e convida novos clientes...`
                  : `Introduce ${displayCompanyName} and invite new customers...`
              }
            />

            <View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 8 }]}>
                {pt ? 'Adaptar automaticamente para' : 'Auto-adapt for'}
              </Text>
              <View style={styles.chipWrap}>
                {(
                  [
                    ['instagram_professional', 'Instagram'],
                    ['facebook_page', 'Facebook'],
                    ['google_business_profile', 'Google'],
                    ['tiktok', 'TikTok'],
                  ] as Array<[SocialPlatform, string]>
                ).map(([p, label]) => (
                  <Chip
                    key={p}
                    label={label}
                    selected={firstPostPlatforms.includes(p)}
                    onPress={() => togglePlatform(p)}
                  />
                ))}
              </View>
            </View>
          </Card>

          {errorMsg ? (
            <View style={[styles.alertBanner, { backgroundColor: colors.dangerBg, marginTop: 12 }]}>
              <AlertCircle size={18} color={colors.danger} />
              <Text style={[typography.caption, { color: colors.danger, flex: 1 }]}>{errorMsg}</Text>
            </View>
          ) : null}

          <View style={styles.footerCta}>
            <Button
              label={
                busy
                  ? pt
                    ? 'A IA está a criar...'
                    : 'AI is creating...'
                  : pt
                    ? `Gerar para ${firstPostPlatforms.length} redes`
                    : `Generate for ${firstPostPlatforms.length} channels`
              }
              variant="spark"
              loading={busy}
              icon={<Sparkles size={17} color="#FFFFFF" />}
              onPress={() => void handleGenerateFirstPost()}
            />
          </View>
        </View>
      )}

      {/* STEP: FIRST AI POST RESULT */}
      {step === 'first_post_result' && (
        <View style={styles.stepWrap}>
          <View style={styles.rowBetween}>
            <StatusBadge label={pt ? 'PRONTO PARA PUBLICAR' : 'READY TO PUBLISH'} tone="success" />
            <StatusBadge label={`${firstPostPlatforms.length} ${pt ? 'redes adaptadas' : 'channels adapted'}`} tone="accent" />
          </View>

          <Text style={[typography.hero, { color: colors.textPrimary, marginTop: 12, marginBottom: 14 }]}>
            {pt ? 'A tua primeira publicação está pronta!' : 'Your first post is ready!'}
          </Text>

          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <Image source={DEMO_POST_IMAGE} style={styles.resultPreviewImg} resizeMode="cover" />
            <View style={{ padding: 18, gap: 10 }}>
              <Text style={[typography.h2, { color: colors.textPrimary }]}>
                {generatedPost?.title ||
                  (pt ? `Bem-vindo à ${displayCompanyName}` : `Welcome to ${displayCompanyName}`)}
              </Text>
              <Text style={[typography.body, { color: colors.textSecondary, lineHeight: 22 }]}>
                {generatedPost?.body ||
                  (pt
                    ? `Começa o dia com o melhor de ${displayCompanyName}. Qualidade, atenção ao detalhe e novidades pensadas para ti. Visita-nos hoje e descobre a nossa experiência.`
                    : `Start your day with the very best of ${displayCompanyName}. Crafted quality, warm service, and fresh arrivals waiting for you today.`)}
              </Text>
              <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>
                {(generatedPost?.hashtags && generatedPost.hashtags.length > 0
                  ? generatedPost.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)).join(' ')
                  : '#ZYVOSocial #MarketingLocal #Novidades')}
              </Text>
            </View>
          </Card>

          <View style={styles.resultActions}>
            <Button
              label={pt ? 'Aprovar e abrir Dashboard' : 'Approve & open Dashboard'}
              variant="primary"
              icon={<CheckCircle2 size={17} color={isDark ? '#121216' : '#FFFFFF'} />}
              onPress={() => router.replace('/(tabs)')}
            />
            <View style={styles.dualBtnRow}>
              <View style={{ flex: 1 }}>
                <Button
                  label={pt ? 'Editar' : 'Edit'}
                  variant="secondary"
                  size="sm"
                  onPress={() =>
                    router.replace(generatedPost ? `/editor?id=${generatedPost.id}` : '/editor')
                  }
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label={pt ? 'Regenerar' : 'Regenerate'}
                  variant="outline"
                  size="sm"
                  icon={<RefreshCw size={14} color={colors.textPrimary} />}
                  onPress={() => setStep('first_post')}
                />
              </View>
            </View>
            <Pressable
              onPress={() => router.replace('/(tabs)/accounts')}
              style={styles.connectPublishLink}
            >
              <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
                {pt ? 'Conectar redes sociais e publicar →' : 'Connect social accounts & publish →'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stepWrap: {
    paddingBottom: 28,
  },
  iconHalo: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCard: {
    padding: 18,
  },
  footerCta: {
    marginTop: 24,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: radius.md,
  },
  otpMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
  },
  darkHeroCard: {
    borderRadius: 26,
    padding: 22,
    marginBottom: 16,
  },
  aiBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(123, 105, 255, 0.22)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  aiBadgeText: {
    color: '#D5CEFF',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  discoveredCompanyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 18,
    marginBottom: 18,
  },
  companyMonogram: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#5E48FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyMonogramText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  syncStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  syncStatBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  syncStatValue: {
    color: '#FAF9F6',
    fontSize: 18,
    fontWeight: '800',
  },
  syncStatLabel: {
    color: '#A1A0AA',
    fontSize: 11,
    marginTop: 2,
  },
  checkListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  milestoneDot: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  searchWrap: {
    position: 'relative',
  },
  searchIcon: {
    position: 'absolute',
    right: 14,
    top: 16,
    zIndex: 2,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  swatchDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  summarySwatch: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryDivider: {
    height: 1,
    width: '100%',
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  pillarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pillarDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  socialRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  socialDot: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialMarkText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  connectPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  walletAlertCard: {
    marginBottom: 14,
  },
  resultPreviewImg: {
    width: '100%',
    height: 220,
  },
  resultActions: {
    marginTop: 18,
    gap: 12,
  },
  dualBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  connectPublishLink: {
    alignItems: 'center',
    paddingVertical: 6,
  },
});
