import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { C } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/services/auth-context';
import { configureNotifications } from '@/services/notifications';
import { CurrencyProvider } from '@/services/currency-context';
import NotificationToast from '@/components/notification-toast';

configureNotifications();

function RootNavigator() {
  const { isLoading, isSignedIn, setupComplete } = useAuth();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
    <Stack.Protected guard={isLoading}>
      <Stack.Screen name="loading" />
    </Stack.Protected>
    <Stack.Protected guard={!isLoading && !isSignedIn}>
      <Stack.Screen name="sign-in" />
    </Stack.Protected>
    <Stack.Protected guard={!isLoading && isSignedIn && !setupComplete}>
      <Stack.Screen name="onboarding" />
    </Stack.Protected>
    <Stack.Protected guard={!isLoading && isSignedIn && setupComplete}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="transaction/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="budget/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="explore" options={{ presentation: 'modal' }} />
      <Stack.Screen name="notifications" options={{ presentation: 'modal' }} />
      <Stack.Screen name="search" options={{ presentation: 'modal' }} />
      <Stack.Screen name="profile" />
      <Stack.Screen name="categories" />
      <Stack.Screen name="currency" />
      <Stack.Screen name="recurring" />
      <Stack.Screen name="trash" />
    </Stack.Protected>
  </Stack>;
}

export default function RootLayout() {
  return <GestureHandlerRootView style={{ flex: 1 }}>
    <CurrencyProvider>
      <AuthProvider>
        <ThemeProvider value={{ ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, text: C.text } }}>
          <StatusBar style="light" />
          <RootNavigator />
          <NotificationToast />
        </ThemeProvider>
      </AuthProvider>
    </CurrencyProvider>
  </GestureHandlerRootView>;
}
