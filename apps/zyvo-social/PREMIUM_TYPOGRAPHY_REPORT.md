# ZYVO Social — Premium Typography System & Visual Hierarchy Report

**Date:** 2026-12-27  
**Workspace:** `apps/zyvo-social` (Expo SDK 58 · React Native · Expo Router · TypeScript)  
**Screenshots:** [`apps/zyvo-social/screenshots/premium-typography/`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/screenshots/premium-typography/)  
**HTML Gallery:** [`gallery.html`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/screenshots/premium-typography/gallery.html)

---

## 1. Selected Font Family & Rationale

| Platform | Font Stack | Weights Loaded | Rationale |
|---|---|---|---|
| **Web / Preview** | `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` | `400`, `500`, `600`, `700` (Google Fonts in `app/_layout.tsx`) | Purpose-built for digital UI legibility, tall x-height, crisp tabular numerals, full Latin-Extended diacritic coverage for **Portuguese, English, French, and Spanish** (`ç, ã, õ, é, ê, à, ü, ñ`). |
| **iOS (Native)** | System (`SF Pro Text` / `SF Pro Display`) | Native system weights `400–700` | Zero-latency startup, native Dynamic Type integration, crisp optical sizing without bundling heavy font binaries. |
| **Android (Native)** | System (`Roboto`) | Native system weights `400–700` | Zero-latency startup, full multilingual glyph support, consistent system rendering. |
| **Monospace** | `ui-monospace, SFMono-Regular, Menlo, monospace` | `400`, `500` | Used for timestamps, OTP digits, and technical identifiers. |

Web font smoothing (`-webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; text-rendering: optimizeLegibility`) is injected once at root mount in [`app/_layout.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app/_layout.tsx).

---

## 2. Centralized Typography Design Tokens & Scale

All typography tokens live in [`src/theme/typography.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/theme/typography.ts) and are re-exported from [`src/theme/tokens.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/theme/tokens.ts) for seamless reuse across ZYVO applications.

| Semantic Token | Size (px) | Line Height (px / ratio) | Weight | Letter Spacing | Usage |
|---|---:|---:|---:|---:|---|
| `display` (`hero`) | 32 | 38 (1.19) | 700 | -0.75 | Welcome hero headlines, primary spotlight titles |
| `pageTitle` (`h1`) | 26 | 32 (1.23) | 700 | -0.55 | Top-level page headers |
| `sectionTitle` (`h2`) | 20 | 26 (1.30) | 600 | -0.35 | Major content section headers |
| `cardTitle` (`h3`) | 16.5 | 22 (1.33) | 600 | -0.20 | Card headers, modal titles, item headings |
| `subheading` | 15 | 20 (1.33) | 600 | -0.10 | Card subheadings, grouped lists |
| `bodyLarge` | 15.5 | 23 (1.48) | 400 | 0 | Intro paragraphs, editorial copy |
| `body` | 14.5 | 21.5 (1.48) | 400 | 0 | Default reading copy, descriptions, captions |
| `secondary` | 13 | 18.5 (1.42) | 400 | 0 | Supporting descriptions, subtitles, helper text |
| `label` | 12.5 | 17 (1.36) | 500 | +0.05 | Form field labels, filter headings |
| `input` | 15 | 21 (1.40) | 400 | 0 | Text inputs and multiline prompts |
| `button` | 14.5 | 20 (1.38) | 600 | -0.10 | Primary & secondary button labels |
| `buttonSm` | 13 | 18 (1.38) | 600 | -0.05 | Compact action pills and inline buttons |
| `caption` | 12 | 16.5 (1.37) | 400 | +0.05 | Footnotes, timestamps, empty-state captions |
| `metadata` | 11.5 | 15.5 (1.35) | 500 | +0.10 | Asset metadata, uppercase micro-labels |
| `badge` | 11 | 14 (1.27) | 600 | +0.25 | Status pills, platform badges |
| `nav` | 10.5 | 13.5 (1.29) | 600 | +0.15 | Bottom tab bar navigation labels |
| `metricLg` | 28 | 33 (1.18) | 700 | -0.50 | Primary KPI numbers (`tabular-nums`) |
| `metricMd` | 22 | 27 (1.23) | 700 | -0.40 | Secondary KPI / wallet amounts (`tabular-nums`) |
| `metricSm` | 16 | 20 (1.25) | 600 | -0.20 | Compact stat chips (`tabular-nums`) |

Backward-compatible aliases (`hero`, `h1`, `h2`, `h3`, `micro`) are preserved so no existing screens break during progressive migration.

---

## 3. Reusable Components & Refined Screens

- **New `AppText` Primitive** ([`src/components/ui.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/components/ui.tsx)): Typed `variant` (`TypographyVariant`), `tone` (`primary | secondary | muted | inverse | accent | danger | success`), `align`, and `maxFontSizeMultiplier` support.
- **Refined Shared UI Primitives** ([`src/components/ui.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/components/ui.tsx)):
  - `PageHeader`: consumes `typography.pageTitle` + `typography.secondary` with safe wrapping and `maxFontSizeMultiplier`.
  - `SectionTitle`: consumes `typography.sectionTitle` + `typography.secondary` + `typography.buttonSm` action links.
  - `Button`: consumes `typography.button` / `typography.buttonSm`, consistent `600` weight, `numberOfLines={1}`, comfortable touch targets (`minHeight: 50` / `40`).
  - `Input`: consumes `typography.label`, `typography.input`, `typography.caption` (helper/error).
  - `Chip` & `StatusBadge`: consume `typography.label` / `typography.badge` with `maxFontSizeMultiplier={1.25}` to prevent pill overflow.
  - `StateView`: consumes `typography.cardTitle` + `typography.secondary` for calm, readable loading/empty/error states.
- **Navigation Tab Bar** ([`app/(tabs)/_layout.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app/(tabs)/_layout.tsx)): Uses `typography.nav` (`10.5px`) and 4-language `t.tabs.*` labels so Portuguese/French/Spanish tab labels fit cleanly on `390px` screens without clipping.
- **Welcome Screen** ([`app/welcome.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app/welcome.tsx)): Removed inline `fontSize` overrides; uses `typography.display`, `typography.bodyLarge`, `typography.button`, and `typography.secondary`.
- **Video Studio Header** ([`app/video-studio.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app/video-studio.tsx)): Fixed card header badge wrapping (`flexWrap: 'wrap'`, compact `OpenAI AI` badge, `typography.cardTitle`) verified in `08_video_editor.png`.

