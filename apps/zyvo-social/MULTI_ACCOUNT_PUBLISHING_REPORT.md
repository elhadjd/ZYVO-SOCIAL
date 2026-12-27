# ZYVO Social — Multi-Account Management & Smart Multi-Destination Publishing Report

**Date:** 2026-12-27  
**Repositories:**
- `SISGESC-COMERCIAL-NEW_LAYOUT` (Laravel 12 backend)
- `ZYVO-SOCIAL` (`apps/zyvo-social` + `packages/social-contracts`)

---

## 1. Implemented Functionality

### A. Multi-Account Architecture (Zero Schema Breakage)
- Verified `social_accounts` enforces `unique(['company_id', 'platform', 'external_account_id'])`, natively supporting unlimited connected destinations per company and platform:
  - Multiple **Facebook Pages**
  - Multiple **Instagram Professional** accounts
  - Multiple **Google Business Profile** locations
  - Multiple **TikTok** accounts (subject to API authorization)
- Added independent per-account health refresh (`POST /api/v1/social/accounts/{account}/refresh`) detecting expired tokens and missing scopes without ever exposing raw tokens to mobile.

### B. Facebook Page ↔ Instagram Professional Linking & Relationship Map
- Implemented `App\Services\Social\SocialConnectionAssistantService::getRelationships()` and `GET /api/v1/social/accounts/relationships`:
  - Matches Facebook Pages with linked Instagram Professional accounts via `external_page_id` / `metadata.linked_facebook_page_id`.
  - Validates publishing permissions independently for Facebook and Instagram.
  - Detects unlinked Facebook Pages and unmatched/orphan Instagram accounts linked to unauthorized Pages.
  - Provides honest step-by-step official Meta Business Settings linking guidance + direct official destination (`https://business.facebook.com/settings/instagram-account`) + 1-tap refresh discovery (never pretending to link accounts automatically when Meta requires manual administrator confirmation).

### C. Natural-Language AI Connection Assistant
- Implemented `POST /api/v1/social/accounts/assistant`:
  - Grounded 100% in the authenticated company's real `SocialAccount` rows, scopes, relationships, and token health.
  - Handles FB+IG linking queries, multiple Google Business locations, publishing failure diagnostics (`"Porque não consigo publicar nesta conta?"`), and multi-destination guidance.

### D. Smart Multi-Destination Selector, Adaptation Modes & Intelligent Media Validation
- Implemented `POST /api/v1/social/publications/validate-destinations` and upgraded `POST /api/v1/social/publications/batch`:
  - Up to 50 destinations per batch request with per-destination idempotency (`{$baseKey}:acct:{$account->id}`).
  - Supports two modes: **`auto`** (AI platform-specific adaptations) and **`same_content`** (master copy everywhere supported).
  - Per-destination media validation checks: file size limits (Instagram ≤ 8 MB, Google Business ≤ 5 MB), video support (Google Business rejects video via this API), TikTok duration (≤ 600s), aspect ratios (Instagram 4:5–1.91:1; TikTok 9:16 advisory warning), MIME formats, and token expiration/publishing eligibility.
  - Independent publication jobs (`PublishSocialPostJob` on `default` queue), independent logs, `partial_success` overall status reporting, and selective single-destination retry (`POST /publications/{id}/retry`) that refuses (`422`) to duplicate already-published destinations.
- Upgraded mobile screens:
  - `app/(tabs)/accounts.tsx`: 3-tab hub (**Contas** with platform filter pills | **FB + IG** relationship map | **Assistente IA**).
  - `app/editor.tsx`: 4-step progressive workflow (**Conteúdo** with Auto-Adapt vs Same Content | **Destinos** with `"Todos elegíveis"`, per-platform toggles, last-selection persistence, and unavailable reasons | **Validar** per-destination media check | **Resultados** with partial-success status and single-destination retry).

---

## 2. Actual Automated Tests & Results

