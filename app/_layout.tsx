import 'react-native-gesture-handler';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StartupSplash } from '@/components/StartupSplash';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootShell() {
  const { colors, scheme } = useTheme();
  const [splashDone, setSplashDone] = useState(false);

  const onSplashFinish = useCallback(() => setSplashDone(true), []);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    if (!splashDone) return;
    void import('@/services/appBootstrap').then((m) => m.runPostSplashBootstrap());
  }, [splashDone]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {splashDone ? (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="(tabs)" />
          {__DEV__ ? (
            <Stack.Screen name="splash-debug" options={{ presentation: 'modal' }} />
          ) : null}
        </Stack>
      ) : (
        <View style={styles.bootBackdrop} />
      )}
      {!splashDone ? <StartupSplash onFinish={onSplashFinish} /> : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <RootShell />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  bootBackdrop: {
    flex: 1,
    backgroundColor: '#2C2A26',
  },
});
