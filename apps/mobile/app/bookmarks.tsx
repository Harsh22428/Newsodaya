import { useEffect, useState } from 'react'
import { FlatList } from 'react-native'
import { Stack } from 'expo-router'
import type { ArticleCard } from '@newsodaya/types'
import { api } from '@/lib/auth'
import { useTheme } from '@/theme'
import { ArticleCardView, Empty, Loading, Screen } from '@/components'

/**
 * Saved articles.
 *
 * PRD §8 wants these readable offline. That needs a local cache layer
 * (AsyncStorage or SQLite) which lands with the offline work in Phase 5 --
 * right now this is a live read, and an offline reader sees the empty state
 * rather than stale content presented as current.
 */
export default function BookmarksScreen() {
  const t = useTheme()
  const [items, setItems] = useState<ArticleCard[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    api
      .getBookmarks()
      .then((list) => {
        if (!cancelled) setItems(list)
      })
      .catch(() => {
        if (!cancelled) setItems([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Screen>
      <Stack.Screen options={{ title: 'सेव की गई खबरें' }} />
      {loading ? (
        <Loading />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(a) => String(a.id)}
          contentContainerStyle={{ paddingHorizontal: t.space[4], paddingBottom: t.space[8] }}
          renderItem={({ item }) => <ArticleCardView article={item} />}
          ListEmptyComponent={
            <Empty
              title="अभी कोई खबर सेव नहीं की गई"
              hint="किसी खबर पर सेव दबाएँ — वह यहाँ दिखेगी।"
            />
          }
        />
      )}
    </Screen>
  )
}