---

## 4. Responsive & Accessibility Validation

- **Responsive Helper (`responsiveFontSize`)**: Implemented in [`src/theme/typography.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/theme/typography.ts) — scales gracefully for narrow devices (`< 360px` -> `0.94×`), standard mobile (`360–767px` -> `1.00×`), and tablets (`>= 768px` -> `1.08×`).
- **Dynamic Font Scaling**: Interactive controls (`Button`, `Chip`, `StatusBadge`, `TabBar`) apply bounded `maxFontSizeMultiplier` (`1.2–1.35`) so accessibility text enlargement never clips touch targets, while reading text (`body`, `secondary`) scales naturally without fixed container heights.
- **Multilingual Expansion (`PT / EN / FR / ES`)**: Verified with Portuguese (typically 15–25% longer than English) at `390 × 844 px` across all 12 screens with zero horizontal overflow.

---

## 5. Tests Executed

| Suite | Command | Result |
|---|---|---|
| TypeScript (`@zyvo/social-contracts` + `@zyvo/social`) | `pnpm -r typecheck` | **PASS** (0 errors) |
| Contracts Unit Tests | `pnpm --filter @zyvo/social-contracts test` | **PASS** (3/3 passed) |
| Mobile Unit & Typography System Tests | `pnpm --filter @zyvo/social test` | **PASS** (8/8 passed — includes `Centralized typography system defines all semantic tokens with balanced mobile line heights`) |
| Expo Web Production Export | `expo export --platform web --output-dir dist-web` | **PASS** (23 web bundles, 0 errors) |
| Visual Capture (12 Mobile Screens @ `390×844`) | Browser subagent on `http://localhost:8081` | **PASS** (12/12 PNGs verified) |

---

## 6. Minor Remaining Polish Opportunities (Non-Blocking)

Observed during the `390 × 844 px` visual capture pass (low-severity polish items for a follow-up sprint):
1. `07_multi_destination_composer.png`: Long Portuguese header `"Campanha Multidestino"` slightly ellipsizes next to the right-side `"Preview"` pill at `390px` — shortening to `"Multidestino"` or moving Preview into a compact icon button eliminates truncation.
2. `08_video_editor.png`: Header subtitle `"Motor Global ZYVO · OpenAI + FFmpeg"` slightly ellipsizes next to `"FFmpeg Ativo"` — allowing `numberOfLines={2}` on header subtitles prevents truncation.
3. `09_calendar.png`: Calendar cards currently show raw ISO timestamps and untranslated status strings (`published`, `failed`, `scheduled`) from mock API data; formatting dates via `Intl.DateTimeFormat` and mapping status badges to `t.status.*` + distinct danger tone for `failed` will polish that screen further.
4. `11_marketplace_business_profile.png`: Auto-scrolling the horizontal tab strip to keep the active tab (`Preview`) visible when deep-linked.

---

## 7. Files Changed

- **Added:** [`apps/zyvo-social/src/theme/typography.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/theme/typography.ts)
- **Updated:** [`apps/zyvo-social/src/theme/tokens.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/theme/tokens.ts)
- **Updated:** [`apps/zyvo-social/app/_layout.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app/_layout.tsx)
- **Updated:** [`apps/zyvo-social/src/components/ui.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/components/ui.tsx)
- **Updated:** [`apps/zyvo-social/app/(tabs)/_layout.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app/(tabs)/_layout.tsx)
- **Updated:** [`apps/zyvo-social/app/welcome.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app/welcome.tsx)
- **Updated:** [`apps/zyvo-social/app/video-studio.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app/video-studio.tsx)
- **Updated:** [`apps/zyvo-social/src/__tests__/navigationAndI18n.test.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/__tests__/navigationAndI18n.test.ts)
- **Added:** 12 screenshots + [`gallery.html`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/screenshots/premium-typography/gallery.html) in `apps/zyvo-social/screenshots/premium-typography/`
- **Added:** [`apps/zyvo-social/PREMIUM_TYPOGRAPHY_REPORT.md`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/PREMIUM_TYPOGRAPHY_REPORT.md)
