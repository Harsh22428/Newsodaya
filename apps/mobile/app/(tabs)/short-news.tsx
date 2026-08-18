import { useCallback, useEffect, useState } from 'react'
import { FlatList, RefreshControl, Text, View } from 'react-native'
import type { ShortNewsItem } from '@newsodaya/types'
import { api } from '@/lib/auth'
import { useTheme } from '@/theme'
import { AdSlotView, Empty, FlashRow, Loading, Screen } from '@/components'
import { formatDate } from '@/lib/format'

/**
 * शॉर्ट खबरें (PRD §6.4). Pull-to-refresh, and a 60s poll while the screen is
 * mounted -- this is the tab people open when they have ninety seconds.
 */
export default function ShortNewsScreen() {
  const t = useTheme()
  const [items, setItems] = useState<ShortNewsItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const feed = await api.getShortNews({ lang: 'hi', limit: 40 })
      setItems(feed.data)
    } catch {
      // Keep whatever is on screen; a failed poll must not blank the feed.
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load()
    const id = setInterval(load, 60_000)
    return () => clearInterval(id)
  }, [load])

  if (loading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    )
  }

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ paddingHorizontal: t.space[4], paddingBottom: t.space[8] }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true)
              load()
            }}
            tintColor={t.color.dawn3}
          />
        }
        ListHeaderComponent={
          <View style={{ paddingVertical: t.space[3] }}>
            <Text style={{ color: t.color.fg, fontSize: t.fontSize.xl, fontWeight: '700' }}>
              शॉर्ट खबरें — {formatDate(new Date().toISOString())}
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <View>
            <FlashRow item={item} />
            {(index + 1) % 8 === 0 ? <AdSlotView height={250} /> : null}
          </View>
        )}
        ListEmptyComponent={<Empty title="आज अभी कोई शॉर्ट खबर नहीं" />}
      />
    </Screen>
  )
}