1. **Laravel PHPUnit (5 suites, mocked external providers):**
   - Command: `./vendor/bin/phpunit tests/Feature/Social/ZyvoSocialMultiAccountPublishingTest.php tests/Feature/Social/ZyvoSocialOnboardingAndOtpTest.php tests/Feature/Social/ZyvoSocialApiFeatureTest.php tests/Feature/Social/ZyvoSocialWalletAndAiFirstTest.php tests/Unit/Social/SocialAdaptersUnitTest.php`
   - Result: **`OK (22 tests, 240 assertions)`** — **PASS**
   - Covered: 2 FB Pages, 2 IG accounts (1 linked, 1 linked to other Page with missing scope), 2 Google locations, 2 TikTok accounts (1 expired), account health refresh, AI connection assistant (3 intents), per-destination media validation (video rejected on Google, expired account rejected), `partial_success` batch publishing, `auto` vs `same_content` adaptation modes, per-destination idempotency duplicate prevention, selective retry of failed destination only, rejection of retrying published posts, and cross-company tenant isolation (`404`).
2. **TypeScript Typecheck (`pnpm -r typecheck`):** **`0 errors`** — **PASS**
3. **Mobile & Contract Tests (`pnpm -r test`):** **`10/10 PASS`** — **PASS**
4. **Expo Web Export & Real Visual Evidence (`390×844`):**
   - **22 web bundles** compiled cleanly.
   - **12/12 real screenshots** verified (`390 × 844 px`) in `apps/zyvo-social/screenshots/multi-account-publishing/` + interactive `gallery.html`.

---

## 3. External API Limitations, Missing Permissions & Blockers

- **Live External Publishing & OAuth (`BLOCKED`):** All tests ran against mocked provider responses. Real OAuth authorization, real multi-page discovery, and live publishing have **not** been executed against production Meta, Google Business Profile, or TikTok APIs because live credentials and platform app review approvals are not present in this sandbox VM.
- **Meta Manual Linking Limitation:** Meta Graph API does not permit third-party apps to programmatically link an Instagram Professional account to a Facebook Page without administrator confirmation inside Meta Business Settings / Instagram App. ZYVO Social detects and guides this honestly.
- **Google Business Profile Media:** Video publishing is rejected by our validator where unsupported by the Google Business Profile Local Posts API.
- **Automatic Video/Image Transcoding:** Automated server-side aspect-ratio re-encoding (e.g., 16:9 → 9:16 for TikTok) requires an external FFmpeg worker; currently ZYVO Social validates and warns honestly without silently discarding or cropping media.

---

## 4. Compatibility with Existing Users

- **100% Backward Compatible:** Existing single-account companies and historical `social_publications` continue working with zero required data migration. Single-destination `POST /publications` remains intact alongside `POST /publications/batch`.

---

## 5. Files Changed

### Backend (`SISGESC-COMERCIAL-NEW_LAYOUT`)
- `app/Services/Social/SocialConnectionAssistantService.php` (new)
- `app/Http/Controllers/Api/V1/Social/SocialAccountController.php` (added `relationships`, `refreshAccount`, `assistant`)
- `app/Services/Social/SocialPublishingService.php` (added `adaptation_mode`, `validateDestinations`, `validateMediaForPlatform`, asset dimensions/size/duration descriptors)
- `app/Http/Controllers/Api/V1/Social/PublicationController.php` (added `validateDestinations`, upgraded `batch` to 50 destinations + `adaptation_mode` + `overall_status` + `summary`)
- `routes/social-api.php` (registered 4 new endpoints)
- `tests/Feature/Social/ZyvoSocialMultiAccountPublishingTest.php` (new 20-scenario test suite)

### Mobile (`ZYVO-SOCIAL`)
- `packages/social-contracts/src/index.ts` (added multi-account, relationship, assistant, adaptation mode & destination validation types)
- `apps/zyvo-social/src/api/client.ts` (added `getAccountRelationships`, `refreshAccount`, `askConnectionAssistant`, `validateDestinations`, `adaptation_mode`)
- `apps/zyvo-social/app/(tabs)/accounts.tsx` (unified 3-tab multi-account hub + FB↔IG map + AI Connection Assistant)
- `apps/zyvo-social/app/editor.tsx` (4-step multi-destination composer, destination selector with persisted selection, media validation, partial-failure results & selective retry)
- `apps/zyvo-social/screenshots/multi-account-publishing/*` & `gallery.html` (12 verified `390×844` screenshots + HTML gallery)
