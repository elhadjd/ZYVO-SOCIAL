# ZYVO SOCIAL + ZYVO COMERCIAL — AI BUSINESS ONBOARDING & AUTOMATIC MARKETPLACE PROFILE SETUP REPORT

**Date:** 2026-12-27  
**Workspace:**
- Backend (Laravel 12 modular monolith): `/home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT`
- Mobile Monorepo (Expo SDK 58 / React Native / Expo Router / TypeScript): `/home/antigravity/elhadjd/ZYVO-SOCIAL`

---

## 1. Existing ZYVO Comercial Marketplace Architecture Reused (Single Source of Truth)

**Zero duplicate Marketplace tables or parallel listing systems were created.** All Marketplace onboarding and profile operations strictly reuse the existing ZYVO Comercial database schema, models, and services:

| Reused Structure | Location | Role |
| :--- | :--- | :--- |
| `marketplace_profiles` | `app/Models/MarketplaceProfile.php` | Single company-unique (`company_id` unique) Marketplace listing (`public_name`, `slug`, `short_description`, `description`, `business_type`, `primary_category_id`, contacts, social URLs, address, `opening_hours`, `visibility`, `settings`, `is_enabled`, `is_published`, `published_at`, SEO fields) |
| `marketplace_categories` & `marketplace_category_profile` | `app/Models/MarketplaceCategory.php` | Primary and secondary Marketplace categories |
| `marketplace_gallery_items` | `app/Models/MarketplaceGalleryItem.php` | Public Marketplace gallery synced exclusively from public-approved media |
| `MarketplaceProfileService` | `app/Services/Marketplace/MarketplaceProfileService.php` | Idempotent `findOrCreateForCompany()`, `updateProfile()`, `uniqueSlug()`, `defaultVisibility()`, `defaultOpeningHours()`, country/timezone sync |
| `produtos` | `app/Models/produtos.php` | Read-only synchronization of active products & services (respects `marketplace_enabled` and `visibility.show_prices`; never mutates ERP inventory, prices, or tax) |
| `armagens` | `app/Models/armagen.php` | Multi-location selection per company (`selected_location_ids` filtered strictly by `company_id`) |
| `social_content_assets` | `app/Models/Social/SocialContentAsset.php` | Smart Media Library — ONLY `autopilot_policy = 'approved_auto'` and `is_archived = false` assets are eligible for public Marketplace presentation |
| `social_accounts` | `app/Models/Social/SocialAccount.php` | Connected Facebook, Instagram, and TikTok handles auto-linked to Marketplace profile URLs |
| `DeepSeekService` / OpenAI + `SocialAIUsage` | `app/Services/AI/DeepSeekService.php`, `app/Models/Social/SocialAIUsage.php` | Existing AI text provider infrastructure and usage audit trail |

---

## 2. New Functionality Implemented

### Backend (`SISGESC-COMERCIAL-NEW_LAYOUT`)
- **`app/Services/Social/SocialMarketplaceOnboardingService.php`**
  - `prepareForCompany()`: Idempotently prepares a **draft** (`is_enabled = false`, `is_published = false`) `MarketplaceProfile` on new company registration or existing company discovery.
  - `generateBusinessDescription()`: Industry-tailored AI copywriter (`pt`, `en`, `fr`, `es`) generating `short_description`, `full_description`, `marketplace_intro`, `specialties`, `unique_selling_points`, `keywords`, `seo_title`, and `seo_description` strictly from verified Comercial facts (explicitly forbidding invented certifications, awards, years of experience, guarantees, or services). Honest `503` (`SocialAiUnavailableException`) when credentials are missing or upstream provider fails.
  - `parseAddress()`: Natural-language address parser & validator supporting `physical_storefront`, `office`, `home_based`, `mobile_service`, `online_only`, and `multi_location`. Never invents geographic coordinates (`latitude: null, longitude: null` without a verified geocoder).
  - `parseOpeningHours()`: Conversational schedule parser (PT/EN/FR/ES, closed-day overrides, appointment-only detection) producing the exact `MarketplaceProfile::opening_hours` schema (`monday..sunday`).
  - `evaluateCompleteness()`: Weighted completeness score (`0–100`), `ready_to_publish`, `completed_fields`, `missing_essential_fields`, `optional_improvements`, and `inconsistencies`.
  - `syncCatalogFromCommercial()`: Read-only active product & service sync respecting `visibility.show_prices` and identifying missing product images.
  - `selectPublicMediaFromLibrary()`: Strictly filters `SocialContentAsset` to `autopilot_policy = 'approved_auto'` and `is_archived = false`.
  - `detectCommercialChanges()` & `applyCommercialChanges()`: Detects Comercial company updates, protects `owner_edited_fields` from silent overwrites, supports pausing/resuming auto-sync, and appends entries to `settings.ai_audit_history`.
  - `activateProfile()`: Enforces explicit owner consent (`confirm_public_publication: true`) + essential field completeness before setting `is_enabled = true` and `is_published = true`.
