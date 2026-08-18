import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { Link } from 'expo-router'
import type { ArticleCard, BreakingLine } from '@newsodaya/types'
import { api } from '@/lib/auth'
import { useTheme } from '@/theme'
import { AdSlotView, ArticleCardView, Empty, Loading, Screen } from '@/components'

/**
 * Home feed (PRD §6.2).
 *
 * FlatList, not a ScrollView with a map: the feed is unbounded and a budget
 * Android cannot hold hundreds of mounted cards. Ranking comes from the API,
 * so the app and the web agree on order without shipping the formula twice.
 */
export default function HomeScreen() {
  const t = useTheme()
  const [breaking, setBreaking] = useState<BreakingLine[]>([])
  const [items, setItems] = useState<ArticleCard[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (reset = false) => {
    try {
      setError(null)
      const [lines, feed] = await Promise.all([
        reset || breaking.length === 0 ? api.getBreaking('hi') : Promise.resolve(breaking),
        api.getHomeFeed({ lang: 'hi', limit: 12 }),
      ])
      setBreaking(lines)
      setItems(feed.data)
      setCursor(feed.meta?.nextCursor ?? null)
    } catch {
      setError('खबरें लोड नहीं हो सकीं। इंटरनेट जाँचें।')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
    // breaking is read only to avoid refetching it on a plain reload; it is
    // deliberately not a dependency or every load would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load(true)
  }, [load])

  const loadMore = async () => {
    if (!cursor || loadingMore) return
    setLoadingMore(true)
    try {
      const next = await api.getHomeFeed({ lang: 'hi', limit: 12, cursor })
      setItems((prev) => [...prev, ...next.data])
      setCursor(next.meta?.nextCursor ?? null)
    } catch {
      // A failed page-2 must not blank page 1; the reader keeps what they have.
    } finally {
      setLoadingMore(false)
    }
  }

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
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={{ paddingHorizontal: t.space[4], paddingBottom: t.space[8] }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true)
              load(true)
            }}
            tintColor={t.color.dawn3}
          />
        }
        ListHeaderComponent={
          <View>
            <BreakingBox items={breaking} />
            <AdSlotView height={250} />
            {error ? (
              <Text style={{ color: t.color.breaking, marginBottom: t.space[3] }}>{error}</Text>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => (
          <View>
            <ArticleCardView article={item} lead={index === 0} />
            {/* Ad every 6th card, per PRD §6.2. Any denser and the feed reads
                as ads with news between them. */}
            {(index + 1) % 6 === 0 ? <AdSlotView height={250} /> : null}
          </View>
        )}
        ListEmptyComponent={
          <Empty title="अभी कोई खबर नहीं" hint="संपादक के प्रकाशित करते ही खबरें यहाँ दिखेंगी।" />
        }
        ListFooterComponent={loadingMore ? <Loading /> : undefined}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
      />
    </Screen>
  )
}

/** The red box. Exactly six rows, filled or not — the sketch is explicit. */
function BreakingBox({ items }: { items: BreakingLine[] }) {
  const t = useTheme()
  const rows = Array.from({ length: 6 }, (_, i) => items[i] ?? null)

  return (
    <View
      style={{
        marginTop: t.space[3],
        borderWidth: 1.5,
        borderColor: t.color.breaking,
        borderRadius: t.radius.lg,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          backgroundColor: t.color.breaking,
          paddingHorizontal: t.space[3],
          paddingVertical: 6,
        }}
      >
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: t.fontSize.xs, letterSpacing: 1 }}>
          ब्रेकिंग न्यूज़
        </Text>
      </View>

      {rows.map((row, i) => (
        <View
          key={row?.id ?? `empty-${i}`}
          style={{
            flexDirection: 'row',
            gap: 8,
            paddingHorizontal: t.space[3],
            paddingVertical: 8,
            borderBottomWidth: i === rows.length - 1 ? 0 : 1,
            borderBottomColor: t.color.border,
            borderStyle: 'dashed',
          }}
        >
          <Text style={{ color: t.color.breaking, fontWeight: '700' }}>▸</Text>
          {row ? (
            <Link href={`/article/${row.id}`} asChild>
              <Pressable style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: t.color.fg, fontSize: t.fontSize.sm }}>
                  {row.title}
                </Text>
              </Pressable>
            </Link>
          ) : (
            <Text style={{ color: t.color.fgFaint, flex: 1 }}>—</Text>
          )}
        </View>
      ))}
    </View>
  )
}
