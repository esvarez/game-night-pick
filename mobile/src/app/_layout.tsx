import '@/global.css';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  // Reloading on a stack screen such as /add-game keeps the tabs underneath it.
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="add-game" options={{ title: 'Add game', presentation: 'modal' }} />
        <Stack.Screen name="game/[id]" options={{ title: 'Game' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