- **`app/Http/Controllers/Api/V1/Social/MarketplaceOnboardingController.php`** & **`routes/social-api.php`**
  - `GET /api/v1/social/marketplace/categories`
  - `GET /api/v1/social/marketplace/profile`
  - `PUT /api/v1/social/marketplace/profile`
  - `POST /api/v1/social/marketplace/generate-description`
  - `POST /api/v1/social/marketplace/parse-address`
  - `POST /api/v1/social/marketplace/parse-hours`
  - `POST /api/v1/social/marketplace/sync-catalog`
  - `POST /api/v1/social/marketplace/sync-changes`
  - `POST /api/v1/social/marketplace/sync-pause`
  - `POST /api/v1/social/marketplace/activate`
- **`app/Services/Social/SocialOnboardingService.php`** & **`app/Http/Controllers/Api/V1/Social/OnboardingController.php`**
  - Automatically prepares the draft `MarketplaceProfile` inside `completeBusinessRegistration()` and returns `marketplace_profile` in the registration payload.
  - Expanded supported onboarding languages to `pt`, `en`, `fr`, `es`.

### Mobile App (`ZYVO-SOCIAL`)
- **`packages/social-contracts/src/index.ts`**: Typed contracts (`MarketplaceProfilePayload`, `MarketplaceCompleteness`, `MarketplaceAddressParseResponse`, `MarketplaceHoursParseResponse`, `MarketplaceCategoryItem`, `MarketplaceCatalogItem`).
- **`apps/zyvo-social/src/api/client.ts`**: Typed API methods for all 10 Marketplace onboarding endpoints.
- **`apps/zyvo-social/app/marketplace-onboarding.tsx`** & **`apps/zyvo-social/app/_layout.tsx`**: Progressive, minimum-step Marketplace AI Setup screen covering New Business AI Identification, AI Description (`PT/EN/FR/ES`), Natural-Language Address & Multi-Location Selector, Conversational Opening Hours, Category Selection, Synced Catalog & Public Media, Customer-Facing Marketplace Preview, Completeness & Commercial Sync Maintenance, Explicit Owner Activation, and Existing Company Completion Flow.
- **`apps/zyvo-social/app/onboarding.tsx`**: Direct entry buttons from `discovered` (existing company) and `ai_welcome` (new company) into `/marketplace-onboarding`.

---

## 3. Automated Tests Executed & Results

| Suite | Command | Result | Status |
| :--- | :--- | :--- | :--- |
| **Laravel PHPUnit (7 Social & Marketplace suites)** | `./vendor/bin/phpunit tests/Feature/Social/ZyvoSocialMarketplaceOnboardingTest.php tests/Feature/Social/ZyvoSocialSmartMediaAndAutopilotTest.php tests/Feature/Social/ZyvoSocialMultiAccountPublishingTest.php tests/Feature/Social/ZyvoSocialOnboardingAndOtpTest.php tests/Feature/Social/ZyvoSocialApiFeatureTest.php tests/Feature/Social/ZyvoSocialWalletAndAiFirstTest.php tests/Unit/Social/SocialAdaptersUnitTest.php` | `OK (28 tests, 364 assertions)` | **PASS** |
| **Mobile TypeScript Typecheck** | `pnpm -r typecheck` | `0 errors` (`@zyvo/social-contracts` + `@zyvo/social`) | **PASS** |
| **Mobile Unit & Contract Tests** | `pnpm -r test` | `10/10 passed` | **PASS** |
| **Expo Web Preview Build** | `EXPO_PUBLIC_API_BASE_URL=http://localhost:8081 pnpm --filter @zyvo/social exec expo export --platform web` | `23 web bundles compiled` | **PASS** |
| **Real Mobile Screenshots (`390 × 844 px`)** | Browser capture via local preview server | `11/11 verified PNGs` + `gallery.html` | **PASS** |

