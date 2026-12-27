import assert from 'node:assert/strict';
import test from 'node:test';
import { PLATFORM_META, validateDraftForPlatform } from './index.ts';

test('Instagram validation requires media and enforces 2200 char limit', () => {
  const noMedia = validateDraftForPlatform('instagram_professional', 'Hello world', false);
  assert.ok(noMedia.some((e) => e.includes('requires at least one image or video')));

  const ok = validateDraftForPlatform('instagram_professional', 'Hello world', true);
  assert.equal(ok.length, 0);

  const tooLong = validateDraftForPlatform('instagram_professional', 'a'.repeat(2201), true);
  assert.ok(tooLong.length > 0);
});

test('Google Business Profile enforces 1500 char limit without requiring media', () => {
  assert.equal(validateDraftForPlatform('google_business_profile', 'Store update', false).length, 0);
  assert.ok(validateDraftForPlatform('google_business_profile', 'x'.repeat(1501), false).length > 0);
});

test('TikTok requires media', () => {
  assert.ok(validateDraftForPlatform('tiktok', 'New clip', false).length > 0);
  assert.equal(validateDraftForPlatform('tiktok', 'New clip', true).length, 0);
  assert.equal(PLATFORM_META.tiktok.requiresMedia, true);
});
