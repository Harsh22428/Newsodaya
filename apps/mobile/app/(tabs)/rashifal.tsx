import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import type { Horoscope } from '@newsodaya/types'
import { api } from '@/lib/auth'
import { useTheme } from '@/theme'
import { AdSlotView, Empty, Loading, Screen } from '@/components'
import { formatDate } from '@/lib/format'

const ZODIAC = [
  { key: 'aries', hi: 'मेष', glyph: '♈' },
  { key: 'taurus', hi: 'वृषभ', glyph: '♉' },
  { key: 'gemini', hi: 'मिथुन', glyph: '♊' },
  { key: 'cancer', hi: 'कर्क', glyph: '♋' },
  { key: 'leo', hi: 'सिंह', glyph: '♌' },
  { key: 'virgo', hi: 'कन्या', glyph: '♍' },
  { key: 'libra', hi: 'तुला', glyph: '♎' },
  { key: 'scorpio', hi: 'वृश्चिक', glyph: '♏' },
  { key: 'sagittarius', hi: 'धनु', glyph: '♐' },
  { key: 'capricorn', hi: 'मकर', glyph: '♑' },
  { key: 'aquarius', hi: 'कुम्भ', glyph: '♒' },
  { key: 'pisces', hi: 'मीन', glyph: '♓' },
] as const

/**
 * राशिफल (PRD §6.6).
 *
 * Persona P4 -- the reader who checks this every morning -- is the most
 * reliable returning audience a Hindi news product has, which is why it gets a
 * tab of its own rather than living inside a section list.
 */
export default function RashifalScreen() {
  const t = useTheme()
  const [sign, setSign] = useState<string>('aries')
  const [data, setData] = useState<Horoscope | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api
      .getHoroscope(sign, 'hi')
      .then((h) => {
        if (!cancelled) setData(h)
      })
      .catch(() => {
        // No entry yet is the normal state before the 05:00 IST update, not an
        // error worth showing as one.
        if (!cancelled) setData(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [sign])

  const selected = ZODIAC.find((z) => z.key === sign)

  const attrs: [string, string | null | undefined][] = [
    ['लव', data?.love],
    ['करियर', data?.career],
    ['स्वास्थ्य', data?.health],
    ['शुभ रंग', data?.luckyColor],
    ['शुभ अंक', data?.luckyNumber],
  ]

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: t.space[4], paddingBottom: t.space[10] }}>
        <Text style={{ color: t.color.fgSoft, fontSize: t.fontSize.sm, marginBottom: t.space[3] }}>
          {formatDate(new Date().toISOString())} · रोज़ सुबह 5 बजे अपडेट
        </Text>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] }}>
          {ZODIAC.map((z) => {
            const active = z.key === sign
            return (
              <Pressable
                key={z.key}
                onPress={() => setSign(z.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={{
                  width: '22%',
                  alignItems: 'center',
                  paddingVertical: t.space[3],
                  borderRadius: t.radius.lg,
                  borderWidth: active ? 2 : 1,
                  borderColor: active ? t.color.dawn3 : t.color.border,
                  backgroundColor: t.color.surface,
                }}
              >
                <Text style={{ fontSize: 22, color: t.color.dawn3 }}>{z.glyph}</Text>
                <Text style={{ marginTop: 2, color: t.color.fg, fontSize: t.fontSize.sm }}>
                  {z.hi}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <AdSlotView height={250} />

        {loading ? (
          <Loading />
        ) : data ? (
          <View
            style={{
              borderWidth: 1,
              borderColor: t.color.border,
              borderRadius: t.radius.lg,
              padding: t.space[4],
              backgroundColor: t.color.surface,
            }}
          >
            <Text style={{ color: t.color.fg, fontSize: t.fontSize.xl, fontWeight: '700' }}>
              {selected?.hi}
            </Text>
            <Text
              style={{
                marginTop: t.space[2],
                color: t.color.fg,
                fontSize: t.fontSize.base,
                lineHeight: t.fontSize.base * t.lineHeight.body,
              }}
            >
              {data.text}
            </Text>

            {attrs
              .filter(([, v]) => Boolean(v))
              .map(([k, v]) => (
                <View key={k} style={{ flexDirection: 'row', gap: 8, marginTop: t.space[2] }}>
                  <Text
                    style={{
                      width: 80,
                      color: t.color.dawn3,
                      fontWeight: '700',
                      fontSize: t.fontSize.sm,
                    }}
                  >
                    {k}
                  </Text>
                  <Text style={{ flex: 1, color: t.color.fgSoft, fontSize: t.fontSize.sm }}>{v}</Text>
                </View>
              ))}
          </View>
        ) : (
          <Empty title="आज का राशिफल जल्द उपलब्ध होगा" hint="रोज़ सुबह 5 बजे अपडेट होता है।" />
        )}
      </ScrollView>
    </Screen>
  )
}
