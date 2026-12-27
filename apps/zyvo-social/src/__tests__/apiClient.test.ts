import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError, ZyvoSocialApiClient } from '../api/client.ts';

test('ZyvoSocialApiClient attaches Bearer token and handles 401 expiry callback', async () => {
  let unauthorizedCalled = false;
  let capturedAuth = '';

  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    capturedAuth = headers.Authorization ?? '';
    return new Response(JSON.stringify({ message: 'Unauthenticated.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const client = new ZyvoSocialApiClient({
      baseUrl: 'https://app.zyvoerp.com/',
      getToken: () => 'tok_123',
      onUnauthorized: () => {
        unauthorizedCalled = true;
      },
    });

    await assert.rejects(
      () => client.me(),
      (err: unknown) => err instanceof ApiError && err.isUnauthorized && err.status === 401
    );
    assert.equal(capturedAuth, 'Bearer tok_123');
    assert.equal(unauthorizedCalled, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('ZyvoSocialApiClient surfaces 503 service-unavailable without fabricating AI responses', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        message: 'OpenAI credentials missing',
        code: 'credentials_missing',
        provider: 'openai',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    )) as typeof fetch;

  try {
    const client = new ZyvoSocialApiClient({
      baseUrl: 'https://app.zyvoerp.com',
      getToken: () => 'tok_123',
    });

    await assert.rejects(
      () => client.generateImage({ prompt: 'Coffee cup on dark navy table' }),
      (err: unknown) =>
        err instanceof ApiError &&
        err.isServiceUnavailable &&
        err.code === 'credentials_missing' &&
        err.provider === 'openai'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('ZyvoSocialApiClient surfaces 402 insufficient wallet balance with Commercial topup URL', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        message: 'Insufficient wallet balance',
        code: 'insufficient_wallet_balance',
        topup_url: 'https://app.zyvoerp.com/wallet',
      }),
      { status: 402, headers: { 'Content-Type': 'application/json' } }
    )) as typeof fetch;

  try {
    const client = new ZyvoSocialApiClient({
      baseUrl: 'https://app.zyvoerp.com',
      getToken: () => 'tok_123',
    });

    await assert.rejects(
      () => client.generateContent({ instruction: 'Promote espresso' }),
      (err: unknown) =>
        err instanceof ApiError &&
        err.isInsufficientBalance &&
        err.topupUrl === 'https://app.zyvoerp.com/wallet'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
