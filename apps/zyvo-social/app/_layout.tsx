import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiError } from '../src/api/client';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { useSocialRealtimeSync } from '../src/hooks/useSocialRealtimeSync';
import { useAuthStore } from '../src/store/authStore';
import { useTheme } from '../src/theme/useTheme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && [400, 401, 402, 403, 404, 422, 429].includes(error.status)) {
          return false;
        }
        return failureCount < 1;
      },
    },
    mutations: {
      retry: false,
    },
  },
});

function AuthNavigationGate() {
  useSocialRealtimeSync();
  const { token, hydrated, restoreSession } = useAuthStore();
  const { colors, isDark } = useTheme();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const fontId = 'zyvo-inter-font';
      if (!document.getElementById(fontId)) {
        const link = document.createElement('link');
        link.id = fontId;
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';
        document.head.appendChild(link);
      }
      const styleId = 'zyvo-hide-scrollbars';
      if (!document.getElementById(styleId)) {
        const el = document.createElement('style');
        el.id = styleId;
        el.textContent =
          '::-webkit-scrollbar{display:none;width:0;height:0;} *{scrollbar-width:none;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;} body{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;}';
        document.head.appendChild(el);
      }
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const first = segments[0];
    const isPublicAuthRoute = first === 'welcome' || first === 'login' || first === 'onboarding';
    if (!token && !isPublicAuthRoute) {
      router.replace('/welcome');
    } else if (token && (first === 'login' || first === 'welcome')) {
      router.replace('/(tabs)');
    }
  }, [hydrated, token, segments, router]);

  if (!hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="welcome" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="image-studio" />
        <Stack.Screen name="video-studio" />
        <Stack.Screen name="editor" />
        <Stack.Screen name="published-post" />
        <Stack.Screen name="preview" />
        <Stack.Screen name="history" />
        <Stack.Screen name="brand-settings" />
        <Stack.Screen name="subscription" />
        <Stack.Screen name="engagement" />
        <Stack.Screen name="wallet" />
        <Stack.Screen name="autopilot" />
        <Stack.Screen name="marketplace-onboarding" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthNavigationGate />
        </QueryClientProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
