# ZYVO SOCIAL — Complete Premium UX/UI & Product Complexity Audit

**Date:** 2026-12-28  
**Scope:** Full mobile application (`apps/zyvo-social`, Expo SDK 58 / React Native 0.88 / Expo Router / TypeScript)  
**Method:** Direct inspection of all 20 screens/layouts, 7 shared UI components (12,455 LOC), navigation structure, forms, modals, states, and existing visual captures.

---

## 1. Complete Screen & Route Inventory (Phase 1)

### Navigation Shell
- **Root Stack (`app/_layout.tsx`, 107 LOC):** Wraps `QueryClientProvider`, `ErrorBoundary`, `SafeAreaProvider`, and session hydration. Routes between `/welcome`, `/login`, `/onboarding`, `/(tabs)`, and 11 modal/push screens.
- **Bottom Tab Dock (`app/(tabs)/_layout.tsx`, 108 LOC):** Floating 5-tab dock (`Home`, `Library`, `Create` center spark button, `Calendar`, `Profile`) + 1 hidden tab (`accounts` via `href: null`).

### Full Screen Inventory (18 User-Facing Screens + 2 Layouts)

| # | Route | File | LOC | Sub-tabs / Steps | Primary Purpose | Complexity Rating |
|---|---|---|---:|---:|---|---|
| 1 | `/welcome` | `app/welcome.tsx` | 217 | 1 | Entry welcome & value proposition | Low |
| 2 | `/login` | `app/login.tsx` | 169 | 1 | Fallback email/password login | Low |
| 3 | `/onboarding` | `app/onboarding.tsx` | 1,985 | 14 steps | Email → OTP → Company discovery/creation → AI welcome → Social connect → First post | High (long file, many steps) |
| 4 | `/(tabs)/index` | `app/(tabs)/index.tsx` | 456 | 1 | Daily dashboard, quick prompt, AI recommendations, presence, next scheduled | Medium |
| 5 | `/(tabs)/studio` | `app/(tabs)/studio.tsx` | 523 | 2 modes | Unified AI Content Studio + Conversational AI Assistant + Product Creative Panel | Medium-High |
| 6 | `/(tabs)/library` | `app/(tabs)/library.tsx` | 575 | 4 tabs | Smart Media Library, AI Info, Carousel Builder, Drafts/Posts | High |
| 7 | `/(tabs)/calendar` | `app/(tabs)/calendar.tsx` | 123 | 1 | Editorial timeline of scheduled/published posts | Low-Medium |
| 8 | `/(tabs)/accounts` | `app/(tabs)/accounts.tsx` | 749 | 3 tabs | Multi-account connections, FB+IG relationships, AI Connection Assistant | High |
| 9 | `/(tabs)/settings` | `app/(tabs)/settings.tsx` | 155 | 1 | Profile card, 8 flat menu links, 4-language & theme switchers, logout | Medium |
| 10 | `/editor` | `app/editor.tsx` | 961 | 4 views | Content editing, multi-destination picker, media validation, batch publish/results | High |
| 11 | `/preview` | `app/preview.tsx` | 169 | 4 platforms | Native social mockups (IG, FB, GBP, TikTok) | Low |
| 12 | `/image-studio` | `app/image-studio.tsx` | 213 | 1 | Standalone AI image generator | Low |
| 13 | `/video-studio` | `app/video-studio.tsx` | 1,013 | **14 tabs** | Global AI Video Intelligence & FFmpeg editing workflow | **Critical** |
| 14 | `/autopilot` | `app/autopilot.tsx` | 490 | 3 tabs | 3-tier AI Autopilot config, approval queue, AI run history | Medium-High |
| 15 | `/brand-settings` | `app/brand-settings.tsx` | 346 | 1 | Brand kit, AI fill buttons, 100% online & address privacy toggles | Medium |
| 16 | `/marketplace-onboarding` | `app/marketplace-onboarding.tsx` | 1,370 | 6 steps | Marketplace business profile, AI description, Google address, hours, catalog, activation | High |
| 17 | `/wallet` | `app/wallet.tsx` | 297 | 1 | Connected AI Credits balance, tokenized browser top-up, cost policy, ledger | Low |
| 18 | `/history` | `app/history.tsx` | 113 | 1 | Publication history & retry | Low |

