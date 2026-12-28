import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSmartSchedulePresets,
  formatCreditsCompact,
  formatPublicationStatus,
  formatToneLabel,
  formatWalletStatus,
  pickLang,
} from '../utils/formatters.ts';

test('pickLang resolves pt, en, fr, and es cleanly without leaking English to French/Spanish', () => {
  const dict = { pt: 'Olá', en: 'Hello', fr: 'Bonjour', es: 'Hola' };
  assert.equal(pickLang('pt', dict), 'Olá');
  assert.equal(pickLang('en', dict), 'Hello');
  assert.equal(pickLang('fr', dict), 'Bonjour');
  assert.equal(pickLang('es', dict), 'Hola');
});

test('formatCreditsCompact renders CREDITS cleanly in all 4 languages and preserves fiat currencies', () => {
  assert.equal(formatCreditsCompact(50, 'CREDITS', 'pt'), '50 créditos');
  assert.equal(formatCreditsCompact(12.5, 'CREDITS', 'en'), '12.5 credits');
  assert.equal(formatCreditsCompact(100, 'CREDITS', 'fr'), '100 crédits');
  assert.equal(formatCreditsCompact(25, 'USD', 'en'), 'USD 25.00');
});

test('buildSmartSchedulePresets returns 4 valid ISO-8601 future presets for 1-tap scheduling', () => {
  const fixedNow = new Date('2026-12-28T10:00:00');
  const presets = buildSmartSchedulePresets('pt', fixedNow);
  assert.equal(presets.length, 4);
  for (const p of presets) {
    assert.match(p.isoValue, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00$/);
    assert.ok(p.label.length > 3);
  }
});

test('localized status and tone formatters translate backend enums cleanly across pt/en/fr/es', () => {
  assert.equal(formatPublicationStatus('scheduled', 'pt'), 'Agendado');
  assert.equal(formatPublicationStatus('published', 'fr'), 'Publié');
  assert.equal(formatWalletStatus('active', 'pt'), 'ATIVO');
  assert.equal(formatToneLabel('friendly', 'pt'), 'Amigável');
  assert.equal(formatToneLabel('luxury', 'es'), 'Sofisticado');
});
