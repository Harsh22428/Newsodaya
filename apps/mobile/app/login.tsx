import { useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { useRouter } from 'expo-router'
import { LoginBodySchema, RegisterBodySchema } from '@newsodaya/types'
import { api, saveSession } from '@/lib/auth'
import { useTheme } from '@/theme'
import { Screen } from '@/components'

type Mode = 'login' | 'signup'

/**
 * Login / अकाउंट बनाएँ (PRD §6.7).
 *
 * Validates with the same zod schemas the API and the web forms use, so a rule
 * cannot be enforced on one client and not another. The consent checkbox is
 * required by the schema itself -- the DPDP Act wants provable consent, and
 * the API records the timestamp and IP server-side.
 */
export default function LoginScreen() {
  const t = useTheme()
  const router = useRouter()

  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setMessage(null)
    setErrors({})

    const parsed =
      mode === 'login'
        ? LoginBodySchema.safeParse({ email, password })
        : RegisterBodySchema.safeParse({
            name,
            email,
            password,
            language: 'hi',
            consentAccepted: consent,
            ...(phone ? { phone } : {}),
          })

    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const i of parsed.error.issues) {
        const key = i.path.map(String).join('.') || '_'
        next[key] ??= i.message
      }
      setErrors(next)
      return
    }

    setBusy(true)
    try {
      const res =
        mode === 'login'
          ? await api.login(parsed.data as never)
          : await api.register(parsed.data as never)
      await saveSession(res.tokens)
      router.back()
    } catch (err) {
      setMessage(
        (err as { message?: string })?.message ??
          (mode === 'login' ? 'ईमेल या पासवर्ड ग़लत है।' : 'खाता नहीं बन सका।'),
      )
    } finally {
      setBusy(false)
    }
  }

  const field = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    opts: { secure?: boolean; keyboard?: 'email-address' | 'phone-pad'; error?: string; hint?: string } = {},
  ) => (
    <View style={{ marginBottom: t.space[4] }}>
      <Text style={{ color: t.color.fg, fontSize: t.fontSize.sm, fontWeight: '600', marginBottom: 6 }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        secureTextEntry={opts.secure}
        keyboardType={opts.keyboard}
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={t.color.fgFaint}
        style={{
          borderWidth: 1,
          borderColor: opts.error ? t.color.breaking : t.color.border,
          borderRadius: t.radius.md,
          paddingHorizontal: t.space[3],
          paddingVertical: t.space[3],
          color: t.color.fg,
          backgroundColor: t.color.surface,
          fontSize: t.fontSize.base,
        }}
      />
      {opts.error ? (
        <Text style={{ color: t.color.breaking, fontSize: t.fontSize.xs, marginTop: 4 }}>
          {opts.error}
        </Text>
      ) : opts.hint ? (
        <Text style={{ color: t.color.fgFaint, fontSize: t.fontSize.xs, marginTop: 4 }}>
          {opts.hint}
        </Text>
      ) : null}
    </View>
  )

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: t.space[6] }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', gap: t.space[2], marginBottom: t.space[6] }}>
          {(['login', 'signup'] as Mode[]).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              style={{
                flex: 1,
                paddingVertical: t.space[2],
                borderRadius: t.radius.md,
                alignItems: 'center',
                backgroundColor: mode === m ? t.color.dawn3 : 'transparent',
                borderWidth: mode === m ? 0 : 1,
                borderColor: t.color.border,
              }}
            >
              <Text style={{ color: mode === m ? '#fff' : t.color.fg, fontWeight: '600' }}>
                {m === 'login' ? 'लॉगिन' : 'अकाउंट बनाएँ'}
              </Text>
            </Pressable>
          ))}
        </View>

        {message ? (
          <Text style={{ color: t.color.breaking, marginBottom: t.space[4] }}>{message}</Text>
        ) : null}

        {mode === 'signup' ? field('नाम', name, setName, { error: errors.name }) : null}
        {field('ईमेल', email, setEmail, { keyboard: 'email-address', error: errors.email })}
        {mode === 'signup'
          ? field('फोन नंबर', phone, setPhone, {
              keyboard: 'phone-pad',
              error: errors.phone,
              hint: 'वैकल्पिक — OTP लॉगिन शुरू होने पर काम आएगा',
            })
          : null}
        {field('पासवर्ड', password, setPassword, {
          secure: true,
          error: errors.password,
          hint: mode === 'signup' ? 'कम से कम 8 अक्षर' : undefined,
        })}

        {mode === 'signup' ? (
          <Pressable
            onPress={() => setConsent((c) => !c)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: consent }}
            style={{
              flexDirection: 'row',
              gap: t.space[2],
              padding: t.space[3],
              borderRadius: t.radius.md,
              backgroundColor: t.color.surface2,
              marginBottom: t.space[4],
            }}
          >
            <Text style={{ color: consent ? t.color.dawn3 : t.color.fgFaint, fontSize: 18 }}>
              {consent ? '☑' : '☐'}
            </Text>
            <Text style={{ flex: 1, color: t.color.fg, fontSize: t.fontSize.sm }}>
              मैं नियम व शर्तों और गोपनीयता की नीति से सहमत हूँ।
            </Text>
          </Pressable>
        ) : null}

        {errors.consentAccepted ? (
          <Text style={{ color: t.color.breaking, fontSize: t.fontSize.xs, marginBottom: t.space[3] }}>
            {errors.consentAccepted}
          </Text>
        ) : null}

        <Pressable
          onPress={submit}
          disabled={busy}
          style={{
            backgroundColor: t.color.dawn3,
            paddingVertical: t.space[3],
            borderRadius: t.radius.md,
            alignItems: 'center',
            opacity: busy ? 0.6 : 1,
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: t.fontSize.base }}>
            {busy ? 'रुकिए…' : mode === 'login' ? 'लॉगिन' : 'Sign'}
          </Text>
        </Pressable>

        <Text style={{ color: t.color.fgFaint, fontSize: t.fontSize.xs, marginTop: t.space[4] }}>
          मोबाइल OTP से लॉगिन जल्द आ रहा है।
        </Text>
      </ScrollView>
    </Screen>
  )
}
