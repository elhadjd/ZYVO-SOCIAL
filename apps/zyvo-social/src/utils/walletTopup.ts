import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import type { SupportedLanguage } from '@zyvo/social-contracts';
import { apiClient } from '../store/authStore';

WebBrowser.maybeCompleteAuthSession();

export interface WalletTopupBrowserResult {
  status: 'success' | 'pending' | 'cancelled' | 'error' | 'dismissed';
  balance?: string;
  message?: string;
}

/**
 * Request a short-lived browser checkout token from ZYVO Comercial,
 * open the credit pricing & payment page in an auth-session browser,
 * and return directly inside the ZYVO Social app upon completion.
 */
export async function openTokenizedWalletTopup(
  returnPath: string = '/wallet',
  language?: SupportedLanguage
): Promise<WalletTopupBrowserResult> {
  const appRedirectUri = Linking.createURL(returnPath);
  const session = await apiClient.createWalletTopupSession(appRedirectUri, language);
  const returnUrl = session.data.app_return_url || appRedirectUri;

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
