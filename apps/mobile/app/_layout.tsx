import { useEffect, useState } from 'react'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useColorScheme } from 'react-native'
import { loadSession } from '@/lib/auth'
import { useTheme } from '@/theme'

export default function RootLayout() {
  const scheme = useColorScheme()
  const t = useTheme()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // Restore the session before the first screen renders, so a logged-in
    // reader never sees a flash of the logged-out UI.
    loadSession().finally(() => setReady(true))
  }, [])

  if (!ready) return null

  return (
    <SafeAreaProvider>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.color.surface },
          headerTintColor: t.color.fg,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: t.color.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="article/[id]" options={{ title: '', headerBackTitle: 'वापस' }} />
        <Stack.Screen name="login" options={{ title: 'लॉगिन', presentation: 'modal' }} />
      </Stack>
    </SafeAreaProvider>
  )
}
