export type SocialPlatform =
  | 'google_business_profile'
  | 'facebook_page'
  | 'instagram_professional'
  | 'tiktok';

export type ContentPlatform = SocialPlatform | 'multi';

export type ContentFormat =
  | 'post'
  | 'carousel'
  | 'story'
  | 'reel'
  | 'short_video'
  | 'offer'
  | 'update';

export type ToneOfVoice =
  | 'professional'
  | 'friendly'
  | 'bold'
  | 'luxury'
  | 'educational'
  | 'playful'
  | 'inspirational';

export type SupportedLanguage = 'en' | 'pt' | 'fr' | 'es';

export type ConnectionStatus =
  | 'connected'
  | 'authorization_required'
  | 'publishing_enabled'
  | 'pending_approval'
  | 'expired'
  | 'error';

export type ContentStatus = 'draft' | 'ready' | 'scheduled' | 'published' | 'archived';

export type PublicationStatus =
  | 'draft'
  | 'scheduled'
  | 'queued'
  | 'publishing'
  | 'published'
  | 'failed'
  | 'canceled';

export interface AuthUser {
  id: number;
  name: string;
  surname?: string | null;
  email: string;
  role_id?: number | null;
  company_id: number;
  language: SupportedLanguage;
}

export interface AuthCompany {
  id: number;
  reference?: number | null;
  name: string;
  email?: string | null;
  slogan?: string | null;
  description?: string | null;
  language?: string | null;
  image?: string | null;
}

export interface Capabilities {
  ai_text_available: boolean;
  ai_image_available: boolean;
  video_ai_editing_available: boolean;
}

export interface LoginResponse {
  token: string;
  token_type: 'Bearer';
  user: AuthUser;
  company: AuthCompany | null;
}

export interface AuthMeResponse {
  user: AuthUser;
  company: AuthCompany | null;
  brand_profile: SocialBrandProfile | null;
  capabilities: Capabilities;
}

export interface SocialBrandProfile {
  id?: number;
  company_id?: number;
  brand_name: string | null;
  tagline: string | null;
  business_description: string | null;
  industry: string | null;
  target_audience: string | null;
  tone_of_voice: ToneOfVoice;
  default_language: SupportedLanguage;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color?: string | null;
  brand_colors?: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
  };
  website_url: string | null;
  default_cta: string | null;
  default_hashtags: string[];
  logo_path?: string | null;
  is_online_only?: boolean;
  show_address_in_content?: boolean;
}

export type AiFillFieldName =
  | 'title'
  | 'business_name'
  | 'tagline'
  | 'short_description'
  | 'description'
  | 'full_description'
  | 'body'
  | 'cta'
  | 'target_audience'
  | 'prompt'
  | 'hashtags';

export interface SocialAccount {
  id: number;
  company_id: number;
  platform: SocialPlatform;
  external_account_id: string;
  external_page_id?: string | null;
  account_name: string | null;
  account_handle: string | null;
  avatar_url?: string | null;
  connection_status: ConnectionStatus;
  publishing_enabled: boolean;
  granted_scopes: string[] | null;
  missing_scopes: string[] | null;
  token_expires_at?: string | null;
  last_synced_at?: string | null;
  last_error?: string | null;
}

export interface PlatformConnectionSummary {
  platform: SocialPlatform;
  oauth_configured: boolean;
  required_scopes: string[];
  connected_count: number;
  publishing_enabled_count: number;
  accounts: SocialAccount[];
}

export interface SocialAccountsResponse {
  accounts: SocialAccount[];
  platforms: PlatformConnectionSummary[];
}

export interface SocialContentAsset {
  id: number;
  company_id: number;
  social_content_id?: number | null;
  asset_type: 'image' | 'video';
  source: 'ai_generated' | 'uploaded' | 'product_catalog';
  original_filename?: string | null;
  mime_type?: string | null;
  size_bytes: number;
  width?: number | null;
  height?: number | null;
  duration_seconds?: number | null;
  ai_prompt?: string | null;
  ai_provider?: string | null;
  ai_model?: string | null;
  caption_tracks?: Array<{ start: number; end: number; text: string }> | null;
  edit_metadata?: Record<string, unknown> | null;
  export_status: 'ready' | 'pending' | 'processing' | 'failed' | 'not_implemented';
  signed_url?: string | null;
  signed_player_url?: string | null;
  created_at: string;
}

