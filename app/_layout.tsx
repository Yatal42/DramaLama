import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppGates } from '@/components/AppGates';
import { colors } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { AvatarProvider } from '@/context/Avatar';
import { CatalogProvider } from '@/context/Catalog';
import { CompanionChatProvider } from '@/context/CompanionChat';
import { CommunityProvider } from '@/context/Community';
import { InventoryProvider } from '@/context/Inventory';
import { PlaybackProvider } from '@/context/Playback';
import { WalletProvider } from '@/context/Wallet';

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    track('app_open');
  }, []);

  return (
    <View style={styles.shell}>
      <View style={styles.frame}>
        <CatalogProvider>
        <PlaybackProvider>
          <WalletProvider>
            <AvatarProvider>
              <InventoryProvider>
              <CompanionChatProvider>
              <CommunityProvider>
              <StatusBar style="light" />
              <AppGates>
                <Stack
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: colors.bg },
                  }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="series/[id]" />
                  <Stack.Screen name="search" options={{ animation: 'fade' }} />
                  <Stack.Screen name="category/[id]" />
                  <Stack.Screen
                    name="watch/[seriesId]/[episodeId]"
                    options={{ animation: 'fade', gestureEnabled: false }}
                  />
                  <Stack.Screen name="companion" options={{ animation: 'slide_from_bottom' }} />
                  <Stack.Screen name="avatar" options={{ animation: 'slide_from_bottom' }} />
                  <Stack.Screen name="skins" />
                  <Stack.Screen name="store" />
                  <Stack.Screen name="wallet" />
                  <Stack.Screen name="account" />
                  <Stack.Screen name="preferences" />
                  <Stack.Screen name="settings" />
                  <Stack.Screen name="support" />
                  <Stack.Screen name="legal" />
                </Stack>
              </AppGates>
              </CommunityProvider>
              </CompanionChatProvider>
              </InventoryProvider>
            </AvatarProvider>
          </WalletProvider>
        </PlaybackProvider>
        </CatalogProvider>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#070306',
    alignItems: 'center',
  },
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    height: '100%',
    backgroundColor: colors.bg,
  },
});
