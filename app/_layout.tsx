import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

// This is the root of the app — it sets up navigation and the colour theme
// that every screen inherits.

export const unstable_settings = {
  anchor: '(tabs)',
};

const HEADER = {
  headerStyle: { backgroundColor: '#1C0F0A' },
  headerTintColor: '#F5E6D3',
  headerTitleStyle: { fontWeight: 'bold' as const },
  contentStyle: { backgroundColor: '#1C0F0A' },
};

export default function RootLayout() {
  return (
    <>
      <Stack screenOptions={HEADER}>
        {/* The main home screen lives inside the (tabs) group */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

        {/* New session slides up as a modal */}
        <Stack.Screen
          name="new-session"
          options={{ title: 'New Session', presentation: 'modal', ...HEADER }}
        />

        {/* Session detail pushes onto the stack */}
        <Stack.Screen
          name="view-session"
          options={{ title: 'Session Details', ...HEADER }}
        />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}