export interface PlatformAdaptation {
  body: string;
  hashtags: string[];
  call_to_action: string;
}

export interface ContentVariation {
  angle: string;
  title: string;
  body: string;
}

export interface SocialContent {
  id: number;
  company_id: number;
  product_id?: number | null;
  title: string;
  objective?: string | null;
  business_description?: string | null;
  target_audience?: string | null;
  tone_of_voice?: ToneOfVoice | null;
  language: SupportedLanguage;
  platform: ContentPlatform;
  content_format: ContentFormat;
  body: string;
  hashtags: string[] | null;
  call_to_action?: string | null;
  status: ContentStatus;
  ai_generated: boolean;
  ai_provider?: string | null;
  ai_model?: string | null;
  metadata?: {
    instruction?: string | null;
    product_name?: string | null;
    product_price?: number | null;
    target_platforms?: SocialPlatform[];
    suggested_image_prompt?: string | null;
    cta_url?: string | null;
    cta_source?: string | null;
    cta_action_type?: string | null;
  } | null;
  platform_adaptations?: Partial<Record<SocialPlatform, PlatformAdaptation>> | null;
  variations?: ContentVariation[] | null;
  assets?: SocialContentAsset[];
  publications?: SocialPublication[];
  created_at: string;
  updated_at: string;
}

export interface SocialPublicationLog {
  id: number;
  event: string;
  status: string;
  message?: string | null;
  context?: Record<string, unknown> | null;
  created_at: string;
}

export interface SocialPublication {
  id: number;
  company_id: number;
  social_content_id: number;
  social_account_id: number;
  platform: SocialPlatform;
  idempotency_key: string;
  status: PublicationStatus;
  scheduled_at?: string | null;
  timezone: string;
  published_at?: string | null;
  external_post_id?: string | null;
  external_permalink?: string | null;
  attempts: number;
  max_attempts: number;
  last_error?: string | null;
  last_attempted_at?: string | null;
  content?: Pick<SocialContent, 'id' | 'title' | 'platform' | 'content_format' | 'body' | 'hashtags'>;
  account?: Pick<SocialAccount, 'id' | 'platform' | 'account_name' | 'account_handle' | 'connection_status' | 'publishing_enabled'>;
  logs?: SocialPublicationLog[];
  created_at: string;
  updated_at: string;
}

export interface WalletLedgerEntry {
  id: number;
  entry_type: string;
  reference_type?: string | null;
  amount: number;
  balance_after: number;
  description?: string | null;
  created_at?: string | null;
}

export interface WalletSummary {
  wallet_available: boolean;
  wallet_id: number | null;
  currency: string;
  status: string;
  balance: number;
  reserved: number;
  available: number;
  total_social_spent: number;
  low_balance_threshold?: number | null;
  is_low_balance: boolean;
  topup_url: string;
  pricing_table: Record<string, { label: string; cost: number; configured: boolean }>;
  recent_ledger: WalletLedgerEntry[];
}

export interface WalletEstimate {
  operation: string;
  label: string;
  estimated_cost: number;
  pricing_configured: boolean;
  currency: string;
  available_balance: number;
  sufficient_balance: boolean;
  topup_url: string;
}

export interface BillingResult {
  charged: boolean;
  amount: number;
  currency: string;
  operation: string;
  pricing_configured: boolean;
  balance_after?: number;
}

export interface DashboardAiSuggestion {
  id: string;
  type: 'promotion' | 'underpromoted_product' | 'calendar_gap' | 'channel_setup';
  title: string;
  reason: string;
  prompt: string | null;
  action?: string;
  product_id: number | null;
}

export interface DashboardResponse {
  summary: {
    total_contents: number;
    draft_contents: number;
    total_assets: number;
    scheduled_publications: number;
    published_publications: number;
    failed_publications: number;
    connected_accounts: number;
    publishing_enabled_accounts: number;
    brand_configured: boolean;
  };
  wallet: WalletSummary | null;
  ai_suggestions: DashboardAiSuggestion[];
  accounts: SocialAccount[];
  upcoming_publications: SocialPublication[];
  recent_publications: SocialPublication[];
}

export interface AiStatusResponse {
  text_generation: { available: boolean; provider: string | null };
  image_generation: { available: boolean; provider: string | null; model: string | null };
  video_ai_editing: { available: boolean; status: string };
}

