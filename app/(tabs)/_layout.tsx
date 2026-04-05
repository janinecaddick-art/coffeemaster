import { Stack } from 'expo-router';

// Replaced the default tab bar with a plain Stack navigator.
// The app has one main screen (index) and opens new/view screens
// from the root Stack in app/_layout.tsx.

export default function TabLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#1C0F0A' },
        headerTintColor: '#F5E6D3',
        headerTitleStyle: { fontWeight: 'bold' },
        contentStyle: { backgroundColor: '#1C0F0A' },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'CoffeeMaster ☕' }} />
    </Stack>
  );
}
