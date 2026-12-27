import Constants from 'expo-constants';
import { create } from 'zustand';
import type {
  AiWelcomePayload,
  AuthCompany,
  AuthUser,
  Capabilities,
  DiscoveredCompanyChoice,
  OnboardingDraft,
  SupportedLanguage,
} from '@zyvo/social-contracts';
import { ZyvoSocialApiClient } from '../api/client';
import { deleteSecureItem, getSecureItem, setSecureItem } from './storage';

const TOKEN_KEY = 'zyvo_social_auth_token';
const LANG_KEY = 'zyvo_social_language';
const THEME_KEY = 'zyvo_social_theme';
const ONBOARDING_TOKEN_KEY = 'zyvo_social_onboarding_token';

export type ThemeMode = 'light' | 'dark' | 'system';

const resolvedApiBase =
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ||
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  'https://app.zyvoerp.com';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  company: AuthCompany | null;
  capabilities: Capabilities;
  language: SupportedLanguage;
  themeMode: ThemeMode;
  hydrated: boolean;
  sessionExpired: boolean;
  apiBaseUrl: string;
  // Onboarding & discovery state
  onboardingEmail: string;
  onboardingToken: string | null;
  onboardingDraft: OnboardingDraft;
  discoveredCompanies: DiscoveredCompanyChoice[];
  aiWelcome: AiWelcomePayload | null;
  restoreSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  setAuthenticatedSession: (payload: {
    token: string;
    user: AuthUser;
    company: AuthCompany | null;
    aiWelcome?: AiWelcomePayload | null;
  }) => Promise<void>;
  setOnboardingState: (patch: {
    email?: string;
    token?: string | null;
    draft?: OnboardingDraft;
    companies?: DiscoveredCompanyChoice[];
    aiWelcome?: AiWelcomePayload | null;
  }) => Promise<void>;
  clearOnboardingState: () => Promise<void>;
  logout: () => Promise<void>;
  handleSessionExpired: () => Promise<void>;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  company: null,
  capabilities: {
    ai_text_available: false,
    ai_image_available: false,
    video_ai_editing_available: false,
  },
  language: 'pt',
  themeMode: 'system',
  hydrated: false,
  sessionExpired: false,
  apiBaseUrl: resolvedApiBase,
  onboardingEmail: '',
  onboardingToken: null,
  onboardingDraft: {},
  discoveredCompanies: [],
  aiWelcome: null,

  restoreSession: async () => {
    try {
      const [storedToken, storedLang, storedTheme, storedOnboardingToken] = await Promise.all([
        getSecureItem(TOKEN_KEY),
        getSecureItem(LANG_KEY),
        getSecureItem(THEME_KEY),
        getSecureItem(ONBOARDING_TOKEN_KEY),
      ]);

      if (storedLang === 'en' || storedLang === 'pt' || storedLang === 'fr' || storedLang === 'es') {
        set({ language: storedLang });
      }
      if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
        set({ themeMode: storedTheme });
      }
      if (storedOnboardingToken) {
        set({ onboardingToken: storedOnboardingToken });
      }

      if (!storedToken) {
        set({ hydrated: true, token: null, user: null, company: null });
        return;
      }

      set({ token: storedToken });
      const me = await apiClient.me();
      const rawUserLang = (me.user.language ?? '').slice(0, 2).toLowerCase();
      const lang: SupportedLanguage =
        storedLang === 'pt' || storedLang === 'en' || storedLang === 'fr' || storedLang === 'es'
          ? storedLang
          : rawUserLang === 'en' || rawUserLang === 'fr' || rawUserLang === 'es' || rawUserLang === 'pt'
            ? (rawUserLang as SupportedLanguage)
            : 'pt';

      set({
        user: me.user,
        company: me.company,
        capabilities: me.capabilities,
        language: lang,
        hydrated: true,
        sessionExpired: false,
      });
    } catch {
      await deleteSecureItem(TOKEN_KEY);
      set({
        token: null,
        user: null,
        company: null,
        hydrated: true,
      });
    }
  },

  login: async (email: string, password: string) => {
    const res = await apiClient.login(email.trim(), password);
    await get().setAuthenticatedSession({
      token: res.token,
      user: res.user,
      company: res.company,
    });
  },

  setAuthenticatedSession: async ({ token, user, company, aiWelcome }) => {
    await setSecureItem(TOKEN_KEY, token);
    await deleteSecureItem(ONBOARDING_TOKEN_KEY);
    set({
      token,
      user,
      company,
      aiWelcome: aiWelcome ?? get().aiWelcome,
      onboardingToken: null,
      sessionExpired: false,
      hydrated: true,
    });

    try {
      const me = await apiClient.me();
      set({ capabilities: me.capabilities });
    } catch {
      // Keep session active even if capability fetch retries later
    }
  },

  setOnboardingState: async (patch) => {
    if (patch.token !== undefined) {
      if (patch.token) {
        await setSecureItem(ONBOARDING_TOKEN_KEY, patch.token);
      } else {
        await deleteSecureItem(ONBOARDING_TOKEN_KEY);
      }
    }
    set((state) => ({
      onboardingEmail: patch.email !== undefined ? patch.email : state.onboardingEmail,
      onboardingToken: patch.token !== undefined ? patch.token : state.onboardingToken,
      onboardingDraft: patch.draft !== undefined ? { ...state.onboardingDraft, ...patch.draft } : state.onboardingDraft,
      discoveredCompanies: patch.companies !== undefined ? patch.companies : state.discoveredCompanies,
      aiWelcome: patch.aiWelcome !== undefined ? patch.aiWelcome : state.aiWelcome,
    }));
  },

  clearOnboardingState: async () => {
    await deleteSecureItem(ONBOARDING_TOKEN_KEY);
    set({
      onboardingEmail: '',
      onboardingToken: null,
      onboardingDraft: {},
      discoveredCompanies: [],
      aiWelcome: null,
    });
  },

  logout: async () => {
    try {
      if (get().token) {
        await apiClient.logout();
      }
    } catch {
      // Clear local session regardless of network failure
    } finally {
      await deleteSecureItem(TOKEN_KEY);
      set({
        token: null,
        user: null,
        company: null,
        sessionExpired: false,
      });
    }
  },

  handleSessionExpired: async () => {
    await deleteSecureItem(TOKEN_KEY);
    set({
      token: null,
      user: null,
      company: null,
      sessionExpired: true,
    });
  },

  setLanguage: async (lang: SupportedLanguage) => {
    await setSecureItem(LANG_KEY, lang);
    set({ language: lang });
    if (get().token) {
      apiClient.updateAccountLanguage(lang).catch(() => undefined);
    }
  },

  setThemeMode: async (mode: ThemeMode) => {
    await setSecureItem(THEME_KEY, mode);
    set({ themeMode: mode });
  },
}));

export const apiClient = new ZyvoSocialApiClient({
  baseUrl: resolvedApiBase,
  getToken: () => useAuthStore.getState().token,
  getLanguage: () => useAuthStore.getState().language,
  onUnauthorized: () => {
    void useAuthStore.getState().handleSessionExpired();
  },
});