export interface ProductImageItem {
  id: string;
  asset_id: number | null;
  url: string;
  label: string;
  source: 'product_primary' | 'product_gallery' | 'variant' | 'library' | string;
}

export interface ProductMusicTrackItem {
  id: number;
  title: string;
  artist?: string | null;
  mood: string;
  duration_seconds?: number | null;
  license_type?: string | null;
}

export interface ProductMediaResponse {
  product_id: number;
  images: ProductImageItem[];
  music_tracks: ProductMusicTrackItem[];
}

export type ProductCreativeType = 'carousel' | 'design' | 'short_video';

export interface ProductCreativeResponse {
  data: {
    creative_type: ProductCreativeType;
    content: SocialContent;
    generated_asset: SocialContentAsset | null;
    selected_assets: SocialContentAsset[];
    music_used: { id: number; title: string; mood: string } | null;
    video_render: {
      ffmpeg_rendered: boolean;
      duration_seconds: number | null;
      aspect_ratio: string;
      note: string | null;
    } | null;
  };
  billing?: BillingResult;
}

export interface ProductOption {
  id: number;
  name: string;
  description?: string | null;
  image?: string | null;
  images?: ProductImageItem[];
  price?: number | null;
  featured?: boolean;
}

export interface PromotionOption {
  id: number;
  name: string;
  description?: string | null;
  start_date?: string | null;
  end_date?: string | null;
}

export interface AssistantResponse {
  reply: string;
  intent: 'create_post' | 'weekly_plan' | 'campaign_advice' | string;
  created_contents: SocialContent[];
  requires_confirmation: boolean;
  provider: string;
  model: string;
}

export interface AutopilotSetting {
  id?: number;
  company_id?: number;
  enabled: boolean;
  paused?: boolean;
  posts_per_week: number;
  target_platforms: SocialPlatform[];
  priority_product_ids: number[];
  languages: SupportedLanguage[];
  tone_of_voice: ToneOfVoice;
  content_categories: string[];
  preferred_times: string[];
  timezone: string;
  approval_mode: 'manual_approval' | 'auto_publish_when_authorized';
  last_generated_at?: string | null;
}

export interface BatchPublicationResponse {
  data: SocialPublication[];
  errors: Array<{ social_account_id: number; platform: SocialPlatform; message: string }>;
}

