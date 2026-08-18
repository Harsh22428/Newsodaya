import { useCallback, useEffect, useState } from 'react'
import { Alert, Pressable, ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import type { AuthUser } from '@newsodaya/types'
import { api, clearSession, loadSession } from '@/lib/auth'
import { useTheme } from '@/theme'
import { Loading, Screen } from '@/components'

/**
 * Profile (PRD §6.7).
 *
 * Logged out, this is the two-button screen from the sketch: लॉगिन and
 * अकाउंट बनाएँ. Logged in, it carries the account-deletion path, which the
 * Play Store has required in-app since 2024 and the DPDP Act makes a right.
 */
export default function ProfileScreen() {
  const t = useTheme()
  const router = useRouter()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const token = await loadSession()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      setUser(await api.getMe())
    } catch {
      // An expired session that cannot rotate means logged out, not an error.
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const logout = async () => {
    await clearSession()
    setUser(null)
  }

  const confirmDelete = () => {
    Alert.alert(
      'खाता हटाएँ',
      'खाता हटाने पर आपकी जानकारी हटा दी जाएगी। पहले से प्रकाशित पब्लिक रिपोर्ट कानूनी रिकॉर्ड के लिए सुरक्षित रहती हैं।',
      [
        { text: 'रद्द करें', style: 'cancel' },
        {
          text: 'हटाएँ',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteMe()
            } finally {
              // Clear locally even if the call failed, so the device is never
              // left holding a token for an account that is gone.
              await clearSession()
              setUser(null)
            }
          },
        },
      ],
    )
  }

  if (loading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    )
  }

  if (!user) {
    return (
      <Screen>
        <View style={{ padding: t.space[6], gap: t.space[3] }}>
          <Text
            style={{
              color: t.color.fg,
              fontSize: t.fontSize['2xl'],
              fontWeight: '700',
              marginBottom: t.space[2],
            }}
          >
            प्रोफाइल
          </Text>
          <Text style={{ color: t.color.fgSoft, fontSize: t.fontSize.base, marginBottom: t.space[4] }}>
            पब्लिक रिपोर्ट पोस्ट करने और खबरें सेव करने के लिए लॉगिन करें।
          </Text>

          <Button label="लॉगिन" onPress={() => router.push('/login')} />
          <Button label="अकाउंट बनाएँ" variant="ghost" onPress={() => router.push('/login')} />
        </View>
      </Screen>
    )
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: t.space[6] }}>
        <Text style={{ color: t.color.fg, fontSize: t.fontSize['2xl'], fontWeight: '700' }}>
          {user.name}
        </Text>
        <Text style={{ color: t.color.fgSoft, fontSize: t.fontSize.sm, marginTop: 2 }}>
          {user.email}
        </Text>

        <View style={{ marginTop: t.space[8], gap: t.space[3] }}>
          <Button label="सेव की गई खबरें" variant="ghost" onPress={() => router.push('/bookmarks')} />
          <Button label="लॉगआउट" variant="ghost" onPress={logout} />
        </View>

        <View
          style={{
            marginTop: t.space[10],
            borderWidth: 1,
            borderColor: t.color.border,
            borderRadius: t.radius.lg,
            padding: t.space[4],
          }}
        >
          <Text style={{ color: t.color.fg, fontSize: t.fontSize.lg, fontWeight: '700' }}>
            खाता हटाएँ
          </Text>
          <Text style={{ color: t.color.fgSoft, fontSize: t.fontSize.sm, marginVertical: t.space[2] }}>
            यह क्रिया वापस नहीं ली जा सकती।
          </Text>
          <Pressable
            onPress={confirmDelete}
            style={{
              alignSelf: 'flex-start',
              paddingHorizontal: t.space[4],
              paddingVertical: t.space[2],
              borderRadius: t.radius.md,
              borderWidth: 1,
              borderColor: t.color.breaking,
            }}
          >
            <Text style={{ color: t.color.breaking, fontWeight: '600' }}>खाता हटाएँ</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  )
}

function Button({
  label,
  onPress,
  variant = 'primary',
}: {
  label: string
  onPress: () => void
  variant?: 'primary' | 'ghost'
}) {
  const t = useTheme()
  const primary = variant === 'primary'
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        paddingVertical: t.space[3],
        borderRadius: t.radius.md,
        alignItems: 'center',
        backgroundColor: primary ? t.color.dawn3 : 'transparent',
        borderWidth: primary ? 0 : 1,
        borderColor: t.color.border,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Text style={{ color: primary ? '#fff' : t.color.fg, fontWeight: '600', fontSize: t.fontSize.base }}>
        {label}
      </Text>
    </Pressable>
  )
}
