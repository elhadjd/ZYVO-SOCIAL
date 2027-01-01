import type {
  AccountRelationshipsResponse,
  AdaptationMode,
  AiFillFieldName,
  AiStatusResponse,
  AiWelcomePayload,
  AssetAutopilotPolicy,
  AssistantResponse,
  AuthCompany,
  AuthMeResponse,
  AuthUser,
  AutopilotAutomationLevel,
  AutopilotRunRecord,
  AutopilotSetting,
  BatchPublicationResponse,
  BillingResult,
  ConnectionAssistantResponse,
  ContentFormat,
  ContentPlatform,
  ContentStatus,
  CountryOption,
  DashboardResponse,
  LoginResponse,
  OnboardingDraft,
  OtpRequestResponse,
  OtpVerifyResponse,
  PaginatedResponse,
  PlatformAdaptation,
  PlatformPreviewItem,
  ProductOption,
  PromotionOption,
  RegionOption,
  SmartMediaAsset,
  SocialAccount,
  SocialAccountsResponse,
  SocialBrandProfile,
  SocialContent,
  SocialContentAsset,
  SocialPlatform,
  SocialPublication,
  SupportedLanguage,
  ToneOfVoice,
  ValidateDestinationsResponse,
  WalletEstimate,
  WalletSummary,
} from '@zyvo/social-contracts';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly provider?: string;
  readonly topupUrl?: string;
  readonly validationErrors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    code?: string,
    provider?: string,
    validationErrors?: Record<string, string[]>,
    topupUrl?: string
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.provider = provider;
    this.validationErrors = validationErrors;
    this.topupUrl = topupUrl;
  }

  get isServiceUnavailable(): boolean {
    return this.status === 503;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isInsufficientBalance(): boolean {
    return this.status === 402 || this.code === 'insufficient_wallet_balance';
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  getToken: () => string | null;
  getLanguage?: () => SupportedLanguage;
  onUnauthorized?: () => void;
}

export class ZyvoSocialApiClient {
  private readonly config: ApiClientConfig;

  private inFlightGets = new Map<string, Promise<unknown>>();

  constructor(config: ApiClientConfig) {
    this.config = config;
  }

  get baseUrl(): string {
    return this.config.baseUrl.replace(/\/+$/, '');
  }

  private async request<T>(path: string, init: RequestInit = {}, timeoutMs?: number): Promise<T> {
    const method = (init.method ?? 'GET').toUpperCase();
    const token = this.config.getToken();
    const lang = this.config.getLanguage?.() ?? 'pt';

    if (method === 'GET' && !init.body && !init.signal) {
      const dedupeKey = `${this.baseUrl}|${path}|${lang}|${token ? token.slice(-8) : 'anon'}`;
      const existing = this.inFlightGets.get(dedupeKey);
      if (existing) {
        return existing as Promise<T>;
      }
      const promise = this.executeRequest<T>(path, init, token, lang, timeoutMs).finally(() => {
        this.inFlightGets.delete(dedupeKey);
      });
      this.inFlightGets.set(dedupeKey, promise);
      return promise;
    }

    return this.executeRequest<T>(path, init, token, lang, timeoutMs);
  }

  private async executeRequest<T>(
    path: string,
    init: RequestInit,
    token: string | null,
    lang: SupportedLanguage,
    timeoutMs?: number
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Accept-Language': lang,
      ...(init.headers as Record<string, string> | undefined),
    };

    if (!(init.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
    const isLongRunning =
      isFormData ||
      path.startsWith('/ai/') ||
      path.startsWith('/video-engine') ||
      path.startsWith('/autopilot/activate') ||
      path.includes('/generate-');
    const effectiveTimeoutMs = timeoutMs ?? (isLongRunning ? 120000 : 15000);

    // On React Native (iOS/Android), XMLHttpRequest handles multipart FormData far more reliably than fetch+AbortController.
    if (isFormData && typeof XMLHttpRequest !== 'undefined' && typeof document === 'undefined') {
      return this.uploadViaXhr<T>(
        `${this.baseUrl}/api/v1/social${path}`,
        init.body as FormData,
        headers,
        effectiveTimeoutMs,
        lang
      );
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller
      ? setTimeout(() => controller.abort(), effectiveTimeoutMs)
      : null;

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/v1/social${path}`, {
        ...init,
        headers,
        signal: init.signal ?? (isFormData ? undefined : controller?.signal),
      });
    } catch (err) {
      const isAbort =
        (err instanceof Error && err.name === 'AbortError') ||
        Boolean(controller?.signal.aborted);

      const timeoutMessages: Record<SupportedLanguage, string> = {
        pt: `Tempo limite excedido ao ligar ao servidor (${this.baseUrl}). Verifica a internet ou a URL da API.`,
        en: `Connection to server timed out (${this.baseUrl}). Check your internet or API URL.`,
        fr: `Délai d'attente dépassé vers le serveur (${this.baseUrl}). Vérifiez votre connexion ou l'URL API.`,
        es: `Tiempo de espera agotado al conectar con el servidor (${this.baseUrl}). Revisa tu conexión o la URL API.`,
      };

      const networkMessages: Record<SupportedLanguage, string> = {
        pt: `Não foi possível ligar ao servidor (${this.baseUrl}). Verifica se a API está ativa e acessível.`,
        en: `Could not reach server (${this.baseUrl}). Check that the API is online and reachable.`,
        fr: `Impossible de joindre le serveur (${this.baseUrl}). Vérifiez que l'API est en ligne.`,
        es: `No se pudo conectar con el servidor (${this.baseUrl}). Verifica que la API esté activa.`,
      };

      throw new ApiError(
        isAbort ? timeoutMessages[lang] : networkMessages[lang],
        isAbort ? 408 : 0,
        isAbort ? 'request_timeout' : 'network_error'
      );
    } finally {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    }

    const text = await response.text();
    let json: Record<string, unknown> = {};
    if (text) {
      try {
        json = JSON.parse(text) as Record<string, unknown>;
      } catch {
        json = { message: text.slice(0, 200) };
      }
    }

    if (!response.ok) {
      if (response.status === 401) {
        this.config.onUnauthorized?.();
      }
      const rateLimitMessages: Record<SupportedLanguage, string> = {
        pt: 'Muitos pedidos em pouco tempo. Aguarda alguns segundos e tenta novamente.',
        en: 'Too many requests in a short time. Please wait a few seconds and try again.',
        fr: 'Trop de requêtes en peu de temps. Patientez quelques secondes et réessayez.',
        es: 'Demasiadas solicitudes en poco tiempo. Espera unos segundos e inténtalo de nuevo.',
      };
      let extractedError: string | null = null;
      if (typeof json.message === 'string' && json.message.trim()) {
        extractedError = json.message.trim();
      } else if (Array.isArray(json.errors) && json.errors.length > 0) {
        const parts = (json.errors as Array<Record<string, unknown>>)
          .slice(0, 3)
          .map((item) => {
            const label = typeof item?.account_name === 'string' && item.account_name.trim()
              ? item.account_name.trim()
              : typeof item?.platform === 'string' && item.platform.trim()
                ? item.platform.trim()
                : '';
            const msg = typeof item?.message === 'string' ? item.message.trim() : '';
            if (!msg) return '';
            return label ? `${label}: ${msg}` : msg;
          })
          .filter(Boolean);
        if (parts.length > 0) {
          extractedError = parts.join(' | ');
        }
      } else if (json.errors && typeof json.errors === 'object') {
        const firstList = Object.values(json.errors as Record<string, unknown>).find(
          (v) => Array.isArray(v) && typeof v[0] === 'string' && v[0].trim()
        ) as string[] | undefined;
        if (firstList?.[0]) {
          extractedError = firstList[0].trim();
        }
      }

      const message =
        response.status === 429
          ? rateLimitMessages[lang]
          : extractedError ?? `Request failed with status ${response.status}`;
      throw new ApiError(
        message,
        response.status,
        typeof json.code === 'string' ? json.code : undefined,
        typeof json.provider === 'string' ? json.provider : undefined,
        (json.errors as Record<string, string[]> | undefined) ?? undefined,
        typeof json.topup_url === 'string' ? json.topup_url : undefined
      );
    }

    return json as T;
  }

  // Auth
  login(email: string, password: string, deviceName = 'zyvo-social-mobile'): Promise<LoginResponse> {
    return this.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, device_name: deviceName }),
    });
  }

  me(): Promise<AuthMeResponse> {
    return this.request<AuthMeResponse>('/auth/me');
  }

  updateAccountLanguage(language: SupportedLanguage): Promise<{ ok: boolean; language: SupportedLanguage }> {
    return this.request<{ ok: boolean; language: SupportedLanguage }>('/auth/language', {
      method: 'PUT',
      body: JSON.stringify({ language }),
    });
  }

  logout(): Promise<{ message: string }> {
    return this.request<{ message: string }>('/auth/logout', { method: 'POST' });
  }

  deleteAccount(): Promise<{ deleted: boolean; message: string }> {
    return this.request<{ deleted: boolean; message: string }>('/auth/account', {
      method: 'DELETE',
      body: JSON.stringify({ confirm: true }),
    });
  }

  // Dashboard
  getDashboard(): Promise<DashboardResponse> {
    return this.request<DashboardResponse>('/dashboard');
  }

  // Commercial Wallet (read-only balance, history, cost estimates)
  getWallet(): Promise<{ data: WalletSummary }> {
    return this.request<{ data: WalletSummary }>('/wallet');
  }

  estimateWalletCost(operation: string): Promise<{ data: WalletEstimate }> {
    return this.request<{ data: WalletEstimate }>(`/wallet/estimate?operation=${encodeURIComponent(operation)}`);
  }

  createWalletTopupSession(
    appRedirectUri?: string,
    language?: SupportedLanguage
  ): Promise<{
    data: { token: string; topup_url: string; app_return_url: string; expires_at: string };
  }> {
    return this.request<{
      data: { token: string; topup_url: string; app_return_url: string; expires_at: string };
    }>('/wallet/topup-session', {
      method: 'POST',
      body: JSON.stringify({
        ...(appRedirectUri ? { app_redirect_uri: appRedirectUri } : {}),
        ...(language ? { language } : {}),
      }),
    });
  }

  // Brand Profile
  getBrandProfile(): Promise<{ data: SocialBrandProfile }> {
    return this.request<{ data: SocialBrandProfile }>('/brand-profile');
  }

  updateBrandProfile(payload: Partial<SocialBrandProfile>): Promise<{ data: SocialBrandProfile }> {
    return this.request<{ data: SocialBrandProfile }>('/brand-profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  // Products & Active Promotions
  getProducts(search = ''): Promise<{ data: ProductOption[]; promotions?: PromotionOption[] }> {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request<{ data: ProductOption[]; promotions?: PromotionOption[] }>(`/products${query}`);
  }

  getProductMedia(productId: number): Promise<import('@zyvo/social-contracts').ProductMediaResponse> {
    return this.request<import('@zyvo/social-contracts').ProductMediaResponse>(`/products/${productId}/media`);
  }

  createProductCreative(payload: {
    product_id: number;
    creative_type: import('@zyvo/social-contracts').ProductCreativeType;
    selected_images: Array<{ url?: string; asset_id?: number | null; label?: string }>;
    instruction?: string;
    target_platforms?: SocialPlatform[];
    aspect_ratio?: '1:1' | '4:5' | '9:16' | '16:9';
    music_mood?: 'none' | 'energetic' | 'calm' | 'corporate' | 'promotional' | 'instrumental';
    music_track_id?: number | null;
    language?: SupportedLanguage;
    idempotency_key?: string;
  }): Promise<import('@zyvo/social-contracts').ProductCreativeResponse> {
    return this.request<import('@zyvo/social-contracts').ProductCreativeResponse>('/studio/product-creative', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // AI Studio & Marketing Assistant
  getAiStatus(): Promise<AiStatusResponse> {
    return this.request<AiStatusResponse>('/ai/status');
  }

  generateContent(payload: {
    instruction?: string;
    objective?: string;
    business_description?: string;
    product_id?: number | null;
    product_name?: string;
    target_audience?: string;
    tone_of_voice?: ToneOfVoice;
    language?: SupportedLanguage;
    platform?: ContentPlatform;
    target_platforms?: SocialPlatform[];
    content_format?: ContentFormat;
    hashtags?: string[];
    call_to_action?: string;
    idempotency_key?: string;
  }): Promise<{ data: SocialContent; billing?: BillingResult }> {
    return this.request<{ data: SocialContent; billing?: BillingResult }>('/ai/generate-content', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  generateImage(payload: {
    prompt: string;
    size?: string;
    social_content_id?: number | null;
    idempotency_key?: string;
  }): Promise<{ data: SocialContentAsset; billing?: BillingResult }> {
    return this.request<{ data: SocialContentAsset; billing?: BillingResult }>('/ai/generate-image', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  runAssistant(payload: {
    message: string;
    language?: SupportedLanguage;
    product_id?: number | null;
    idempotency_key?: string;
  }): Promise<{ data: AssistantResponse; billing?: BillingResult }> {
    return this.request<{ data: AssistantResponse; billing?: BillingResult }>('/ai/assistant', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  fillFieldWithAi(payload: {
    field: AiFillFieldName;
    current_value?: string;
    language?: SupportedLanguage;
    product_id?: number | null;
    context?: Record<string, unknown>;
    idempotency_key?: string;
  }): Promise<{
    data: { field: AiFillFieldName; value: string; language: SupportedLanguage; provider: string; model: string };
    billing?: BillingResult;
  }> {
    return this.request<{
      data: { field: AiFillFieldName; value: string; language: SupportedLanguage; provider: string; model: string };
      billing?: BillingResult;
    }>('/ai/fill-field', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // AI Autopilot
  getAutopilot(): Promise<{ data: AutopilotSetting }> {
    return this.request<{ data: AutopilotSetting }>('/autopilot');
  }

  updateAutopilot(payload: AutopilotSetting): Promise<{ data: AutopilotSetting }> {
    return this.request<{ data: AutopilotSetting }>('/autopilot', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  generateAutopilotPlan(): Promise<{ data: AssistantResponse; billing?: BillingResult }> {
    return this.request<{ data: AssistantResponse; billing?: BillingResult }>('/autopilot/generate-plan', {
      method: 'POST',
    });
  }

  activateAutopilot(payload: {
    target_platforms: SocialPlatform[];
    target_account_ids?: number[];
    frequency_preset?: '1_per_day' | '2_per_day' | '3_per_week' | '5_per_week' | 'custom' | 'subscription';
    posts_per_week?: number;
    content_source: 'company_and_products' | 'include_my_media' | 'ai_decides';
    publish_mode: 'approval' | 'automatic';
    confirm_autonomous_consent?: boolean;
    language?: SupportedLanguage;
    timezone?: string;
    idempotency_key?: string;
  }): Promise<{
    data: {
      setting: AutopilotSetting;
      plan_summary: {
        batch_id: string;
        status: string;
        publish_mode: 'approval' | 'automatic';
        frequency_preset: string;
        daily_posts_limit?: number;
        subscription_synced?: boolean;
        posts_per_week: number;
        content_source: string;
        active_platforms: SocialPlatform[];
        target_accounts_count: number;
        created_contents_count: number;
        created_publications_count: number;
        awaiting_approval_count: number;
        scheduled_count: number;
        next_publication_at: string | null;
        generated_images_count: number;
        reused_media_count: number;
      };
      contents: SocialContent[];
      publications: SocialPublication[];
    };
    billing?: BillingResult;
  }> {
    return this.request(
      '/autopilot/activate',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      60000
    );
  }

  // Content Library
  listContents(params: { status?: ContentStatus; platform?: ContentPlatform; search?: string } = {}): Promise<
    PaginatedResponse<SocialContent>
  > {
    const sp = new URLSearchParams();
    if (params.status) sp.set('status', params.status);
    if (params.platform) sp.set('platform', params.platform);
    if (params.search) sp.set('search', params.search);
    const qs = sp.toString();
    return this.request<PaginatedResponse<SocialContent>>(`/contents${qs ? `?${qs}` : ''}`);
  }

  createContent(payload: {
    title: string;
    platform: ContentPlatform;
    content_format: ContentFormat;
    body: string;
    hashtags?: string[];
    call_to_action?: string;
    language?: SupportedLanguage;
    status?: 'draft' | 'ready';
    asset_ids?: number[];
  }): Promise<{ data: SocialContent }> {
    return this.request<{ data: SocialContent }>('/contents', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getContent(id: number): Promise<{ data: SocialContent }> {
    return this.request<{ data: SocialContent }>(`/contents/${id}`);
  }

  updateContent(
    id: number,
    payload: Partial<Pick<SocialContent, 'title' | 'body' | 'hashtags' | 'call_to_action' | 'platform' | 'content_format' | 'status'>> & {
      platform_adaptations?: Partial<Record<SocialPlatform, PlatformAdaptation>>;
      asset_ids?: number[];
      sync_published?: boolean;
    }
  ): Promise<{
    data: SocialContent;
    channel_sync?: {
      total: number;
      updated: number;
      unsupported: number;
      failed: number;
      results: Array<{
        publication_id: number;
        social_account_id: number;
        account_name: string;
        platform: SocialPlatform;
        status: 'updated' | 'unsupported' | 'failed';
        message: string;
      }>;
    } | null;
  }> {
    return this.request(`/contents/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  deleteContent(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/contents/${id}`, { method: 'DELETE' });
  }

  previewContent(id: number, platform?: SocialPlatform): Promise<{ content_id: number; previews: Record<SocialPlatform, PlatformPreviewItem> }> {
    return this.request(`/contents/${id}/preview`, {
      method: 'POST',
      body: JSON.stringify(platform ? { platform } : {}),
    });
  }

  // Assets
  listAssets(assetType?: 'image' | 'video'): Promise<PaginatedResponse<SocialContentAsset>> {
    const qs = assetType ? `?asset_type=${assetType}` : '';
    return this.request<PaginatedResponse<SocialContentAsset>>(`/assets${qs}`);
  }

  private uploadViaXhr<T>(
    url: string,
    body: FormData,
    headers: Record<string, string>,
    timeoutMs: number,
    lang: SupportedLanguage
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.timeout = timeoutMs;

      for (const [k, v] of Object.entries(headers)) {
        if (k.toLowerCase() === 'content-type') continue;
        xhr.setRequestHeader(k, v);
      }

      xhr.onload = () => {
        const text = xhr.responseText || '';
        let json: Record<string, unknown> = {};
        if (text) {
          try {
            json = JSON.parse(text) as Record<string, unknown>;
          } catch {
            json = { message: text.slice(0, 200) };
          }
        }

        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(json as T);
          return;
        }

        if (xhr.status === 401) {
          this.config.onUnauthorized?.();
        }

        if (xhr.status === 413) {
          const tooLarge: Record<SupportedLanguage, string> = {
            pt: 'O ficheiro é demasiado grande para o limite do servidor (413). Tenta um ficheiro mais pequeno.',
            en: 'File is too large for the server upload limit (413). Try a smaller file.',
            fr: 'Le fichier dépasse la taille maximale autorisée par le serveur (413).',
            es: 'El archivo supera el tamaño máximo permitido por el servidor (413).',
          };
          reject(new ApiError(tooLarge[lang], 413, 'payload_too_large'));
          return;
        }

        const message =
          typeof json.message === 'string' && json.message
            ? json.message
            : `Upload failed with status ${xhr.status}`;
        reject(
          new ApiError(
            message,
            xhr.status,
            typeof json.code === 'string' ? json.code : undefined,
            typeof json.provider === 'string' ? json.provider : undefined,
            (json.errors as Record<string, string[]> | undefined) ?? undefined,
            typeof json.topup_url === 'string' ? json.topup_url : undefined
          )
        );
      };

      xhr.ontimeout = () => {
        const msg: Record<SupportedLanguage, string> = {
          pt: `Tempo limite excedido ao enviar ficheiro para ${this.baseUrl}.`,
          en: `File upload timed out while sending to ${this.baseUrl}.`,
          fr: `Délai d'attente dépassé lors de l'envoi du fichier vers ${this.baseUrl}.`,
          es: `Tiempo de espera agotado al subir el archivo a ${this.baseUrl}.`,
        };
        reject(new ApiError(msg[lang], 408, 'upload_timeout'));
      };

      xhr.onerror = () => {
        const msg: Record<SupportedLanguage, string> = {
          pt: `Falha de rede ao enviar o ficheiro para ${this.baseUrl}. Verifica o tamanho do ficheiro e a ligação.`,
          en: `Network error while uploading file to ${this.baseUrl}. Check file size and connection.`,
          fr: `Erreur réseau lors de l'envoi du fichier vers ${this.baseUrl}.`,
          es: `Error de red al subir el archivo a ${this.baseUrl}.`,
        };
        reject(new ApiError(msg[lang], 0, 'upload_network_error'));
      };

      xhr.send(body);
    });
  }

  uploadAsset(file: { uri: string; name: string; type: string }, socialContentId?: number): Promise<{ data: SocialContentAsset }> {
    const rawName = (file.name || `media_${Date.now()}.jpg`).replace(/[^A-Za-z0-9._-]/g, '_');
    const safeType =
      file.type && file.type.includes('/')
        ? file.type
        : rawName.toLowerCase().endsWith('.mp4') || rawName.toLowerCase().endsWith('.mov')
          ? 'video/mp4'
          : 'image/jpeg';

    const form = new FormData();
    form.append('file', {
      uri: file.uri,
      name: rawName,
      type: safeType,
    } as unknown as Blob);
    if (socialContentId) {
      form.append('social_content_id', String(socialContentId));
    }
    return this.request<{ data: SocialContentAsset }>('/assets/upload', {
      method: 'POST',
      body: form,
    });
  }

  getAssetFileUrl(assetId: number): string {
    return `${this.baseUrl}/api/v1/social/assets/${assetId}/file`;
  }

  getAssetThumbUrl(assetId: number): string {
    return `${this.baseUrl}/api/v1/social/assets/${assetId}/file?thumb=1`;
  }

  deleteAsset(assetId: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/assets/${assetId}`, {
      method: 'DELETE',
    });
  }

  // Social Accounts
  getAccounts(): Promise<SocialAccountsResponse> {
    return this.request<SocialAccountsResponse>('/accounts');
  }

  syncExistingAccounts(): Promise<{ synced_counts: Record<string, number>; accounts: SocialAccountsResponse['accounts'] }> {
    return this.request('/accounts/sync', { method: 'POST' });
  }

  startOAuth(
    platform: SocialPlatform,
    appRedirectUri?: string
  ): Promise<{
    configured: boolean;
    platform: SocialPlatform;
    authorization_url?: string;
    callback_url?: string;
    app_return_url?: string;
    required_scopes?: string[];
    message?: string;
  }> {
    return this.request(`/accounts/${platform}/oauth/start`, {
      method: 'POST',
      body: JSON.stringify(appRedirectUri ? { app_redirect_uri: appRedirectUri } : {}),
    });
  }

  disconnectAccount(accountId: number): Promise<{ message: string }> {
    return this.request(`/accounts/${accountId}`, { method: 'DELETE' });
  }

  // Publications
  listPublications(params: { view?: 'calendar' | 'history'; status?: string; platform?: SocialPlatform } = {}): Promise<
    PaginatedResponse<SocialPublication>
  > {
    const sp = new URLSearchParams();
    if (params.view) sp.set('view', params.view);
    if (params.status) sp.set('status', params.status);
    if (params.platform) sp.set('platform', params.platform);
    const qs = sp.toString();
    return this.request<PaginatedResponse<SocialPublication>>(`/publications${qs ? `?${qs}` : ''}`);
  }

  createPublication(payload: {
    social_content_id: number;
    social_account_id: number;
    scheduled_at?: string | null;
    timezone?: string;
    idempotency_key?: string;
  }): Promise<{ data: SocialPublication }> {
    return this.request<{ data: SocialPublication }>('/publications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  batchPublish(payload: {
    social_content_id: number;
    social_account_ids: number[];
    scheduled_at?: string | null;
    timezone?: string;
    adaptation_mode?: AdaptationMode;
    idempotency_key?: string;
  }): Promise<BatchPublicationResponse & { overall_status?: string; summary?: { requested: number; accepted: number; failed: number } }> {
    return this.request('/publications/batch', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  validateDestinations(payload: {
    social_content_id: number;
    social_account_ids: number[];
    adaptation_mode?: AdaptationMode;
  }): Promise<ValidateDestinationsResponse> {
    return this.request<ValidateDestinationsResponse>('/publications/validate-destinations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getAccountRelationships(): Promise<AccountRelationshipsResponse> {
    return this.request<AccountRelationshipsResponse>('/accounts/relationships');
  }

  refreshAccount(accountId: number): Promise<{ data: SocialAccount }> {
    return this.request<{ data: SocialAccount }>(`/accounts/${accountId}/refresh`, {
      method: 'POST',
    });
  }

  askConnectionAssistant(message: string, locale: SupportedLanguage = 'pt'): Promise<ConnectionAssistantResponse> {
    return this.request<ConnectionAssistantResponse>('/accounts/assistant', {
      method: 'POST',
      body: JSON.stringify({ message, locale }),
    });
  }

  cancelPublication(publicationId: number): Promise<{ data: SocialPublication }> {
    return this.request<{ data: SocialPublication }>(`/publications/${publicationId}/cancel`, {
      method: 'POST',
    });
  }

  deletePublication(publicationId: number): Promise<{ deleted: boolean; id: number }> {
    return this.request<{ deleted: boolean; id: number }>(`/publications/${publicationId}`, {
      method: 'DELETE',
    });
  }

  retryPublication(publicationId: number): Promise<{ data: SocialPublication }> {
    return this.request<{ data: SocialPublication }>(`/publications/${publicationId}/retry`, {
      method: 'POST',
    });
  }

  approvePublication(publicationId: number): Promise<{ data: SocialPublication }> {
    return this.request<{ data: SocialPublication }>(`/publications/${publicationId}/approve`, {
      method: 'POST',
    });
  }

  // Zero-friction OTP Auth & Guided Business Onboarding
  requestOtp(email: string, locale: SupportedLanguage = 'pt'): Promise<OtpRequestResponse> {
    return this.request<OtpRequestResponse>('/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), locale }),
    });
  }

  verifyOtp(email: string, code: string, deviceName = 'zyvo-social-mobile'): Promise<OtpVerifyResponse> {
    return this.request<OtpVerifyResponse>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), code: code.trim(), device_name: deviceName }),
    });
  }

  selectCompany(onboardingToken: string, companyId: number): Promise<OtpVerifyResponse> {
    return this.request<OtpVerifyResponse>('/auth/select-company', {
      method: 'POST',
      body: JSON.stringify({ onboarding_token: onboardingToken, company_id: companyId }),
    });
  }

  getOnboardingSession(token: string): Promise<{
    onboarding_token: string;
    email: string;
    status: string;
    current_step: string;
    draft: OnboardingDraft;
  }> {
    return this.request(`/onboarding/${encodeURIComponent(token)}`);
  }

  saveOnboardingDraft(
    token: string,
    draft: OnboardingDraft
  ): Promise<{ onboarding_token: string; current_step: string; draft: OnboardingDraft }> {
    return this.request(`/onboarding/${encodeURIComponent(token)}/draft`, {
      method: 'PUT',
      body: JSON.stringify(draft),
    });
  }

  completeBusinessRegistration(
    token: string,
    payload: OnboardingDraft & { business_name: string; business_category: string; idempotency_key: string }
  ): Promise<{
    ok: boolean;
    idempotent_replay: boolean;
    token: string;
    token_type: 'Bearer';
    user: AuthUser;
    company: AuthCompany;
    brand_profile: SocialBrandProfile;
    ai_welcome: AiWelcomePayload;
  }> {
    return this.request(`/onboarding/${encodeURIComponent(token)}/complete`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getCountries(): Promise<{ countries: CountryOption[] }> {
    return this.request<{ countries: CountryOption[] }>('/onboarding/countries');
  }

  getRegions(countryCode: string): Promise<{ country_code: string; regions: RegionOption[] }> {
    return this.request<{ country_code: string; regions: RegionOption[] }>(
      `/onboarding/countries/${encodeURIComponent(countryCode)}/regions`
    );
  }

  getAiWelcome(): Promise<AiWelcomePayload> {
    return this.request<AiWelcomePayload>('/onboarding/ai-welcome');
  }

  // Smart Media Library & Media Processing
  updateAssetMetadata(
    assetId: number,
    patch: {
      category?: string;
      collection_name?: string;
      tags?: string[];
      is_favorite?: boolean;
      is_archived?: boolean;
      autopilot_policy?: AssetAutopilotPolicy;
      max_reuse_limit?: number;
    }
  ): Promise<{ data: SmartMediaAsset }> {
    return this.request<{ data: SmartMediaAsset }>(`/assets/${assetId}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  }

  analyzeAsset(assetId: number, force = false): Promise<{ data: SmartMediaAsset }> {
    return this.request<{ data: SmartMediaAsset }>(`/assets/${assetId}/analyze`, {
      method: 'POST',
      body: JSON.stringify({ force }),
    });
  }

  generateContentFromAsset(
    assetId: number,
    payload: {
      social_content_id?: number;
      language?: SupportedLanguage;
      tone_of_voice?: ToneOfVoice;
      target_platforms?: SocialPlatform[];
      instruction?: string;
      idempotency_key?: string;
    } = {}
  ): Promise<{ data: SocialContent; asset: SmartMediaAsset; billing?: Record<string, unknown> }> {
    return this.request(`/assets/${assetId}/generate-content`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  adaptImageAsset(assetId: number, preset: '1:1' | '4:5' | '9:16' | '1.91:1'): Promise<{ data: SmartMediaAsset }> {
    return this.request<{ data: SmartMediaAsset }>(`/assets/${assetId}/adapt`, {
      method: 'POST',
      body: JSON.stringify({ preset }),
    });
  }

  // 3-Tier Content Autopilot Controls & Audit Log
  pauseAutopilot(): Promise<{ data: AutopilotSetting; message: string }> {
    return this.request('/autopilot/pause', { method: 'POST' });
  }

  resumeAutopilot(): Promise<{ data: AutopilotSetting; message: string }> {
    return this.request('/autopilot/resume', { method: 'POST' });
  }

  runAutopilotCycle(contentId: number, idempotencyKey?: string): Promise<{ decision: string; run: AutopilotRunRecord }> {
    return this.request('/autopilot/run', {
      method: 'POST',
      body: JSON.stringify({ social_content_id: contentId, idempotency_key: idempotencyKey }),
    });
  }

  getAutopilotRuns(): Promise<{ data: AutopilotRunRecord[] }> {
    return this.request<{ data: AutopilotRunRecord[] }>('/autopilot/runs');
  }

  // AI Business Onboarding & Automatic Marketplace Profile Setup
  getMarketplaceCategories(): Promise<{ categories: import('@zyvo/social-contracts').MarketplaceCategoryItem[] }> {
    return this.request('/marketplace/categories');
  }

  getMarketplaceProfile(): Promise<{ profile: import('@zyvo/social-contracts').MarketplaceProfilePayload }> {
    return this.request('/marketplace/profile');
  }

  updateMarketplaceProfile(
    patch: Record<string, unknown>
  ): Promise<{ profile: import('@zyvo/social-contracts').MarketplaceProfilePayload }> {
    return this.request('/marketplace/profile', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  }

  generateMarketplaceDescription(payload: {
    language?: 'pt' | 'en' | 'fr' | 'es';
    industry?: string;
    force_overwrite?: boolean;
  } = {}): Promise<{
    ok: boolean;
    ai_generated: boolean;
    provider: string;
    model: string;
    profile: import('@zyvo/social-contracts').MarketplaceProfilePayload;
  }> {
    return this.request('/marketplace/generate-description', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  searchMarketplacePlaces(params: {
    q: string;
    country?: string;
    language?: 'pt' | 'en' | 'fr' | 'es';
    session_token?: string;
  }): Promise<import('@zyvo/social-contracts').GooglePlacesAutocompleteResponse> {
    const qs = new URLSearchParams({ q: params.q });
    if (params.country) qs.set('country', params.country);
    if (params.language) qs.set('language', params.language);
    if (params.session_token) qs.set('session_token', params.session_token);
    return this.request(`/marketplace/places/autocomplete?${qs.toString()}`);
  }

  getMarketplacePlaceDetails(params: {
    place_id: string;
    language?: 'pt' | 'en' | 'fr' | 'es';
    session_token?: string;
  }): Promise<import('@zyvo/social-contracts').GooglePlaceDetailsResponse> {
    const qs = new URLSearchParams({ place_id: params.place_id });
    if (params.language) qs.set('language', params.language);
    if (params.session_token) qs.set('session_token', params.session_token);
    return this.request(`/marketplace/places/details?${qs.toString()}`);
  }

  searchOnboardingPlaces(params: {
    q: string;
    country?: string;
    language?: 'pt' | 'en' | 'fr' | 'es';
    session_token?: string;
  }): Promise<import('@zyvo/social-contracts').GooglePlacesAutocompleteResponse> {
    const qs = new URLSearchParams({ q: params.q });
    if (params.country) qs.set('country', params.country);
    if (params.language) qs.set('language', params.language);
    if (params.session_token) qs.set('session_token', params.session_token);
    return this.request(`/onboarding/places/autocomplete?${qs.toString()}`);
  }

  getOnboardingPlaceDetails(params: {
    place_id: string;
    language?: 'pt' | 'en' | 'fr' | 'es';
    session_token?: string;
  }): Promise<import('@zyvo/social-contracts').GooglePlaceDetailsResponse> {
    const qs = new URLSearchParams({ place_id: params.place_id });
    if (params.language) qs.set('language', params.language);
    if (params.session_token) qs.set('session_token', params.session_token);
    return this.request(`/onboarding/places/details?${qs.toString()}`);
  }

  parseMarketplaceAddress(payload: {
    address?: string;
    country?: string;
    service_model?: import('@zyvo/social-contracts').MarketplaceServiceModel;
    place_id?: string;
    language?: 'pt' | 'en' | 'fr' | 'es';
  }): Promise<import('@zyvo/social-contracts').MarketplaceAddressParseResponse> {
    return this.request('/marketplace/parse-address', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  parseMarketplaceHours(
    text: string,
    language: 'pt' | 'en' | 'fr' | 'es' = 'pt'
  ): Promise<import('@zyvo/social-contracts').MarketplaceHoursParseResponse> {
    return this.request('/marketplace/parse-hours', {
      method: 'POST',
      body: JSON.stringify({ text, language }),
    });
  }

  syncMarketplaceCatalog(): Promise<{
    catalog: import('@zyvo/social-contracts').MarketplaceProfilePayload['catalog'];
    completeness: import('@zyvo/social-contracts').MarketplaceCompleteness;
  }> {
    return this.request('/marketplace/sync-catalog', { method: 'POST' });
  }

  applyMarketplaceCommercialSync(payload: {
    fields?: string[];
    overwrite_owner_edited?: boolean;
  } = {}): Promise<{
    applied_fields: string[];
    skipped_protected_fields: string[];
    profile: import('@zyvo/social-contracts').MarketplaceProfilePayload;
  }> {
    return this.request('/marketplace/sync-changes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  toggleMarketplaceSyncPause(paused: boolean): Promise<{
    auto_sync_enabled: boolean;
    auto_sync_paused_at: string | null;
  }> {
    return this.request('/marketplace/sync-pause', {
      method: 'POST',
      body: JSON.stringify({ paused }),
    });
  }

  activateMarketplaceProfile(payload: {
    confirm_public_publication: boolean;
    visibility?: Record<string, boolean>;
  }): Promise<{
    ok: boolean;
    status: 'published';
    profile: import('@zyvo/social-contracts').MarketplaceProfilePayload;
  }> {
    return this.request('/marketplace/activate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Global AI Video Intelligence & Server-Side Editing Engine
  getVideoEngineCapabilities(): Promise<{
    ffmpeg_available: boolean;
    ffprobe_available: boolean;
    openai_configured: boolean;
    edit_modes: string[];
    aspect_ratios: string[];
    music_moods: string[];
    approved_music_tracks: Array<{ id: number; title: string; artist: string | null; mood: string; license_type: string; duration_seconds: number }>;
  }> {
    return this.request('/video-engine/capabilities');
  }

  estimateVideoAnalysisCost(
    depth: import('@zyvo/social-contracts').VideoAnalysisDepth = 'standard'
  ): Promise<import('@zyvo/social-contracts').VideoCreditEstimate> {
    return this.request(`/video-engine/estimate?depth=${encodeURIComponent(depth)}`);
  }

  listVideoJobs(): Promise<{ data: import('@zyvo/social-contracts').VideoJobRecord[] }> {
    return this.request('/video-engine/jobs');
  }

  createVideoJob(payload: {
    source_asset_id: number;
    analysis_depth?: import('@zyvo/social-contracts').VideoAnalysisDepth;
    edit_mode?: import('@zyvo/social-contracts').VideoEditMode;
    language?: string;
    custom_instructions?: string;
    target_formats?: Array<'9:16' | '1:1' | '16:9' | '4:5'>;
    idempotency_key?: string;
  }): Promise<{ job: import('@zyvo/social-contracts').VideoJobRecord }> {
    return this.request('/video-engine/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  analyzeVideoJob(uuid: string, forceRefresh = false): Promise<{ job: import('@zyvo/social-contracts').VideoJobRecord }> {
    return this.request(`/video-engine/jobs/${encodeURIComponent(uuid)}/analyze`, {
      method: 'POST',
      body: JSON.stringify({ force_refresh: forceRefresh }),
    });
  }

  updateVideoPlan(
    uuid: string,
    payload: Record<string, unknown>
  ): Promise<{ job: import('@zyvo/social-contracts').VideoJobRecord }> {
    return this.request(`/video-engine/jobs/${encodeURIComponent(uuid)}/plan`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  renderVideoJob(uuid: string): Promise<{ job: import('@zyvo/social-contracts').VideoJobRecord }> {
    return this.request(`/video-engine/jobs/${encodeURIComponent(uuid)}/render`, {
      method: 'POST',
    });
  }

  cancelVideoJob(uuid: string): Promise<{ job: import('@zyvo/social-contracts').VideoJobRecord }> {
    return this.request(`/video-engine/jobs/${encodeURIComponent(uuid)}/cancel`, {
      method: 'POST',
    });
  }

  retryVideoJob(uuid: string): Promise<{ job: import('@zyvo/social-contracts').VideoJobRecord }> {
    return this.request(`/video-engine/jobs/${encodeURIComponent(uuid)}/retry`, {
      method: 'POST',
    });
  }

  // Daily Social Subscription (Stripe recurring daily billing)
  getDailySubscription(): Promise<{ data: import('@zyvo/social-contracts').DailySubscriptionSummary }> {
    return this.request('/subscription');
  }

  startDailySubscriptionCheckout(payload: {
    daily_posts: number;
    confirm_recurring_billing: boolean;
    app_redirect_uri?: string;
    idempotency_key?: string;
  }): Promise<{
    data: {
      checkout_url: string;
      session_id: string;
      subscription: import('@zyvo/social-contracts').DailySubscriptionRecord;
    };
  }> {
    return this.request('/subscription/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateDailySubscriptionQuantity(
    dailyPosts: number,
    idempotencyKey?: string
  ): Promise<{
    message: string;
    data: { subscription: import('@zyvo/social-contracts').DailySubscriptionRecord };
  }> {
    return this.request('/subscription/quantity', {
      method: 'PUT',
      body: JSON.stringify({
        daily_posts: dailyPosts,
        ...(idempotencyKey ? { idempotency_key: idempotencyKey } : {}),
      }),
    });
  }

  cancelDailySubscription(payload: {
    immediately?: boolean;
    reason?: string;
  } = {}): Promise<{
    message: string;
    data: { subscription: import('@zyvo/social-contracts').DailySubscriptionRecord };
  }> {
    return this.request('/subscription/cancel', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  resumeDailySubscription(): Promise<{
    message: string;
    data: { subscription: import('@zyvo/social-contracts').DailySubscriptionRecord };
  }> {
    return this.request('/subscription/resume', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  createDailySubscriptionCardUpdate(appRedirectUri?: string): Promise<{
    data: { url: string; mode: 'billing_portal' | 'setup_checkout' };
  }> {
    return this.request('/subscription/card-update', {
      method: 'POST',
      body: JSON.stringify(appRedirectUri ? { app_redirect_uri: appRedirectUri } : {}),
    });
  }

  listDailySubscriptionPayments(): Promise<{
    data: import('@zyvo/social-contracts').DailySubscriptionPayment[];
  }> {
    return this.request('/subscription/payments');
  }

  // AI Engagement & Auto Replies (synced bidirectionally with ZYVO ERP)
  getEngagementSettings(): Promise<{
    data: import('@zyvo/social-contracts').SocialEngagementSettingsResponse;
  }> {
    return this.request('/engagement/settings');
  }

  updateEngagementSettings(
    payload: Partial<import('@zyvo/social-contracts').SocialEngagementSettingsRecord> & {
      expected_version?: number;
    }
  ): Promise<{
    message: string;
    data: import('@zyvo/social-contracts').SocialEngagementSettingsRecord;
  }> {
    return this.request('/engagement/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  getEngagementSummary(): Promise<{
    data: import('@zyvo/social-contracts').SocialEngagementMetrics;
  }> {
    return this.request('/engagement/summary');
  }

  listEngagementInteractions(params: {
    platform?: string;
    status?: string;
    interaction_type?: 'comment' | 'review';
    unanswered_only?: boolean;
  } = {}): Promise<{
    data: import('@zyvo/social-contracts').SocialEngagementInteractionRecord[];
  }> {
    const sp = new URLSearchParams();
    if (params.platform) sp.set('platform', params.platform);
    if (params.status) sp.set('status', params.status);
    if (params.interaction_type) sp.set('interaction_type', params.interaction_type);
    if (params.unanswered_only) sp.set('unanswered_only', '1');
    const qs = sp.toString();
    return this.request(`/engagement/interactions${qs ? `?${qs}` : ''}`);
  }

  approveEngagementInteraction(
    interactionId: number,
    replyText?: string
  ): Promise<{
    message: string;
    data: import('@zyvo/social-contracts').SocialEngagementInteractionRecord;
  }> {
    return this.request(`/engagement/interactions/${interactionId}/approve`, {
      method: 'POST',
      body: JSON.stringify(replyText ? { reply_text: replyText } : {}),
    });
  }

  ignoreEngagementInteraction(interactionId: number): Promise<{
    message: string;
    data: import('@zyvo/social-contracts').SocialEngagementInteractionRecord;
  }> {
    return this.request(`/engagement/interactions/${interactionId}/ignore`, {
      method: 'POST',
    });
  }

  retryEngagementInteraction(interactionId: number): Promise<{
    message: string;
    data: import('@zyvo/social-contracts').SocialEngagementInteractionRecord;
  }> {
    return this.request(`/engagement/interactions/${interactionId}/retry`, {
      method: 'POST',
    });
  }
}
