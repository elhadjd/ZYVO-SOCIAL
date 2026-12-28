import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'ZYVO Social',
  slug: 'zyvo-social',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'zyvosocial',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.zyvo.social',
    infoPlist: {
      NSPhotoLibraryUsageDescription: 'ZYVO Social needs access to your photo library to attach images and videos to social posts.',
      NSCameraUsageDescription: 'ZYVO Social needs camera access to capture product photos and short videos for social posts.',
      NSMicrophoneUsageDescription: 'ZYVO Social needs microphone access when recording short promotional videos.',
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.zyvo.social',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#121216',
    },
    permissions: ['READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO', 'CAMERA'],
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-splash-screen',
      {
        image: './assets/splash.png',
        resizeMode: 'contain',
        backgroundColor: '#121216',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Allow ZYVO Social to access your media library for social post attachments.',
        cameraPermission: 'Allow ZYVO Social to use your camera to capture product photos and videos.',
      },
    ],
  ],
  extra: {
    apiBaseUrl: (process.env.EXPO_PUBLIC_API_BASE_URL ?? 'https://app.zyvoerp.com').trim().replace(/\/+$/, ''),
    eas: {
      projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? '',
    },
  },
});
