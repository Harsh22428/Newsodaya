import { useCallback, useEffect, useState } from 'react'
import { FlatList, Image, RefreshControl, Text, View } from 'react-native'
import type { PublicReport } from '@newsodaya/types'
import { REPORT_CATEGORY_LABELS, type ReportCategory } from '@newsodaya/types'
import { api } from '@/lib/auth'
import { useTheme } from '@/theme'
import { Empty, Loading, Screen } from '@/components'
import { timeAgo } from '@/lib/format'

/**
 * पब्लिक रिपोर्ट (PRD §6.5).
 *
 * Two things here are legal requirements, not layout choices:
 *   - the UGC disclaimer, on the feed and on every post (PRD §11.4)
 *   - no ad slots anywhere on this screen, because UGC on an ad-bearing
 *     surface makes the publisher liable for what is on it (ADSENSE §2.4)
 */
export default function PublicReportScreen() {
  const t = useTheme()
  const [items, setItems] = useState<PublicReport[]>([])
  const [disclaimer, setDisclaimer] = useState(
    'यह उपयोगकर्ता द्वारा प्रकाशित सामग्री है, समाचार नहीं। Newsodaya इसकी पुष्टि नहीं करता।',
  )
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const [feed, config] = await Promise.all([
        api.getPublicReports({}),
        api.getConfig().catch(() => null),
      ])
      setItems(feed.data)
      if (config?.legal.ugcDisclaimer) setDisclaimer(config.legal.ugcDisclaimer)
    } catch {
      // Leave the list as-is rather than blanking it on a transient failure.
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load()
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
        keyExtractor={(r) => String(r.id)}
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
            <Text
              style={{
                color: t.color.fgSoft,
                fontSize: t.fontSize.sm,
                lineHeight: t.fontSize.sm * t.lineHeight.body,
                marginBottom: t.space[3],
              }}
            >
              अपने इलाके की समस्या फोटो के साथ पोस्ट करें। हर पोस्ट मॉडरेशन के बाद ही सार्वजनिक
              होती है और सात दिन तक दिखती है।
            </Text>
            <View
              style={{
                borderLeftWidth: 3,
                borderLeftColor: t.color.warn,
                backgroundColor: t.color.surface2,
                padding: t.space[3],
                borderRadius: t.radius.md,
              }}
            >
              <Text style={{ color: t.color.fgSoft, fontSize: t.fontSize.sm }}>{disclaimer}</Text>
            </View>
          </View>
        }
        renderItem={({ item }) => <ReportRow report={item} disclaimer={disclaimer} />}
        ListEmptyComponent={
          <Empty
            title="अभी कोई रिपोर्ट प्रकाशित नहीं हुई है"
            hint="पहली रिपोर्ट आप पोस्ट करें — मॉडरेशन के बाद यह सबको दिखेगी।"
          />
        }
      />
    </Screen>
  )
}

function ReportRow({ report, disclaimer }: { report: PublicReport; disclaimer: string }) {
  const t = useTheme()
  const photo = report.photos?.[0]?.thumb ?? report.photos?.[0]?.url
  const category = REPORT_CATEGORY_LABELS[report.category as ReportCategory] ?? report.category

  return (
    <View
      style={{
        flexDirection: 'row',
        gap: t.space[3],
        paddingVertical: t.space[4],
        borderBottomWidth: 1,
        borderBottomColor: t.color.border,
      }}
    >
      {photo ? (
        <Image
          source={{ uri: photo }}
          style={{ width: 82, height: 82, borderRadius: t.radius.md }}
          resizeMode="cover"
        />
      ) : (
        <View
          style={{
            width: 82,
            height: 82,
            borderRadius: t.radius.md,
            backgroundColor: t.color.surface2,
          }}
        />
      )}

      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Text style={{ color: t.color.dawn3, fontSize: t.fontSize.xs, fontWeight: '700' }}>
            {category}
          </Text>
          {report.city ? (
            <Text style={{ color: t.color.fgSoft, fontSize: t.fontSize.xs }}>
              · {report.city.name_hi ?? report.city.name_en}
            </Text>
          ) : null}
          {report.publishedAt ? (
            <Text style={{ color: t.color.fgSoft, fontSize: t.fontSize.xs }}>
              · {timeAgo(report.publishedAt)}
            </Text>
          ) : null}
        </View>

        <Text
          style={{
            marginTop: 2,
            color: t.color.fg,
            fontSize: t.fontSize.base,
            fontWeight: '700',
            lineHeight: t.fontSize.base * t.lineHeight.snug,
          }}
        >
          {report.title}
        </Text>
        <Text
          numberOfLines={3}
          style={{ marginTop: 2, color: t.color.fgSoft, fontSize: t.fontSize.sm }}
        >
          {report.description}
        </Text>

        <Text style={{ marginTop: 6, color: t.color.fgSoft, fontSize: t.fontSize.xs }}>
          मैं भी प्रभावित हूँ · {report.metooCount}
        </Text>

        {/* Required on the post itself, not just once at the top of the feed. */}
        <Text style={{ marginTop: 6, color: t.color.fgFaint, fontSize: 11 }}>{disclaimer}</Text>
      </View>
    </View>
  )
}
