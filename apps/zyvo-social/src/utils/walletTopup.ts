import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import type { SupportedLanguage } from '@zyvo/social-contracts';
import { ApiError } from '../api/client';
import { apiClient } from '../store/authStore';

WebBrowser.maybeCompleteAuthSession();

export interface WalletTopupBrowserResult {
  status: 'success' | 'pending' | 'cancelled' | 'error' | 'dismissed';
  balance?: string;
  message?: string;
}

/**
 * Redirect the user automatically to Wallet (when AI credits run out) or Subscription
 * (when daily plan is missing/limit reached) on any HTTP 402 response.
 */
export function handleBillingErrorRedirect(
  err: unknown,
  router: { push: (href: any) => void }
): boolean {
  if (!(err instanceof ApiError) || err.status !== 402) {
    return false;
  }

  if (err.code === 'subscription_required' || err.code === 'daily_subscription_limit_exceeded') {
    router.push({
      pathname: '/subscription',
      params: { reason: err.code, message: err.message },
    });
    return true;
  }

  router.push({
    pathname: '/wallet',
    params: { reason: 'insufficient_credits', message: err.message },
  });
  return true;
}

/**
 * Request a short-lived browser checkout token from ZYVO Comercial,
 * open the credit pricing & payment page (external Safari on iOS for Apple guideline
 * alignment; auth-session browser on Android), and return directly inside ZYVO Social via deep link.
 */
export async function openTokenizedWalletTopup(
  returnPath: string = '/wallet',
  language?: SupportedLanguage
): Promise<WalletTopupBrowserResult> {
  const appRedirectUri = Linking.createURL(returnPath);
  const session = await apiClient.createWalletTopupSession(appRedirectUri, language);
  const returnUrl = session.data.app_return_url || appRedirectUri;

  // On iOS, open the external Safari browser (avoids ASWebAuthenticationSession "Sign In" prompt
  // and aligns with Apple External Link / multiplatform account management guidelines).
  if (Platform.OS === 'ios') {
    await Linking.openURL(session.data.topup_url);
    return { status: 'dismissed' };
  }

  const authResult = await WebBrowser.openAuthSessionAsync(session.data.topup_url, returnUrl);
  if (authResult.type !== 'success' || !authResult.url) {
    return { status: 'dismissed' };
  }

  const parsed = Linking.parse(authResult.url);
  const rawStatus = typeof parsed.queryParams?.topup === 'string' ? parsed.queryParams.topup : 'dismissed';
  const balance = typeof parsed.queryParams?.balance === 'string' ? parsed.queryParams.balance : undefined;
  const message = typeof parsed.queryParams?.message === 'string' ? parsed.queryParams.message : undefined;

  if (rawStatus === 'success' || rawStatus === 'pending' || rawStatus === 'cancelled' || rawStatus === 'error') {
    return { status: rawStatus, balance, message };
  }

  return { status: 'dismissed', balance, message };
}
