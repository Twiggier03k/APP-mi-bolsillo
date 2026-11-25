import { DarkTheme, ThemeProvider, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { C } from '@/constants/theme';

export default function RootLayout() {
  return <ThemeProvider value={{ ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, text: C.text } }}><StatusBar style="light"/><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}><Stack.Screen name="index"/><Stack.Screen name="history"/><Stack.Screen name="budgets"/><Stack.Screen name="statistics"/><Stack.Screen name="transaction/new" options={{ presentation: 'modal' }}/><Stack.Screen name="budget/new" options={{ presentation: 'modal' }}/><Stack.Screen name="explore" options={{ presentation: 'modal' }}/></Stack></ThemeProvider>;
}
