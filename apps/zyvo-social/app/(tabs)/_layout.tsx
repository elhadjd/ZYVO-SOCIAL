import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Calendar, FolderKanban, Home, Sparkles, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getDictionary } from '../../src/i18n/translations';
import { useAuthStore } from '../../src/store/authStore';
import { radius, shadows, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

export default function TabsLayout() {
  const language = useAuthStore((s) => s.language);
  const t = getDictionary(language);
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(14, insets.bottom);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: isDark ? colors.accent : colors.navy,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: {
          ...typography.nav,
          marginTop: 3,
          paddingBottom: 2,
        },
        tabBarStyle: {
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: bottomOffset,
          height: 74,
          borderRadius: radius.xl,
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          borderWidth: isDark ? 1 : 0,
          borderColor: colors.border,
          paddingBottom: 11,
          paddingTop: 8,
          ...shadows.floating,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.tabs.dashboard,
          tabBarIcon: ({ color }) => <Home color={color} size={21} />,
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: t.tabs.library,
          tabBarIcon: ({ color }) => <FolderKanban color={color} size={21} />,
        }}
      />
      <Tabs.Screen
        name="studio"
        options={{
          title: t.tabs.studio,
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.sparkFab,
                { backgroundColor: focused ? colors.accent : colors.navy },
              ]}
            >
              <Sparkles color="#FFFFFF" size={19} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: t.tabs.calendar,
          tabBarIcon: ({ color }) => <Calendar color={color} size={21} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t.tabs.settings,
          tabBarIcon: ({ color }) => <User color={color} size={21} />,
        }}
      />
      {/* Dedicated Social Accounts screen accessible from Home, Create & Profile without crowding the 5-tab dock */}
      <Tabs.Screen
        name="accounts"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  sparkFab: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -6,
  },
});
