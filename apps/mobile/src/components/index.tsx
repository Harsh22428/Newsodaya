import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { Link } from 'expo-router'
import type { ArticleCard as Card, ShortNewsItem } from '@newsodaya/types'
import { useTheme } from '@/theme'
import { formatTime, timeAgo } from '@/lib/format'

/**
 * Shared UI, mirroring the web components so the two clients stay recognisably
 * one product. Styles are built per-render from the theme rather than
 * StyleSheet.create'd at module scope, because the palette flips with the OS
 * appearance setting and a frozen stylesheet would not follow it.
 */

export function Card16x9({ image, priority }: { image?: Card['heroImage']; priority?: boolean }) {
  const t = useTheme()
  const src = image?.w16x9 ?? image?.card ?? image?.url

  // The placeholder holds the same 16:9 box as a real image would, so a card
  // does not resize when the photo lands -- the same reason ad slots reserve
  // height on the web.
  if (!src) {
    return <View style={{ aspectRatio: 16 / 9, borderRadius: t.radius.md, backgroundColor: t.color.surface2 }} />
  }

  return (
    <Image
      source={{ uri: src }}
      style={{ aspectRatio: 16 / 9, width: '100%', borderRadius: t.radius.md }}
      resizeMode="cover"
      accessibilityLabel={image?.alt ?? ''}
      // fadeDuration 0 on the lead image: a fade reads as jank on a cold feed.
      fadeDuration={priority ? 0 : 200}
    />
  )
}

export function ArticleCardView({ article, lead = false }: { article: Card; lead?: boolean }) {
  const t = useTheme()

  return (
    <Link href={`/article/${article.id}`} asChild>
      <Pressable
        style={({ pressed }) => [
          { paddingVertical: t.space[4], opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <Card16x9 image={article.heroImage} priority={lead} />

        <Text
          style={{
            marginTop: t.space[2],
            color: t.color.fg,
            fontSize: lead ? t.fontSize['2xl'] : t.fontSize.lg,
            lineHeight: (lead ? t.fontSize['2xl'] : t.fontSize.lg) * t.lineHeight.snug,
            fontWeight: '700',
          }}
        >
          {article.title}
        </Text>

        {lead && article.standfirst ? (
          <Text
            numberOfLines={2}
            style={{
              marginTop: t.space[1],
              color: t.color.fgSoft,
              fontSize: t.fontSize.base,
              lineHeight: t.fontSize.base * t.lineHeight.body,
            }}
          >
            {article.standfirst}
          </Text>
        ) : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: t.space[2] }}>
          {article.section ? (
            <Text style={{ color: t.color.dawn3, fontSize: t.fontSize.xs, fontWeight: '700' }}>
              {article.section.name_hi}
            </Text>
          ) : null}
          {article.city ? (
            <Text style={{ color: t.color.fgSoft, fontSize: t.fontSize.xs }}>
              · {article.city.name_hi ?? article.city.name_en}
            </Text>
          ) : null}
          <Text style={{ color: t.color.fgSoft, fontSize: t.fontSize.xs }}>
            · {timeAgo(article.publishedAt)}
          </Text>
        </View>
      </Pressable>
    </Link>
  )
}

export function FlashRow({ item }: { item: ShortNewsItem }) {
  const t = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: t.space[3],
        paddingVertical: t.space[3],
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: t.color.border,
      }}
    >
      <Text
        style={{
          minWidth: 74,
          color: t.color.dawn3,
          fontSize: t.fontSize.sm,
          fontVariant: ['tabular-nums'],
        }}
      >
        {formatTime(item.publishedAt)}
      </Text>
      <View style={{ flex: 1 }}>
        {item.isEditorial ? (
          <Text
            style={{
              alignSelf: 'flex-start',
              marginBottom: 4,
              backgroundColor: t.color.indigo,
              color: '#fff',
              fontSize: 10,
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: t.radius.xs,
              overflow: 'hidden',
            }}
          >
            संपादकीय
          </Text>
        ) : null}
        <Text
          style={{
            color: t.color.fg,
            fontSize: t.fontSize.base,
            lineHeight: t.fontSize.base * t.lineHeight.body,
          }}
        >
          {item.text}
        </Text>
      </View>
    </View>
  )
}

/**
 * Ad placeholder.
 *
 * The height rule from the web applies identically here: the box occupies its
 * full height whether or not an ad ever fills it. AdMob banners land in Phase 4
 * (PRD §10) -- and explicitly no interstitials on article open, which destroys
 * retention.
 */
export function AdSlotView({ height = 250 }: { height?: number }) {
  const t = useTheme()
  return (
    <View
      style={{
        height,
        marginVertical: t.space[4],
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: t.color.border,
        borderRadius: t.radius.md,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: t.color.fgFaint, fontSize: t.fontSize.xs, letterSpacing: 1 }}>
        विज्ञापन
      </Text>
    </View>
  )
}

export function Loading() {
  const t = useTheme()
  return (
    <View style={{ padding: t.space[10], alignItems: 'center' }}>
      <ActivityIndicator color={t.color.dawn3} />
    </View>
  )
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  const t = useTheme()
  return (
    <View style={{ padding: t.space[10], alignItems: 'center' }}>
      <Text style={{ color: t.color.fg, fontSize: t.fontSize.lg, fontWeight: '700', textAlign: 'center' }}>
        {title}
      </Text>
      {hint ? (
        <Text
          style={{
            marginTop: t.space[2],
            color: t.color.fgSoft,
            fontSize: t.fontSize.sm,
            textAlign: 'center',
          }}
        >
          {hint}
        </Text>
      ) : null}
    </View>
  )
}

export function Screen({ children }: { children: React.ReactNode }) {
  const t = useTheme()
  return <View style={{ flex: 1, backgroundColor: t.color.bg }}>{children}</View>
}