### Shared UI Components (`src/components/`)
- `ui.tsx` (506 LOC): `Screen`, `PageHeader`, `Card`, `SectionTitle`, `Button`, `Input` (with `labelRight`), `Chip`, `StatusBadge`, `StateView`.
- `AiFillButton.tsx` (102 LOC): Compact inline AI field-fill pill (`pt/en/fr/es`).
- `ProductImageCreativePanel.tsx` (556 LOC): Product photo selector + Carousel / AI Design / Short Video with Music.
- `PlatformMockups.tsx` (410 LOC): Native platform preview cards.
- `OnboardingUI.tsx` (345 LOC): OTP input, progress bar, step header, friendly date formatter.
- `GoogleAddressAutocomplete.tsx` (329 LOC): Verified Google Places address picker.
- `ErrorBoundary.tsx` (76 LOC): Top-level crash recovery.

---

## 2. Complexity Detection & Prioritized Findings (Phase 2 & 6)

### P0 — Critical Usability Problems

| ID | Location | Issue & Friction | Frequency | Proposed Solution |
|---|---|---|---|---|
| **P0-1** | `app/video-studio.tsx:48–108` | **14 horizontal tabs** exposed simultaneously (`upload`, `analyzing`, `results`, `timeline`, `cuts`, `preferences`, `music`, `subtitles`, `rendering`, `preview`, `outputs`, `estimate`, `insufficient`, `error`) — including internal error/loading/credit states as clickable tabs! Plus hardcoded coffee demo prompt (`line 118`) and internal technical jargon (`"Scenes + Whisper + EDL Plan"`, `"Metadata + 3 frames"`). | Every video creation | Replace 14-tab strip with a **3-step guided workflow** (`1. Enviar`, `2. Preferências`, `3. Resultado`) with a collapsible **"Ajustes avançados"** drawer for music mood, audio ducking, subtitle burn-in, and analysis depth. Remove hardcoded espresso prompt and technical jargon; route loading/error/credit states inline automatically (preserving deep-link `?tab=` compatibility for existing tests/links). |
| **P0-2** | `app/editor.tsx:79, 690–725` | **Raw ISO-8601 date/time text input** for scheduling (`YYYY-MM-DD HH:MM`) forces business owners to type exact timestamps manually; 4 separate top views (`Compose`, `Destinations`, `Validation`, `Results`) require jumping back and forth to publish a post. | Every scheduled publication | Add **1-tap Smart Schedule presets** (`Hoje 18:00`, `Amanhã 09:00`, `Melhor horário IA`, `Personalizado`) inside a clean scheduling panel so scheduling takes **1 tap** instead of typing raw ISO strings, and show live selected-destination summary badge directly on the primary CTA. |
| **P0-3** | `app/(tabs)/index.tsx:96–98, 194, 230–258` | **Dashboard leaks raw `CREDITS 50.00` label**, displays **hardcoded coffee demo photos** (`espresso.jpg`/`coldbrew.jpg`) for unrelated businesses, and renders an **empty unguided box** when `accounts.length === 0`. | Every app open | Format AI credits cleanly (`50 cr` / `50 créditos`), use clean vector category visual headers instead of unrelated coffee photos when real product images are absent, and add a guided 1-tap **"Ligar primeira rede social"** CTA when no accounts are connected. |

### P1 — Major Friction & Unnecessary Complexity

| ID | Location | Issue & Friction | Frequency | Proposed Solution |
|---|---|---|---|---|
| **P1-1** | `app/(tabs)/library.tsx:54, 169–197` | **4 fragmented tabs** (`Média`, `Análise IA`, `Carrossel`, `Posts`) with hardcoded default `carouselAssetIds = [1, 2]` (which may not exist for the company!). Users have to switch tabs just to see AI tags or use a photo in a post. | Frequent | Simplify Library header to **2 primary segments** (`Ficheiros` & `Publicações`) while keeping AI analysis & Carousel builder accessible contextually in 1 tap (and clear hardcoded `[1, 2]` fake IDs!). Add 1-tap **"Criar post com esta foto"** directly on asset inspection. |
| **P1-2** | `app/(tabs)/settings.tsx:36–89` | **8 ungrouped menu items** stacked in a single flat card (`Wallet`, `Marketplace`, `Accounts`, `Brand`, `Autopilot`, `Image Studio`, `Video Studio`, `History`) mixing daily creation tools with business configuration. | Regular | Group settings cleanly into **3 clear sections** (`Conta & Negócio`, `Automação & Canais`, `Ferramentas & Histórico`) with brief 1-line helper subtitles so users instantly find what they need. |
| **P1-3** | `app/(tabs)/calendar.tsx:13–16, 81, 96` | **Hardcoded coffee demo thumbnails** on every scheduled post + raw ISO timestamp (`2026-12-28T18:00:00Z · America/New_York`) instead of friendly localized dates. Also lacks quick filter (`Agendados` / `Publicados`). | Regular | Replace coffee thumbnails with platform-colored editorial icon badges, format dates with `formatFriendlyDate()`, and add clean `Todos / Agendados / Publicados` filter chips + 1-tap `+ Nova publicação`. |
| **P1-4** | `app/autopilot.tsx:35–63, 190–216` | **Technical terminology** (`"Auditoria IA"`, `"brand-safety checks"`) and **English/Portuguese-only** copy (ignoring `fr`/`es`); advanced format/safety toggles displayed upfront alongside the simple 3-tier selector. | Weekly | Translate key labels to all 4 languages (`pt/en/fr/es`), simplify copy to plain business language (`"1. Tu aprovas tudo"`, `"2. Aprovação em 1 toque"`, `"3. 100% Automático"`), and fold secondary format/frequency options under **"Personalizar agenda & formatos"**. |
| **P1-5** | `app/(tabs)/studio.tsx:226–330` | **Duplicated / competing creation paths** inside Studio (Product picker → Product Creative Panel → Text prompt → Platform chips → Advanced tone/language) can feel tall on 390×844 screens. | Every creation | Keep the primary **"Descrever ou escolher produto → Gerar com IA"** flow crisp and above the fold; show a compact 1-line **AI-Ready summary pill** (connected channels + active language) so users don't open advanced settings unnecessarily. |

