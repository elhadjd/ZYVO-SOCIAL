import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { translations } from '../i18n/translations.ts';
import { darkColors, lightColors } from '../theme/tokens.ts';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out.push(...flattenKeys(v as Record<string, unknown>, next));
    } else {
      assert.ok(typeof v === 'string' && v.trim().length > 0, `Empty or non-string translation at ${next}`);
      out.push(next);
    }
  }
  return out.sort();
}

test('English, Portuguese, French, and Spanish localization dictionaries share 100% recursive key parity', () => {
  const enKeys = flattenKeys(translations.en as unknown as Record<string, unknown>);
  for (const lang of ['pt', 'fr', 'es'] as const) {
    const langKeys = flattenKeys(translations[lang] as unknown as Record<string, unknown>);
    assert.deepEqual(langKeys, enKeys, `Translation key mismatch for language '${lang}'`);
  }
});

test('Light and Dark theme palettes define identical token keys', () => {
  assert.deepEqual(Object.keys(lightColors).sort(), Object.keys(darkColors).sort());
});

test('All V2 Onboarding + Core MVP + Wallet + Autopilot + Marketplace Expo Router screen files exist', () => {
  const appDir = path.resolve(import.meta.dirname, '../../app');
  const expectedRoutes = [
    '_layout.tsx',
    'welcome.tsx',
    'onboarding.tsx',
    'login.tsx',
    '(tabs)/_layout.tsx',
    '(tabs)/index.tsx',
    '(tabs)/studio.tsx',
    '(tabs)/library.tsx',
    '(tabs)/calendar.tsx',
    '(tabs)/accounts.tsx',
    '(tabs)/settings.tsx',
    'image-studio.tsx',
    'video-studio.tsx',
    'editor.tsx',
    'preview.tsx',
    'history.tsx',
    'brand-settings.tsx',
    'wallet.tsx',
    'autopilot.tsx',
    'marketplace-onboarding.tsx',
  ];

  for (const rel of expectedRoutes) {
    const full = path.join(appDir, rel);
    assert.ok(fs.existsSync(full), `Missing Expo Router route file: ${rel}`);
  }
});

import { typography, fontSizes, lineHeights, responsiveFontSize } from '../theme/tokens.ts';

test('Centralized typography system defines all semantic tokens with balanced mobile line heights', () => {
  const requiredVariants = [
    'display',
    'pageTitle',
    'sectionTitle',
    'cardTitle',
    'subheading',
    'bodyLarge',
    'body',
    'secondary',
    'label',
    'input',
    'button',
    'buttonSm',
    'caption',
    'metadata',
    'badge',
    'nav',
    'metricLg',
    'metricMd',
    'metricSm',
  ] as const;

  for (const variant of requiredVariants) {
    const token = typography[variant];
    assert.ok(token, `Missing typography variant: ${variant}`);
    assert.ok(typeof token.fontSize === 'number' && token.fontSize >= 10 && token.fontSize <= 36, `Out-of-range fontSize on ${variant}`);
    assert.ok(typeof token.lineHeight === 'number' && token.lineHeight >= token.fontSize, `Invalid lineHeight on ${variant}`);
    assert.ok(typeof token.fontWeight === 'string', `Missing fontWeight on ${variant}`);
  }

  // Body line-height ratio should be comfortably readable (1.40–1.55)
  const bodyRatio = lineHeights.body / fontSizes.body;
  assert.ok(bodyRatio >= 1.4 && bodyRatio <= 1.55, `Body line-height ratio ${bodyRatio} outside [1.40, 1.55]`);

  // Responsive scaling helper shrinks slightly on compact screens (<360px) and expands gently on tablets (>=768px)
  assert.ok(responsiveFontSize(32, 320) < 32);
  assert.equal(responsiveFontSize(32, 390), 32);
  assert.ok(responsiveFontSize(32, 820) > 32);
});

test('Native Expo configuration preserves identifiers, automatic theme, and camera/media permissions', () => {
  const configPath = path.resolve(import.meta.dirname, '../../app.config.ts');
  const raw = fs.readFileSync(configPath, 'utf8');
  assert.ok(raw.includes("bundleIdentifier: 'com.zyvo.social'"));
  assert.ok(raw.includes("package: 'com.zyvo.social'"));
  assert.ok(raw.includes("userInterfaceStyle: 'automatic'"));
  assert.ok(raw.includes('NSCameraUsageDescription'));
  assert.ok(raw.includes('NSPhotoLibraryUsageDescription'));
  assert.ok(raw.includes("'CAMERA'"));
});
