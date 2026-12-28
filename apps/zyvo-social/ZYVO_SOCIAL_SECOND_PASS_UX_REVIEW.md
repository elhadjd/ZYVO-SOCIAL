# ZYVO SOCIAL — Second-Pass Critical UX Review & Journey Simulation

**Date:** 2026-12-28  
**Baseline:** Built directly on `ZYVO_SOCIAL_COMPLETE_UX_UI_AUDIT.md`, `ZYVO_SOCIAL_SIMPLIFICATION_IMPLEMENTATION_REPORT.md`, `ZYVO_SOCIAL_UX_BEFORE_AFTER.md`, and the 9 Pass-1 390×844 captures in `screenshots/ux-simplification/`.  
**Perspective:** Non-technical business owner with limited social media marketing experience.

---

## 1. Remaining Friction Discovered in Second Pass (12-Area Review)

| Area | Pass-1 Residual Friction Found | Severity | Resolution in Pass 2 |
|---|---|---|---|
| **1. Dashboard** | Bottom "Próximo Agendamento" card was partially occluded by the floating bottom tab bar at initial scroll, and still displayed raw English status (`scheduled`) & raw ISO timestamp. | P1 | Added bottom dock clearance (`height: 84`), localized status via `formatPublicationStatus()`, and formatted date with `formatFriendlyDate()`. |
| **2. Content Studio** | Users could NOT create a post with zero typing: selecting a product left the prompt field blank, and there were no 1-tap quick idea chips in Create mode. Also showed `CREDITS 2.00`, English `"Image Studio"` / `"Video Studio"` cards, and hardcoded `"Single Origin Espresso"` prompt in Assistant. | **P0** | Added **3 instant 1-tap Zero-Typing Quick Ideas** (`✦ Oferta especial`, `Novidade`, `Dica útil`), **automatic campaign prompt pre-fill on product tap**, clean `formatCreditsCompact()` badge (`2 créditos`), localized Studio tiles, bottom dock clearance, and neutral business prompts. |
| **3. AI Auto-Fill** | Inline `AiFillButton` worked well on Brand/Editor/Studio/Marketplace, but picking a product in Studio still forced manual prompt entry before clicking Generate. | P1 | Product selection now auto-populates a ready-to-run localized campaign prompt immediately if empty (preserving user edits if already typed). |
| **4. Media Selection (Library)** | Tapping an image or video in Media Library opened the Analysis tab with **no direct 1-tap button to publish or edit**, exposed raw **`"PHP GD"`** backend jargon (`Adaptar Formato (PHP GD)`), and showed hardcoded fallback tags (`#coffee`, `#editorial`). | **P0** | Added a prominent 1-tap workflow button directly on selected media (**"Criar publicação com esta imagem"** → Studio, or **"Editar vídeo com IA"** → Video Studio), removed `"PHP GD"` jargon (`Ajustar Formato para Redes`), and removed hardcoded coffee tags. |
| **5. Multi-Platform Publishing (Editor)** | Header `"Campanha Multidestino"` truncated to `"Campanha Multi..."` beside `Preview` on 390px screens; text-only posts displayed a hardcoded coffee fallback photo (`FALLBACK_HERO`). | P1 | Shortened header to `"Editar Publicação"` / `"Edit Post"` (zero truncation) and replaced the fake coffee hero with an honest neutral card + 1-tap **"Gerar IA"** button. |
| **6. Social Accounts** | Multi-account list, FB+IG relationship view, and OAuth deep-link return (`zyvosocial://accounts`) are clear and functional. | Pass | Preserved intact; external OAuth verification noted below. |
| **7. Video Editor** | 3-step guided flow (`1. Enviar`, `2. Estilo IA`, `3. Resultado`) + collapsible advanced drawer cleanly hides the 14 internal stages and technical jargon. | Pass | Verified in 390×844 capture (`05_video_studio_3step.png`). |
| **8. Calendar** | Status badges still rendered raw English (`scheduled`, `published`) inside PT/FR/ES UI. | P1 | Localized all publication statuses via `formatPublicationStatus()` (`Agendado`, `Publicado`, `Na fila`, `Falhou`, `Cancelado`). |
| **9. Media Library** | Asset reuse dead-end & PHP GD jargon (see Area 4). | P0 | Fixed in Pass 2. |
| **10. AI Autopilot** | 3 plain-language tiers (`1. Tu aprovas tudo`, `2. Aprovação em 1 toque`, `3. 100% Automático`) and immediate top-bar Pause/Resume are clear before activation. | Pass | Verified in 390×844 capture (`06_autopilot.png`). |
| **11. Settings & Brand** | Settings grouped cleanly into 3 sections; Brand Settings still showed English `ToneOfVoice` chips (`professional`, `friendly`, `luxury`) and Wallet showed English `ACTIVE`. | P2 | Localized all 6 tone chips via `formatToneLabel()` and wallet status via `formatWalletStatus()`. |
| **12. Typography & Visual Hierarchy** | Consistent Inter/semantic tokens across all 9 captured screens; bottom dock clearance standardized across Dashboard, Studio, Calendar, Library, and Settings. | Pass | Verified across updated captures. |

---

## 2. Real-World Task Simulation (Journeys A–G)

| Journey | Screens Visited | Taps (Pass 2) | Manual Typing Required | Unnecessary Decisions Eliminated |
|---|---:|---:|---|---|
| **A. New user opens app** | 4–6 (`Welcome → Email → OTP → Auto-Discovery → Dashboard`) | 4–6 taps | Email + 6-digit OTP only | Auto-discovers existing Comercial company; zero password/company form for existing users |
| **B. Select business image & publish** | 3 (`Library → Studio → Editor`) | **5 taps** (Pick image → `Criar publicação com esta imagem` → `Gerar` → `Destinos` → `Publicar`) | **0 characters** (AI auto-fills caption, title, hashtags, CTA) | Eliminated manual tab-switching & `"PHP GD"` confusion |
| **C. Promote Comercial catalog product** | 2 (`Studio → Editor`) | **4 taps** (Pick product → `Gerar para N redes` → `Destinos` → `Publicar agora`) | **0 characters** (picking product auto-fills campaign prompt + loads real product photos) | No manual prompt writing, no manual price/description entry |
| **D. Publish to IG + FB + Google** | 1 (`Editor`) | **3 taps** (`Destinos` → `Todos elegíveis` → `Validar e publicar agora`) | **0 characters** | AI auto-adapts copy per network by default; remembers last destination selection |
| **E. Upload video & auto-edit** | 1 (`Video Studio` — 3 steps) | **4 taps** (`Selecionar Vídeo` → `2. Estilo IA` → `Edição Inteligente IA` → `3. Resultado`) | **0 characters** | 14 tabs collapsed to 3 steps; Whisper/FFmpeg/EDL jargon hidden |
| **F. Schedule several publications** | 2 (`Editor → Calendar`) | **3 taps per post** (`Destinos` → 1-tap preset e.g. `✦ Melhor horário IA` → `Validar e agendar`) | **0 characters** | Replaced 16-char manual ISO date typing with 1-tap smart presets |
| **G. Activate AI Autopilot** | 1 (`Autopilot`) | **2 taps** (Pick `2. Aprovação em 1 toque` → `Guardar`) | **0 characters** | Plain business language explains exact behavior before activation + 1-tap Pause |