### P2 — Visual Consistency & Internationalization Refinements

| ID | Location | Issue | Solution |
|---|---|---|---|
| **P2-1** | `index.tsx`, `calendar.tsx`, `autopilot.tsx`, `library.tsx`, `editor.tsx`, `wallet.tsx` | Multiple screens use `language === 'pt' ? ... : ...` instead of 4-language helpers (`pt/en/fr/es`), causing French and Spanish users to see English fallbacks on primary headings. | Introduce a lightweight `pickLang(language, { pt, en, fr, es })` utility and apply across all refactored screens. |
| **P2-2** | `calendar.tsx`, `editor.tsx`, `index.tsx` | Raw ISO timestamps or `CREDITS 50.00` formatting reduces perceived polish. | Standardize on `formatFriendlyDate()` and `formatCredits()` helper everywhere. |
| **P2-3** | `app/(tabs)/index.tsx` | Hero card mixes 3 small studio shortcut pills inside the dark card, competing with the main prompt submit button. | Make the prompt input + primary Spark CTA the unmistakable hero action; move quick studio pills cleanly below as compact visual shortcuts. |

### P3 — Advanced Polish & Micro-Interactions
- Consistent 44px+ touch targets on all pills, chips, and icon buttons.
- Clear progressive disclosure accordions (`Mostrar opções avançadas` / `Hide advanced`) preserving 100% of power features without cluttering first-view layouts.
- Preserve every existing backend contract, route path, query parameter (`?tab=...`, `?view=...`), tenant isolation, and credit governance rule.

---

## 3. Journey Simplification Blueprint (Phases 3–5)

| Journey | Before | Target After (Progressive Disclosure) |
|---|---|---|
| **Daily Dashboard** | Raw `CREDITS`, coffee demo images, empty accounts box | Clean credit pill, clear single primary hero CTA, guided empty presence CTA, real data-driven recommendations |
| **Create & Schedule Post** | 4 views + manual ISO timestamp typing | 1-tap AI Fill on fields + 1-tap Smart Schedule presets (`Hoje 18h`, `Amanhã 09h`, `Melhor horário IA`) + clear publish CTA |
| **Video Studio** | **14 horizontal tabs** + Whisper/EDL jargon + espresso default prompt | **3 clean steps** (`Enviar` → `Estilo & IA` → `Resultado`) + collapsible Advanced Audio/Subtitles drawer |
| **Media Library** | 4 tabs + hardcoded `[1, 2]` carousel IDs | 2 primary views (`Ficheiros` & `Publicações`) + contextual AI info & 1-tap Carousel / Create Post |
| **Editorial Calendar** | Coffee demo thumbs + raw ISO dates | Platform-branded visual badges, friendly localized dates, status filter chips, 1-tap create |
| **AI Autopilot** | Technical wording + all controls open | Plain-language 3-level cards + collapsible schedule/format customization + 1-tap Pause/Resume |
| **Settings / Profile** | 8 flat ungrouped rows | 3 semantic groups (`Negócio & Marca`, `Canais & Automação`, `Estúdios & Histórico`) with clear subtitles |
