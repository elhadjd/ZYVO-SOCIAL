import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { apiClient, useAuthStore } from '../store/authStore';
import { pickLang } from '../utils/formatters';

/**
 * Enforces an active ZYVO Social Daily Subscription BEFORE the user can even open
 * the device media picker to upload an image or video.
 */
export function useSubscriptionGuard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { language, token } = useAuthStore();

  const subscriptionQuery = useQuery({
    queryKey: ['social-daily-subscription'],
    queryFn: () => apiClient.getDailySubscription(),
    enabled: Boolean(token),
    staleTime: 60_000,
    retry: 1,
  });

  const hasActiveSubscription = Boolean(
    subscriptionQuery.data?.data?.subscription_access?.has_active_subscription
  );

  const ensureActiveSubscriptionForUpload = useCallback(async (): Promise<boolean> => {
    let isActive = hasActiveSubscription;

    if (!isActive) {
      try {
        const fresh = await queryClient.fetchQuery({
          queryKey: ['social-daily-subscription'],
          queryFn: () => apiClient.getDailySubscription(),
          staleTime: 10_000,
        });
        isActive = Boolean(fresh?.data?.subscription_access?.has_active_subscription);
      } catch {
        isActive = false;
      }
    }

    if (isActive) {
      return true;
    }

    const title = pickLang(language, {
      pt: 'Subscrição ativa necessária',
      en: 'Active subscription required',
      fr: 'Abonnement actif requis',
      es: 'Suscripción activa requerida',
    });
    const body = pickLang(language, {
      pt: 'Ativa uma subscrição ZYVO Social antes de carregar imagens ou vídeos.',
      en: 'Activate a ZYVO Social subscription before uploading images or videos.',
      fr: "Activez un abonnement ZYVO Social avant d'importer des images ou des vidéos.",
      es: 'Activa una suscripción de ZYVO Social antes de subir imágenes o vídeos.',
    });
    const cta = pickLang(language, {
      pt: 'Ver Planos',
      en: 'View Plans',
      fr: 'Voir les forfaits',
      es: 'Ver Planes',
    });
    const cancel = pickLang(language, {
      pt: 'Agora não',
      en: 'Not now',
      fr: 'Plus tard',
      es: 'Ahora no',
    });

    Alert.alert(title, body, [
      { text: cancel, style: 'cancel' },
      { text: cta, onPress: () => router.push('/subscription') },
    ]);

    return false;
  }, [hasActiveSubscription, language, queryClient, router]);

  return {
    hasActiveSubscription,
    isLoading: subscriptionQuery.isLoading,
    ensureActiveSubscriptionForUpload,
  };
}
