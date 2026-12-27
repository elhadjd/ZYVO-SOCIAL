export const lightColors = {
  // Warm Editorial Canvas & Floating Surfaces
  background: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceSubtle: '#EFECE6',
  surfaceElevated: '#FFFFFF',
  border: 'rgba(18, 18, 22, 0.07)',
  borderStrong: 'rgba(18, 18, 22, 0.14)',

  // Studio Obsidian (headers, primary pills, dark hero cards)
  navy: '#121216',
  navyElevated: '#1C1C23',
  navyMuted: '#2A2A35',

  // Signature ZYVO AI Spark + Warm Coral
  accent: '#5E48FF',
  accentDark: '#4731E8',
  accentSoft: '#EFECFF',
  accentBorder: '#D8D1FF',
  coral: '#FF5C39',
  coralSoft: '#FFF0EC',

  // Typography
  textPrimary: '#121216',
  textSecondary: '#57555E',
  textMuted: '#8B8993',
  textOnDark: '#FAF9F6',
  textOnDarkMuted: '#A1A0AA',

  // Semantic
  success: '#059669',
  successBg: '#E6F7F1',
  warning: '#D97706',
  warningBg: '#FEF3DC',
  danger: '#DC2626',
  dangerBg: '#FEECEC',
  info: '#2563EB',
  infoBg: '#EBF3FF',
} as const;

export const darkColors = {
  background: '#0B0B0F',
  surface: '#14141B',
  surfaceSubtle: '#1C1C26',
  surfaceElevated: '#1E1E29',
  border: 'rgba(255, 255, 255, 0.07)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',

  navy: '#08080B',
  navyElevated: '#16161F',
  navyMuted: '#262635',

  accent: '#7B69FF',
  accentDark: '#5E48FF',
  accentSoft: 'rgba(123, 105, 255, 0.16)',
  accentBorder: 'rgba(123, 105, 255, 0.35)',
  coral: '#FF6B4A',
  coralSoft: 'rgba(255, 107, 74, 0.16)',

  textPrimary: '#FAF9F6',
  textSecondary: '#B8B7C2',
  textMuted: '#7E7D8A',
  textOnDark: '#FAF9F6',
  textOnDarkMuted: '#9B9AA6',

  success: '#34D399',
  successBg: 'rgba(52, 211, 153, 0.14)',
  warning: '#FBBF24',
  warningBg: 'rgba(251, 191, 36, 0.14)',
  danger: '#F87171',
  dangerBg: 'rgba(248, 113, 113, 0.14)',
  info: '#60A5FA',
  infoBg: 'rgba(96, 165, 250, 0.14)',
} as const;

export type ThemeColors = { [K in keyof typeof lightColors]: string };

export const colors = lightColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 28,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  full: 999,
} as const;

export const shadows = {
  card: {
    shadowColor: '#0E0D12',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  floating: {
    shadowColor: '#0E0D12',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

export {
  fontFamilies,
  fontSizes,
  fontWeights,
  letterSpacings,
  lineHeights,
  responsiveFontSize,
  typography,
  type TypographyVariant,
} from './typography.ts';