export interface PlatformPreviewItem {
  platform: SocialPlatform;
  valid: boolean;
  validation_errors: string[];
  formatted_payload: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export const PLATFORM_META: Record<
  SocialPlatform,
  {
    label: string;
    shortLabel: string;
    maxChars: number;
    requiresMedia: boolean;
    accentColor: string;
  }
> = {
  google_business_profile: {
    label: 'Google Business Profile',
    shortLabel: 'Google',
    maxChars: 1500,
    requiresMedia: false,
    accentColor: '#1A73E8',
  },
  facebook_page: {
    label: 'Facebook Pages',
    shortLabel: 'Facebook',
    maxChars: 63206,
    requiresMedia: false,
    accentColor: '#1877F2',
  },
  instagram_professional: {
    label: 'Instagram Professional',
    shortLabel: 'Instagram',
    maxChars: 2200,
    requiresMedia: true,
    accentColor: '#E1306C',
  },
  tiktok: {
    label: 'TikTok',
    shortLabel: 'TikTok',
    maxChars: 2200,
    requiresMedia: true,
    accentColor: '#111827',
  },
};

export function validateDraftForPlatform(
  platform: SocialPlatform,
  body: string,
  hasMedia: boolean
): string[] {
  const meta = PLATFORM_META[platform];
  const errors: string[] = [];
  const trimmed = body.trim();

  if (!trimmed && !hasMedia) {
    errors.push(`${meta.label} requires text or media.`);
  }
  if (trimmed.length > meta.maxChars) {
    errors.push(`${meta.label} exceeds the ${meta.maxChars.toLocaleString()} character limit.`);
  }
  if (meta.requiresMedia && !hasMedia) {
    errors.push(`${meta.label} requires at least one image or video asset.`);
  }
  return errors;
}

export type BusinessCategoryId =
  | 'restaurant'
  | 'beauty_salon'
  | 'barbershop'
  | 'health_wellness'
  | 'retail_shop'
  | 'professional_services'
  | 'hospitality'
  | 'education'
  | 'ecommerce'
  | 'other';

export type MarketingGoalId =
  | 'attract_clients'
  | 'increase_sales'
  | 'promote_products'
  | 'increase_visibility'
  | 'professional_presence'
  | 'keep_clients_informed';

export interface OtpRequestResponse {
  status: 'otp_sent' | 'cooldown';
  throttled?: boolean;
  message: string;
  cooldown_seconds: number;
  expires_in_seconds: number;
}

export interface DiscoveredCompanyChoice {
  company_id: number;
  user_id: number;
  name: string;
  role: string;
  city?: string | null;
  country?: string | null;
  language?: SupportedLanguage;
}

export interface OnboardingDraft {
  email?: string;
  current_step?: string;
  business_name?: string;
  business_category?: BusinessCategoryId | string;
  goals?: string[];
  country_code?: string;
  country_name?: string;
  region?: string;
  city?: string;
  language?: SupportedLanguage;
  website_url?: string;
  primary_color?: string;
  secondary_color?: string;
  owner_name?: string;
}

export interface AiWelcomePayload {
  greeting: string;
  summary: string;
  company_name: string;
  business_category: string;
  goals: string[];
  products_found: number;
  connected_accounts: number;
  recommended_platforms: string[];
  content_pillars: string[];
  suggested_schedule: {
    posts_per_week: number;
    best_days: string[];
    best_time: string;
  };
  first_post_prompt: string;
}

export interface OtpVerifyResponse {
  ok: boolean;
  resolution: 'authenticated' | 'select_company' | 'onboarding_required' | 'invitation_required';
  access_role?: string;
  token?: string;
  token_type?: 'Bearer';
  user?: AuthUser;
  company?: AuthCompany | null;
  brand_profile?: SocialBrandProfile | null;
  ai_welcome?: AiWelcomePayload;
  onboarding_token?: string;
  companies?: DiscoveredCompanyChoice[];
  current_step?: string;
  resumed?: boolean;
  draft?: OnboardingDraft;
  message?: string;
  companies_pending_approval?: string[];
}

export interface CountryOption {
  id: number;
  code: string;
  name: string;
  suggested_language: SupportedLanguage;
}

export interface RegionOption {
  id: number;
  code: string;
  name: string;
}

export type AdaptationMode = 'auto' | 'same_content';

export interface AccountSummaryItem {
  id: number;
  platform: SocialPlatform;
  external_account_id: string;
  external_page_id?: string | null;
  account_name: string | null;
  account_handle: string | null;
  avatar_url?: string | null;
  connection_status: ConnectionStatus;
  publishing_enabled: boolean;
  can_publish: boolean;
  token_expired: boolean;
  granted_scopes: string[];
  missing_scopes: string[];
  last_error?: string | null;
  metadata?: Record<string, unknown>;
}

export interface MetaRelationshipPair {
  facebook_page: AccountSummaryItem;
  instagram_account: AccountSummaryItem | null;
  relationship_status: 'linked' | 'unlinked';
  facebook_publishable: boolean;
  instagram_publishable: boolean;
  linking_guide?: string[] | null;
}

export interface UnmatchedInstagramItem {
  instagram_account: AccountSummaryItem;
  relationship_status: 'linked_to_other_page' | 'missing_facebook_page';
  linked_facebook_page_id?: string | null;
  reason: string;
  linking_guide: string[];
}

export interface AccountRelationshipsResponse {
  summary: {
    total_accounts: number;
    eligible_for_publishing: number;
    needs_attention: number;
    counts_by_platform: Record<SocialPlatform, number>;
  };
  meta_relationships: MetaRelationshipPair[];
  unmatched_instagram: UnmatchedInstagramItem[];
  google_locations: AccountSummaryItem[];
  tiktok_accounts: AccountSummaryItem[];
}

export interface ConnectionAssistantResponse {
  intent: string;
  reply: string;
  guided_steps?: string[];
  official_url?: string;
  diagnostics?: Array<{
    id: number;
    account_name: string | null;
    platform: SocialPlatform;
    status: ConnectionStatus;
    reason: string;
  }>;
  recommended_actions?: Array<{
    type: string;
    label: string;
    platform?: SocialPlatform;
    url?: string;
  }>;
}

export interface DestinationValidationItem {
  social_account_id: number;
  platform: SocialPlatform;
  account_name: string | null;
  account_handle: string | null;
  connection_status: ConnectionStatus;
  can_publish: boolean;
  valid: boolean;
  errors: string[];
  warnings: string[];
  adaptation_mode: AdaptationMode;
  preview: Record<string, unknown>;
}

export interface ValidateDestinationsResponse {
  content_id: number;
  adaptation_mode: AdaptationMode;
  summary: {
    total: number;
    valid: number;
    invalid: number;
  };
  destinations: DestinationValidationItem[];
}

export type AssetAutopilotPolicy = 'approved_auto' | 'manual_approval' | 'do_not_use' | 'archived';
export type AutopilotAutomationLevel = 'assisted' | 'semi_automatic' | 'full_autopilot';

export interface AssetAiAnalysis {
  summary: string;
  detected_category: string;
  visual_style: string;
  dominant_colors: string[];
  aspect_ratio: number;
  suitable_platforms: SocialPlatform[];
  suitable_formats: ContentFormat[];
  promotional_ready: boolean;
  campaign_opportunities: string[];
  video_highlights?: Array<{ start_sec: number; end_sec: number; label: string }>;
  privacy_note?: string;
}

export interface SmartMediaAsset extends SocialContentAsset {
  category?: string;
  collection_name?: string | null;
  tags?: string[] | null;
  ai_analysis?: AssetAiAnalysis | null;
  is_favorite?: boolean;
  is_archived?: boolean;
  autopilot_policy?: AssetAutopilotPolicy;
  usage_count?: number;
  max_reuse_limit?: number | null;
  last_used_at?: string | null;
  analyzed_at?: string | null;
}

export interface AutopilotRunRecord {
  id: number;
  company_id: number;
  social_content_id: number | null;
  automation_level: AutopilotAutomationLevel;
  decision: 'draft_created' | 'pending_approval' | 'auto_published' | 'skipped_paused' | 'blocked_safety' | 'failed';
  selected_asset_ids?: number[] | null;
  target_account_ids?: number[] | null;
  safety_checks?: {
    passed?: boolean;
    blocking_reasons?: string[];
  } | null;
  notes?: string | null;
  created_at: string;
}

export type MarketplaceServiceModel =
  | 'physical_storefront'
  | 'office'
  | 'home_based'
  | 'mobile_service'
  | 'online_only'
  | 'multi_location';

export type MarketplaceBusinessType = 'service' | 'retail' | 'restaurant' | 'hybrid';

export interface MarketplaceCategoryItem {
  id: number;
  name: string;
  slug: string;
  icon?: string | null;
  color?: string | null;
  description?: string | null;
}

export interface MarketplaceCatalogItem {
  id: number;
  name: string;
  type: 'product' | 'service';
  category: string | null;
  description: string;
  price: number | null;
  currency: string | null;
  price_visible: boolean;
  image_url: string | null;
  marketplace_enabled: boolean;
  marketplace_featured: boolean;
}

export interface MarketplaceCompleteness {
  score: number;
  ready_to_publish: boolean;
  is_published: boolean;
  status: 'draft' | 'published';
  completed_fields: string[];
  missing_essential_fields: string[];
  optional_improvements: string[];
  inconsistencies: string[];
}

export interface MarketplaceProfilePayload {
  id: number;
  company_id: number;
  public_name: string;
  slug: string;
  status: 'draft' | 'published';
  is_enabled: boolean;
  is_published: boolean;
  published_at: string | null;
  business_type: MarketplaceBusinessType;
  primary_category: MarketplaceCategoryItem | null;
  secondary_category_ids: number[];
  short_description: string | null;
  description: string | null;
  marketplace_intro: string | null;
  specialties: string[];
  unique_selling_points: string[];
  keywords: string[];
  seo_title: string | null;
  seo_description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  contact: {
    email: string | null;
    phone: string | null;
    whatsapp: string | null;
    website: string | null;
    facebook_url: string | null;
    instagram_url: string | null;
    tiktok_url: string | null;
  };
  location: {
    country: string | null;
    state: string | null;
    city: string | null;
    address: string | null;
    postal_code: string | null;
    latitude: number | null;
    longitude: number | null;
    google_place_id?: string | null;
    geocoding_status?: string | null;
    service_model: MarketplaceServiceModel;
    service_areas: string[];
    selected_location_ids: number[];
  };
  locations: Array<{
    id: number;
    name: string;
    city: string | null;
    neighborhood: string | null;
    house_number: string | null;
    status: string;
  }>;
  opening_hours: Record<string, Array<{ open: string; close: string }>>;
  appointment_only: boolean;
  visibility: {
    show_phone: boolean;
    show_address: boolean;
    show_prices: boolean;
    accept_orders: boolean;
    accept_appointments: boolean;
    show_reviews: boolean;
  };
  languages_supported: string[];
  payment_methods: string[];
  delivery_options: string[];
  completeness: MarketplaceCompleteness;
  catalog: {
    products: MarketplaceCatalogItem[];
    services: MarketplaceCatalogItem[];
    products_count: number;
    services_count: number;
    show_prices: boolean;
    missing_images_count: number;
    missing_images: Array<{ id: number; name: string }>;
  };
  media: {
    approved_count: number;
    recommended_logo: { asset_id: number; url: string; filename: string } | null;
    recommended_cover: { asset_id: number; url: string; filename: string } | null;
    gallery_candidates: Array<{ asset_id: number; url: string; filename: string }>;
    missing_recommendations: string[];
  };
  gallery: Array<{ id: number; image_url: string; title: string | null; kind: string; sort_order: number }>;
  sync: {
    auto_sync_enabled: boolean;
    auto_sync_paused_at: string | null;
    pending_changes_count: number;
    pending_changes: Array<{
      field: string;
      commercial_value: string;
      marketplace_value: string;
      owner_edited_protected: boolean;
    }>;
  };
  owner_edited_fields: string[];
  audit_history: Array<Record<string, unknown>>;
}

export interface GooglePlacePrediction {
  place_id: string;
  description: string;
  main_text: string;
  secondary_text: string;
  types: string[];
}

export interface GooglePlacesAutocompleteResponse {
  ok: boolean;
  configured: boolean;
  provider: 'google_places';
  error_code?: string;
  message?: string;
  predictions: GooglePlacePrediction[];
}

export interface GooglePlaceAddressDetails {
  place_id: string;
  formatted_address: string;
  country: string | null;
  country_code: string | null;
  state: string | null;
  city: string | null;
  municipality: string | null;
  street: string | null;
  building: string | null;
  postal_code: string | null;
  latitude: number | null;
  longitude: number | null;
  geocoding_status: string;
}

export interface GooglePlaceDetailsResponse {
  ok: boolean;
  configured: boolean;
  provider: 'google_places';
  error_code?: string;
  message?: string;
  address: GooglePlaceAddressDetails | null;
}

export interface MarketplaceAddressParseResponse {
  valid: boolean;
  needs_confirmation: boolean;
  ambiguity_notes: string[];
  parsed: {
    place_id?: string | null;
    country: string | null;
    country_code?: string | null;
    state: string | null;
    city: string | null;
    municipality: string | null;
    street: string | null;
    building: string | null;
    postal_code: string | null;
    latitude: number | null;
    longitude: number | null;
    service_model: MarketplaceServiceModel;
    normalized_address: string;
  };
  geocoding_status: string;
}

export interface MarketplaceHoursParseResponse {
  valid: boolean;
  appointment_only: boolean;
  opening_hours: Record<string, Array<{ open: string; close: string }>>;
  open_days_count: number;
  needs_confirmation: boolean;
  summary: string;
}

export type VideoAnalysisDepth = 'basic' | 'standard' | 'deep';
export type VideoEditMode =
  | 'smart_edit'
  | 'social_media_short'
  | 'professional_edit'
  | 'highlights'
  | 'platform_adaptation'
  | 'custom_edit';

export interface VideoCreditEstimate {
  analysis_depth: VideoAnalysisDepth;
  label: string;
  max_frames: number;
  transcribe_audio: boolean;
  breakdown: {
    transcription: number;
    vision_frames: number;
    understanding_plan: number;
  };
  estimated_cost: number;
  currency: string;
  available_balance: number;
  wallet_available: boolean;
  sufficient_balance: boolean;
  topup_url: string;
}

export interface VideoOutputRecord {
  id: number;
  job_id: number;
  platform: string | null;
  format_label: '9:16' | '1:1' | '16:9' | '4:5';
  filename: string;
  size_bytes: number;
  duration_seconds: number;
  width: number;
  height: number;
  fps: number;
  has_audio: boolean;
  subtitle_path: string | null;
  quality_passed: boolean;
  quality_checks?: Record<string, unknown> | null;
  preview_url?: string | null;
  player_url?: string | null;
  download_url?: string | null;
}

export interface VideoAiInvocationRecord {
  id: number;
  step: string;
  provider: string;
  model: string;
  estimated_cost: number;
  settled_cost: number;
  currency: string;
  total_tokens: number;
  frames_count: number;
  audio_seconds: number;
  status: 'reserved' | 'succeeded' | 'failed' | 'released';
  error_message?: string | null;
}

export interface VideoJobRecord {
  id: number;
  uuid: string;
  company_id: number;
  module: string;
  feature: string;
  source_filename: string;
  status:
    | 'queued'
    | 'extracting'
    | 'analyzing'
    | 'planned'
    | 'rendering'
    | 'validating'
    | 'completed'
    | 'failed'
    | 'cancelled';
  progress_percent: number;
  analysis_depth: VideoAnalysisDepth;
  edit_mode: VideoEditMode;
  language: string;
  custom_instructions?: string | null;
  audio_preferences?: Record<string, unknown> | null;
  subtitle_preferences?: Record<string, unknown> | null;
  target_formats?: Array<'9:16' | '1:1' | '16:9' | '4:5'> | null;
  metadata?: {
    duration_seconds?: number;
    width?: number;
    height?: number;
    fps?: number;
    codec?: string | null;
    has_audio?: boolean;
    size_bytes?: number;
  } | null;
  analysis_result?: {
    summary?: string;
    transcript?: string;
    frames_sampled?: number;
    cache_hit?: boolean;
    visual_analysis?: Record<string, unknown>;
    audio_analysis?: Record<string, unknown>;
    marketing?: {
      topic?: string;
      target_audience?: string;
      objective?: string;
      suitable_platforms?: string[];
      cta?: string;
      suggested_caption?: string;
      hashtags?: string[];
    };
    scenes?: Array<{ start: number; end: number; label: string; description?: string; keep?: boolean }>;
    recommended_cuts?: Array<{ start: number; end: number; label: string; transition?: string; reason?: string }>;
    subtitles_recommended?: boolean;
  } | null;
  edit_plan?: {
    edit_mode: VideoEditMode;
    original_duration_seconds: number;
    recommended_duration_seconds: number;
    segments: Array<{ order: number; start: number; end: number; label: string; speed: number; transition: string }>;
    removed_segments?: Array<{ start: number; end: number }>;
    target_formats: Array<'9:16' | '1:1' | '16:9' | '4:5'>;
    audio?: Record<string, unknown>;
    subtitles?: {
      enabled: boolean;
      burn_in: boolean;
      generate_srt: boolean;
      language: string;
      position: string;
      cues: Array<{ start: number; end: number; text: string }>;
    };
  } | null;
  quality_report?: { all_passed?: boolean; formats?: Record<string, unknown> } | null;
  error_message?: string | null;
  outputs?: VideoOutputRecord[];
  ai_invocations?: VideoAiInvocationRecord[];
  created_at?: string;
}

export type DailySubscriptionStatus =
  | 'incomplete'
  | 'active'
  | 'past_due'
  | 'paused'
  | 'canceled'
  | 'unpaid';

export interface DailySubscriptionPricing {
  currency: string;
  unit_price_cents: number;
  unit_price_dollars: number;
  min_daily_posts: number;
  max_daily_posts: number;
  preset_quantities: number[];
}

export interface DailySubscriptionRecord {
  id: number;
  status: DailySubscriptionStatus;
  plan_label: string;
  daily_posts_limit: number;
  unit_price_cents: number;
  unit_price_dollars: number;
  daily_amount_cents: number;
  daily_price_dollars: number;
  currency: string;
  payment_method_brand: string | null;
  payment_method_last4: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  next_billing_at: string | null;
  cancel_at_period_end: boolean;
  can_resume?: boolean;
  can_resubscribe?: boolean;
  canceled_at: string | null;
  ends_at: string | null;
  failed_payment_count: number;
  last_payment_error: string | null;
  created_at: string | null;
}

export interface DailySubscriptionPayment {
  id: number;
  status: 'paid' | 'failed' | 'refunded' | 'open';
  amount_cents: number;
  amount_dollars: number;
  currency: string;
  daily_posts_quantity: number;
  billing_period_start: string | null;
  billing_period_end: string | null;
  receipt_url: string | null;
  invoice_pdf: string | null;
  failure_message: string | null;
  paid_at: string | null;
  created_at: string | null;
}

export interface DailyAllowanceRecord {
  date: string | null;
  posts_allocated: number;
  posts_used: number;
  posts_remaining: number;
  status: 'active' | 'exhausted' | 'suspended_payment_failed' | 'canceled';
}

export interface DailySubscriptionConnectedNetwork {
  id: number;
  platform: SocialPlatform;
  display_name: string;
  username: string | null;
  can_publish: boolean;
}

export interface DailySubscriptionPlanTier {
  code: string;
  name: string;
  daily_posts: number;
  daily_price_cents: number;
  daily_price_dollars: number;
  currency: string;
  recommended: boolean;
  daily_replies_limit: number;
  included_features: string[];
  supported_networks: SocialPlatform[];
}

export interface DailySubscriptionEntitlements {
  content_publishing: boolean;
  facebook_replies: boolean;
  instagram_replies: boolean;
  google_reviews_replies: boolean;
  auto_reply_allowed: boolean;
  daily_replies_limit: number;
  monthly_replies_limit: number | null;
}

export interface DailySubscriptionAccess {
  has_active_subscription: boolean;
  requires_payment_action: boolean;
  show_plans_modal: boolean;
  status: DailySubscriptionStatus | 'none';
}

export interface DailySubscriptionSummary {
  stripe_configured: boolean;
  pricing: DailySubscriptionPricing;
  plans?: DailySubscriptionPlanTier[];
  entitlements?: DailySubscriptionEntitlements;
  subscription_access?: DailySubscriptionAccess;
  subscription: DailySubscriptionRecord | null;
  today_allowance: DailyAllowanceRecord | null;
  connected_networks: DailySubscriptionConnectedNetwork[];
  payments: DailySubscriptionPayment[];
}

export type EngagementReplyMode = 'manual_approval' | 'automatic';
export type EngagementTone = 'professional' | 'friendly' | 'elegant' | 'casual' | 'premium' | 'custom';
export type NegativeReviewPolicy = 'manual_approval' | 'auto_empathetic' | 'escalate_only';
export type EngagementInteractionStatus =
  | 'received'
  | 'processing'
  | 'awaiting_approval'
  | 'approved'
  | 'published'
  | 'failed'
  | 'ignored';

export interface SocialEngagementSettingsRecord {
  id: number;
  company_id: number;
  enabled: boolean;
  facebook_enabled: boolean;
  instagram_enabled: boolean;
  google_reviews_enabled: boolean;
  reply_mode: EngagementReplyMode;
  facebook_reply_mode: EngagementReplyMode;
  instagram_reply_mode: EngagementReplyMode;
  google_reply_mode: EngagementReplyMode;
  tone: EngagementTone;
  custom_tone_label: string | null;
  language: string;
  custom_instructions: string | null;
  business_hours: Record<string, unknown> | null;
  negative_review_policy: NegativeReviewPolicy;
  negative_review_max_stars: number;
  spam_filter_enabled: boolean;
  sensitive_keywords: string[];
  version: number;
  last_updated_source: string;
  last_synced_erp_at: string | null;
  updated_at: string | null;
}

export interface SocialEngagementMetrics {
  comments_needing_reply: number;
  new_reviews: number;
  auto_replies_today: number;
  pending_approval: number;
  published_total: number;
  failed_count: number;
}

export interface SocialEngagementInteractionRecord {
  id: number;
  company_id: number;
  social_account_id: number | null;
  platform: SocialPlatform;
  interaction_type: 'comment' | 'review';
  external_interaction_id: string;
  external_parent_id: string | null;
  author_name: string | null;
  author_handle: string | null;
  content_text: string | null;
  star_rating: number | null;
  sentiment: string | null;
  is_sensitive: boolean;
  is_spam: boolean;
  status: EngagementInteractionStatus;
  ai_suggested_reply: string | null;
  final_reply_text: string | null;
  external_reply_id: string | null;
  reply_mode_applied: EngagementReplyMode | null;
  received_at: string | null;
  approved_at: string | null;
  published_at: string | null;
  retry_count: number;
  last_error: string | null;
}

export interface SocialEngagementSettingsResponse {
  settings: SocialEngagementSettingsRecord;
  entitlements: DailySubscriptionEntitlements;
  subscription_access: DailySubscriptionAccess;
  connected_networks: DailySubscriptionConnectedNetwork[];
  metrics: SocialEngagementMetrics;
}





