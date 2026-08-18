import { useEffect, useState } from 'react'
import { Linking, Pressable, ScrollView, Share, Text, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import type { Article, ArticleCard } from '@newsodaya/types'
import { api } from '@/lib/auth'
import { useTheme } from '@/theme'
import { AdSlotView, ArticleCardView, Card16x9, Empty, Loading, Screen } from '@/components'
import { formatDate } from '@/lib/format'

const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://newsodaya.com'

/** Minimal Lexical node shape -- only what the renderer below reads. */
interface LexNode {
  type: string
  tag?: string
  text?: string
  format?: number | string
  children?: LexNode[]
  fields?: { url?: string }
}

export default function ArticleScreen() {
  const t = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const [article, setArticle] = useState<Article | null>(null)
  const [related, setRelated] = useState<ArticleCard[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    api
      .getArticle(id, 'hi')
      .then((a) => {
        if (cancelled) return
        setArticle(a)
        return api.getRelated(a.id).then((r) => {
          if (!cancelled) setRelated(r)
        })
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    )
  }

  if (failed || !article) {
    return (
      <Screen>
        <Empty title="यह खबर उपलब्ध नहीं है" hint="हो सकता है इसे हटा दिया गया हो।" />
      </Screen>
    )
  }

  const url = `${SITE_URL}${article.href}`

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: t.space[4], paddingBottom: t.space[10] }}>
        {article.section ? (
          <Text
            style={{
              color: t.color.dawn3,
              fontSize: t.fontSize.xs,
              fontWeight: '700',
              letterSpacing: 1,
            }}
          >
            {article.section.name_hi.toUpperCase()}
          </Text>
        ) : null}

        <Text
          style={{
            marginTop: t.space[2],
            color: t.color.fg,
            fontSize: t.fontSize['3xl'],
            lineHeight: t.fontSize['3xl'] * t.lineHeight.tight,
            fontWeight: '700',
          }}
        >
          {article.title}
        </Text>

        {article.standfirst ? (
          <Text
            style={{
              marginTop: t.space[2],
              color: t.color.fgSoft,
              fontSize: t.fontSize.lg,
              lineHeight: t.fontSize.lg * t.lineHeight.body,
            }}
          >
            {article.standfirst}
          </Text>
        ) : null}

        <View
          style={{
            marginTop: t.space[4],
            paddingVertical: t.space[3],
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: t.color.border,
          }}
        >
          {article.author ? (
            <Text style={{ color: t.color.fg, fontWeight: '600' }}>
              {article.author.displayName}
              {article.author.designation ? (
                <Text style={{ color: t.color.fgSoft, fontWeight: '400' }}>
                  {' '}
                  · {article.author.designation}
                </Text>
              ) : null}
            </Text>
          ) : null}
          <Text style={{ color: t.color.fgSoft, fontSize: t.fontSize.sm, marginTop: 2 }}>
            {formatDate(article.publishedAt)}
          </Text>
        </View>

        {/* WhatsApp first and widest: it is the single most important share
            surface in this market (PRD §6.3). */}
        <View style={{ flexDirection: 'row', gap: t.space[2], marginVertical: t.space[4] }}>
          <Pressable
            onPress={() =>
              Linking.openURL(
                `whatsapp://send?text=${encodeURIComponent(`${article.title}\n${url}`)}`,
              ).catch(() => Share.share({ message: `${article.title}\n${url}` }))
            }
            style={{
              flex: 1,
              backgroundColor: t.color.whatsapp,
              paddingVertical: t.space[3],
              borderRadius: t.radius.md,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#073b21', fontWeight: '700' }}>WhatsApp पर भेजें</Text>
          </Pressable>
          <Pressable
            onPress={() => Share.share({ message: `${article.title}\n${url}` })}
            style={{
              paddingHorizontal: t.space[4],
              paddingVertical: t.space[3],
              borderRadius: t.radius.md,
              borderWidth: 1,
              borderColor: t.color.border,
            }}
          >
            <Text style={{ color: t.color.fg, fontWeight: '600' }}>शेयर</Text>
          </Pressable>
        </View>

        {article.heroImage ? <Card16x9 image={article.heroImage} priority /> : null}

        <RichTextView content={article.body} />

        <AdSlotView height={280} />

        {related.length > 0 ? (
          <View style={{ marginTop: t.space[6] }}>
            <Text
              style={{
                color: t.color.fg,
                fontSize: t.fontSize.xl,
                fontWeight: '700',
                borderBottomWidth: 2,
                borderBottomColor: t.color.fg,
                paddingBottom: 6,
              }}
            >
              संबंधित खबरें
            </Text>
            {related.map((r) => (
              <ArticleCardView key={r.id} article={r} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  )
}

/**
 * Renders Payload's Lexical JSON to native views.
 *
 * Deliberately small: paragraphs, headings, quotes and lists cover essentially
 * every article a newsroom writes. Unknown node types fall through to their
 * children so a new editor feature degrades to plain text rather than
 * vanishing from the article silently.
 */
function RichTextView({ content }: { content: unknown }) {
  const t = useTheme()
  const root = (content as { root?: LexNode })?.root
  if (!root?.children?.length) return null

  const flatten = (node: LexNode): string =>
    node.text ?? (node.children ?? []).map(flatten).join('')

  return (
    <View style={{ marginTop: t.space[5] }}>
      {root.children.map((node, i) => {
        const text = flatten(node)
        if (!text.trim()) return null

        if (node.type === 'heading') {
          return (
            <Text
              key={i}
              style={{
                color: t.color.fg,
                fontSize: t.fontSize.xl,
                lineHeight: t.fontSize.xl * t.lineHeight.snug,
                fontWeight: '700',
                marginTop: t.space[5],
                marginBottom: t.space[2],
              }}
            >
              {text}
            </Text>
          )
        }

        if (node.type === 'quote') {
          return (
            <Text
              key={i}
              style={{
                color: t.color.fgSoft,
                fontSize: t.fontSize.lg,
                lineHeight: t.fontSize.lg * t.lineHeight.body,
                borderLeftWidth: 3,
                borderLeftColor: t.color.dawn2,
                paddingLeft: t.space[3],
                marginVertical: t.space[3],
              }}
            >
              {text}
            </Text>
          )
        }

        return (
          <Text
            key={i}
            style={{
              color: t.color.fg,
              // 18px / 1.65 — the Devanagari floor. Anything tighter and the
              // shirorekha collides with the matras on the line above.
              fontSize: t.fontSize.lg,
              lineHeight: t.fontSize.lg * t.lineHeight.body,
              marginBottom: t.space[4],
            }}
          >
            {text}
          </Text>
        )
      })}
    </View>
  )
}
