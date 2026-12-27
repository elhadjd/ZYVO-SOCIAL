import type { TextStyle } from 'react-native';

/**
 * ZYVO Social — Centralized Premium Typography System
 *
 * Primary Typeface: Inter (loaded via Google Fonts on Web; SF Pro / Roboto system fallback on iOS/Android
 * for zero-latency native rendering and complete Latin-Extended coverage for PT, EN, FR, ES).
 *
 * Designed for reuse across the entire ZYVO mobile & web ecosystem.
 */

const isWeb = typeof document !== 'undefined';
const WEB_SANS = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const fontFamilies = {
  sans: isWeb ? WEB_SANS : undefined,
  display: isWeb ? WEB_SANS : undefined,
  mono: isWeb ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'monospace',
} as const;

export const fontWeights = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const fontSizes = {
  display: 32,
  pageTitle: 26,
  sectionTitle: 20,
  cardTitle: 16.5,
  subheading: 15,
  bodyLarge: 15.5,
  body: 14.5,
  secondary: 13,
  label: 12.5,
  input: 15,
  button: 14.5,
  buttonSm: 13,
  caption: 12,
  metadata: 11.5,
  badge: 11,
  nav: 10.5,
  metricLg: 28,
  metricMd: 22,
  metricSm: 16,
} as const;

export const lineHeights = {
  display: 38,       // 1.19
  pageTitle: 32,     // 1.23
  sectionTitle: 26,  // 1.30
  cardTitle: 22,     // 1.33
  subheading: 20,    // 1.33
  bodyLarge: 23,     // 1.48
  body: 21.5,        // 1.48
  secondary: 18.5,   // 1.42
  label: 17,         // 1.36
  input: 21,         // 1.40
  button: 20,        // 1.38
  buttonSm: 18,      // 1.38
  caption: 16.5,     // 1.37
  metadata: 15.5,    // 1.35
  badge: 14,         // 1.27
  nav: 13.5,         // 1.29
  metricLg: 33,      // 1.18
  metricMd: 27,      // 1.23
  metricSm: 20,      // 1.25
} as const;

export const letterSpacings = {
  display: -0.75,
  pageTitle: -0.55,
  sectionTitle: -0.35,
  cardTitle: -0.2,
  subheading: -0.1,
  body: 0,
  secondary: 0,
  label: 0.05,
  button: -0.1,
  caption: 0.05,
  metadata: 0.1,
  badge: 0.25,
  nav: 0.15,
  metric: -0.5,
} as const;

const baseText: TextStyle = {
  fontFamily: fontFamilies.sans,
};

export const typography = {
  // Semantic hierarchy tokens
  display: {
    ...baseText,
    fontSize: fontSizes.display,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.display,
    letterSpacing: letterSpacings.display,
  },
  pageTitle: {
    ...baseText,
    fontSize: fontSizes.pageTitle,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.pageTitle,
    letterSpacing: letterSpacings.pageTitle,
  },
  sectionTitle: {
    ...baseText,
    fontSize: fontSizes.sectionTitle,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.sectionTitle,
    letterSpacing: letterSpacings.sectionTitle,
  },
  cardTitle: {
    ...baseText,
    fontSize: fontSizes.cardTitle,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.cardTitle,
    letterSpacing: letterSpacings.cardTitle,
  },
  subheading: {
    ...baseText,
    fontSize: fontSizes.subheading,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.subheading,
    letterSpacing: letterSpacings.subheading,
  },
  bodyLarge: {
    ...baseText,
    fontSize: fontSizes.bodyLarge,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.bodyLarge,
    letterSpacing: letterSpacings.body,
  },
  body: {
    ...baseText,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.body,
    letterSpacing: letterSpacings.body,
  },
  secondary: {
    ...baseText,
    fontSize: fontSizes.secondary,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.secondary,
    letterSpacing: letterSpacings.secondary,
  },
  label: {
    ...baseText,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.label,
    letterSpacing: letterSpacings.label,
  },
  input: {
    ...baseText,
    fontSize: fontSizes.input,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.input,
    letterSpacing: letterSpacings.body,
  },
  button: {
    ...baseText,
    fontSize: fontSizes.button,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.button,
    letterSpacing: letterSpacings.button,
  },
  buttonSm: {
    ...baseText,
    fontSize: fontSizes.buttonSm,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.buttonSm,
    letterSpacing: letterSpacings.button,
  },
  caption: {
    ...baseText,
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.regular,
    lineHeight: lineHeights.caption,
    letterSpacing: letterSpacings.caption,
  },
  metadata: {
    ...baseText,
    fontSize: fontSizes.metadata,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.metadata,
    letterSpacing: letterSpacings.metadata,
  },
  badge: {
    ...baseText,
    fontSize: fontSizes.badge,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.badge,
    letterSpacing: letterSpacings.badge,
  },
  nav: {
    ...baseText,
    fontSize: fontSizes.nav,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.nav,
    letterSpacing: letterSpacings.nav,
  },
  metricLg: {
    ...baseText,
    fontSize: fontSizes.metricLg,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.metricLg,
    letterSpacing: letterSpacings.metric,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },
  metricMd: {
    ...baseText,
    fontSize: fontSizes.metricMd,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.metricMd,
    letterSpacing: letterSpacings.metric,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },
  metricSm: {
    ...baseText,
    fontSize: fontSizes.metricSm,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.metricSm,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },

  // Backward-compatible scale aliases mapped to the refined system
  hero: {
    ...baseText,
    fontSize: fontSizes.pageTitle,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.pageTitle,
    letterSpacing: letterSpacings.pageTitle,
  },
  h1: {
    ...baseText,
    fontSize: fontSizes.sectionTitle,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.sectionTitle,
    letterSpacing: letterSpacings.sectionTitle,
  },
  h2: {
    ...baseText,
    fontSize: fontSizes.cardTitle,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.cardTitle,
    letterSpacing: letterSpacings.cardTitle,
  },
  h3: {
    ...baseText,
    fontSize: fontSizes.subheading,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.subheading,
    letterSpacing: letterSpacings.subheading,
  },
  micro: {
    ...baseText,
    fontSize: fontSizes.badge,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.badge,
    letterSpacing: letterSpacings.badge,
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

/**
 * Responsive typography scaling helper for compact phones (<360px), standard phones (360–430px),
 * and tablets (>=768px). Keeps compact controls readable while preventing oversized headings on small screens.
 */
export function responsiveFontSize(baseSize: number, viewportWidth: number): number {
  if (viewportWidth < 360) {
    return Math.max(11, Math.round(baseSize * 0.92));
  }
  if (viewportWidth >= 768) {
    return Math.round(baseSize * 1.08);
  }
  return baseSize;
}