---

## 4. Capability & Verification Matrix (`PASS` / `PARTIAL` / `BLOCKED` / `FAIL`)

| Area | Status | Notes |
| :--- | :--- | :--- |
| New company onboarding & automatic draft Marketplace profile | **PASS** | Verified end-to-end with idempotency replay & resume after interruption |
| Existing company completion flow (zero duplicate company/listing) | **PASS** | Reuses `MarketplaceProfileService::findOrCreateForCompany()` |
| AI business description (`short`, `full`, industry-tailored, `pt/en/fr/es`) | **PASS** (mocked provider) / **BLOCKED** (live API) | Mocked OpenAI HTTP 200 & 500 + missing-credentials `503` verified; live generation requires production DeepSeek/OpenAI keys |
| Draft listing & explicit owner publication consent | **PASS** | Draft by default; `confirm_public_publication: false` and missing essential fields rejected with `422` |
| Natural-language address parsing & validation | **PASS** | Parses country/state/city/municipality/street/service model; never invents GPS coordinates |
| Live geocoding for GPS coordinates | **BLOCKED** | Requires an external geocoding provider API key (returns `geocoding_status: 'unverified_no_provider'` honestly) |
| Conversational opening-hours parsing (`monday..sunday` + appointment-only) | **PASS** | Verified PT/EN day ranges, closed-day overrides, and appointment-only flag |
| Profile completeness indicator & essential field checks | **PASS** | Weighted 0–100 score + missing essential vs optional improvements |
| Product & service sync from Comercial (read-only on ERP) | **PASS** | Verified products & services separated, `show_prices` respected, zero ERP mutations |
| Public media selection from Media Library | **PASS** | Strictly selects `approved_auto` non-archived assets; excludes `manual_approval`, `do_not_use`, `archived` |
| Multi-location (`armagens`) & multi-company tenant isolation | **PASS** | Foreign `company_id` locations/products/media/profiles strictly blocked and filtered |
| Commercial change sync, owner-edited field protection & pause/resume | **PASS** | Protected `short_description` preserved while updated `phone` synced cleanly |
| Native iOS / Android device binary execution | **PARTIAL** | TypeScript, unit tests, Expo config, and Web/Metro bundle verified; on-device iOS/Android binary testing requires EAS/Xcode/Android emulator |

---

## 5. Visual Evidence (`390 × 844 px`)

All 11 real mobile screenshots are saved in `apps/zyvo-social/screenshots/ai-business-marketplace-onboarding/` with an interactive gallery at `apps/zyvo-social/screenshots/ai-business-marketplace-onboarding/gallery.html`:

1. `01_new_business_onboarding.png`
2. `02_ai_business_identification.png`
3. `03_generated_business_description.png`
4. `04_address_configuration.png`
5. `05_opening_hours.png`
6. `06_category_selection.png`
7. `07_products_and_services.png`
8. `08_marketplace_profile_preview.png`
9. `09_profile_completeness.png`
10. `10_final_activation_confirmation.png`
11. `11_existing_company_completion.png`

---

## 6. Security & Execution Compliance

- Tenant isolation enforced server-side (`company_id` always derived from authenticated Sanctum user; never trusted from mobile payload).
- Explicit owner consent mandatory before any Marketplace profile becomes publicly visible (`is_enabled` + `is_published`).
- ZYVO Comercial Wallet remains the sole financial authority (no duplicate wallets, no license/subscription checks in ZYVO Social).
- No commits pushed, no deployments executed, no production data or external credentials modified.
