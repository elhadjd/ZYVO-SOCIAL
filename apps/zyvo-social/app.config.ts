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
    supportsTablet: false,
    bundleIdentifier: 'com.zyvo.social',
    buildNumber: '1',
    icon: './assets/icon.png',
    infoPlist: {
      NSPhotoLibraryUsageDescription: 'ZYVO Social accesses your photo library so you can select product photos and videos to create and schedule social media posts.',
      NSPhotoLibraryAddUsageDescription: 'ZYVO Social saves AI-generated marketing images and edited videos to your photo library when you choose to download them.',
      NSCameraUsageDescription: 'ZYVO Social uses your camera so you can capture product photos and short videos for your social media posts.',
      NSMicrophoneUsageDescription: 'ZYVO Social uses your microphone when recording short promotional videos with audio.',
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.zyvo.social',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0C0B1B',
    },
    permissions: ['READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO', 'CAMERA'],
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-splash-screen',
      {
        image: './assets/splash.png',
        imageWidth: 220,
        resizeMode: 'contain',
        backgroundColor: '#0C0B1B',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Allow ZYVO Social to access your media library to attach product photos and videos to social posts.',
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
