import '../global.css';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Appearance, Image, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { DarkTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LibraryDataProvider } from '@/providers/library-data-provider';
import { NotificationProvider } from '@/providers/notification-provider';
import { ProfilePreferencesProvider } from '@/providers/profile-preferences-provider';
import { CreatorAuthProvider } from '@/providers/creator-auth-provider';
import {
  TECHSHELF_APP_FRAME_ASPECT,
  TECHSHELF_APP_FRAME_HEIGHT,
  TECHSHELF_APP_FRAME_WIDTH,
} from '@/constants/app-frame';

const launchSplashColor = '#030619';

function subscribeToHydration() {
  return () => {};
}

function getHydrationSnapshot() {
  return true;
}

function getServerHydrationSnapshot() {
  return Platform.OS !== 'web';
}


function AppRoutes() {
  const [showLaunchSplash, setShowLaunchSplash] = useState(true);
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const { width, height } = useWindowDimensions();
  const pathname = usePathname();
  const layoutWidth = isHydrated ? width : 390;
  const layoutHeight = isHydrated ? height : 844;
  const isVideoPlayerTest = pathname === '/video-player-test';
  const webScreenWidth = isVideoPlayerTest
    ? Math.min(layoutWidth, 1280)
    : Math.min(layoutWidth, layoutHeight * TECHSHELF_APP_FRAME_ASPECT);
  const webScreenHeight = isVideoPlayerTest
    ? layoutHeight
    : (webScreenWidth * TECHSHELF_APP_FRAME_HEIGHT) / TECHSHELF_APP_FRAME_WIDTH;

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    const syncDarkClass = (scheme: 'light' | 'dark' | null) => {
      document.documentElement.classList.toggle('dark', scheme === 'dark');
    };

    syncDarkClass(Appearance.getColorScheme());
    const subscription = Appearance.addChangeListener(({ colorScheme }) =>
      syncDarkClass(colorScheme),
    );

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const splashTimer = setTimeout(() => setShowLaunchSplash(false), 6_000);
    return () => clearTimeout(splashTimer);
  }, []);

  return (
    <ThemeProvider value={DarkTheme}>
      <LibraryDataProvider>
        <ProfilePreferencesProvider>
          <NotificationProvider>
            <StatusBar style="light" hidden={showLaunchSplash} />
            <View style={Platform.OS === 'web' ? styles.webViewport : styles.appRoot}>
              <View
                style={[
                  styles.deviceScreen,
                  Platform.OS === 'web'
                    ? { width: webScreenWidth, height: webScreenHeight, flexGrow: 0, flexShrink: 0, flexBasis: 'auto' }
                    : styles.nativeDeviceScreen,
                ]}>
                <Stack
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: '#020d1b' },
                    animation: 'fade',
                  }}>
                  <Stack.Screen name="index" />
                  <Stack.Screen name="learn" />
                  <Stack.Screen name="explore" />
                  <Stack.Screen name="library" />
                  <Stack.Screen name="profile" />
                  <Stack.Screen name="creator-studio" />
                  <Stack.Screen name="create-creator-account" />
                  <Stack.Screen name="verify-creator-email" />
                  <Stack.Screen name="creator-sign-in" />
                  <Stack.Screen name="creator-forgot-password" />
                  <Stack.Screen name="creator-reset-password" />
                  <Stack.Screen name="creator-dashboard" />
                  <Stack.Screen name="profile-settings" />
                </Stack>
                {showLaunchSplash && (
                  <View style={styles.launchSplash} accessibilityLabel="TechShelf">
                    <Image
                      source={require('../../assets/images/techshelf-launch-screen-refined.png')}
                      style={styles.launchSplashImage}
                      resizeMode="cover"
                      accessible
                      accessibilityLabel="TechShelf logo"
                    />
                  </View>
                )}
              </View>
            </View>
          </NotificationProvider>
        </ProfilePreferencesProvider>
      </LibraryDataProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  appRoot: { flex: 1 },
  webViewport: {
    flex: 1,
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#020b16',
    overflow: 'hidden',
  },
  deviceScreen: {
    backgroundColor: '#020b16',
    overflow: 'hidden',
  },
  nativeDeviceScreen: { flex: 1 },
  launchSplash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: launchSplashColor,
  },
  launchSplashImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
});

export default function RootLayout() {
  return (
    <CreatorAuthProvider>
      <AppRoutes />
    </CreatorAuthProvider>
  );
}
