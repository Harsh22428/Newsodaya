import { z } from 'zod'
import {
  AuthorRefSchema,
  CityRefSchema,
  CursorQuerySchema,
  ImageVariantsSchema,
  LanguageSchema,
  SectionRefSchema,
  TagRefSchema,
} from './common.js'

/**
 * How a story is told. `standard` is text and a photo; the others add a
 * timeline, a gallery or a player, and each has its own listing.
 */
export const ArticleFormatSchema = z.enum(['standard', 'live', 'photo', 'video'])
export type ArticleFormat = z.infer<typeof ArticleFormatSchema>

/** Card-shaped article, what feeds return. Never carries the body. */
export const ArticleCardSchema = z.object({
  id: z.union([z.string(), z.number()]),
  slug: z.string(),
  /** Canonical path, e.g. /crime/gonda-loot-kand-48213 */
  href: z.string(),
  title: z.string(),
  standfirst: z.string().nullable().optional(),
  heroImage: ImageVariantsSchema.nullable().optional(),
  section: SectionRefSchema.nullable().optional(),
  city: CityRefSchema.nullable().optional(),
  author: AuthorRefSchema.nullable().optional(),
  publishedAt: z.string(),
  isBreaking: z.boolean().default(false),
  isEditorPick: z.boolean().default(false),
  language: LanguageSchema,
  format: ArticleFormatSchema.default('standard'),
  /** As printed on a video thumbnail, e.g. "2:14". */
  videoDuration: z.string().nullable().optional(),
})
export type ArticleCard = z.infer<typeof ArticleCardSchema>

export const LiveUpdateSchema = z.object({
  id: z.string(),
  at: z.string(),
  title: z.string().nullable().optional(),
  text: z.string(),
})
export type LiveUpdate = z.infer<typeof LiveUpdateSchema>

export const GalleryItemSchema = z.object({
  image: ImageVariantsSchema,
  caption: z.string().nullable().optional(),
})
export type GalleryItem = z.infer<typeof GalleryItemSchema>

export const ArticleSchema = ArticleCardSchema.extend({
  /** Lexical rich-text JSON. Rendered server-side. */
  body: z.unknown(),
  tags: z.array(TagRefSchema).default([]),
  updatedAt: z.string().nullable().optional(),
  seoTitle: z.string().nullable().optional(),
  seoDescription: z.string().nullable().optional(),
  canonicalUrl: z.string().nullable().optional(),
  /** The same story in the other language, for the 🌐 toggle and hreflang. */
  translation: z
    .object({ id: z.union([z.string(), z.number()]), href: z.string(), language: LanguageSchema })
    .nullable()
    .optional(),
  viewCount: z.number().int().default(0),
  /** "मुख्य बातें". Empty until an editor has approved them. */
  highlights: z.array(z.string()).default([]),
  /** Newest first. Only for format `live`. */
  liveUpdates: z.array(LiveUpdateSchema).default([]),
  /** Only for format `photo`. */
  gallery: z.array(GalleryItemSchema).default([]),
  /** Only for format `video`. A YouTube link or a direct file URL. */
  videoUrl: z.string().nullable().optional(),
})
export type Article = z.infer<typeof ArticleSchema>

/** वेब स्टोरी: a tap-through run of full-screen slides. */
export const WebStoryCardSchema = z.object({
  id: z.union([z.string(), z.number()]),
  slug: z.string(),
  title: z.string(),
  cover: ImageVariantsSchema.nullable().optional(),
  slideCount: z.number().int().default(0),
  publishedAt: z.string(),
})
export type WebStoryCard = z.infer<typeof WebStoryCardSchema>

export const WebStorySchema = WebStoryCardSchema.extend({
  slides: z.array(
    z.object({
      image: ImageVariantsSchema,
      heading: z.string().nullable().optional(),
      caption: z.string().nullable().optional(),
    }),
  ),
})
export type WebStory = z.infer<typeof WebStorySchema>

/** आज का क्विज़. The answer travels with the question; it is not an exam. */
export const QuizSchema = z.object({
  id: z.union([z.string(), z.number()]),
  question: z.string(),
  options: z.array(z.string()),
  answerIndex: z.number().int(),
  explanation: z.string().nullable().optional(),
  date: z.string(),
})
export type Quiz = z.infer<typeof QuizSchema>

/** आज का कार्टून. The newest one is what the rail shows. */
export const CartoonSchema = z.object({
  id: z.union([z.string(), z.number()]),
  title: z.string(),
  caption: z.string().nullable().optional(),
  image: ImageVariantsSchema,
  date: z.string(),
})
export type Cartoon = z.infer<typeof CartoonSchema>

export const WeatherSchema = z.object({
  city: z.string(),
  tempC: z.number(),
  minC: z.number().nullable().optional(),
  maxC: z.number().nullable().optional(),
  /** WMO weather code, mapped to a Hindi label by the client. */
  code: z.number().int(),
})
export type Weather = z.infer<typeof WeatherSchema>

/** One line in the red breaking box. Exactly 6 render (PRD §6.2). */
export const BreakingLineSchema = z.object({
  id: z.union([z.string(), z.number()]),
  href: z.string(),
  title: z.string(),
  publishedAt: z.string(),
})
export type BreakingLine = z.infer<typeof BreakingLineSchema>

/** शॉर्ट खबरें. No slug, no per-item page -- see ADSENSE §2.2. */
export const ShortNewsItemSchema = z.object({
  id: z.union([z.string(), z.number()]),
  text: z.string(),
  image: ImageVariantsSchema.nullable().optional(),
  videoUrl: z.string().nullable().optional(),
  section: SectionRefSchema.nullable().optional(),
  city: CityRefSchema.nullable().optional(),
  isEditorial: z.boolean().default(false),
  publishedAt: z.string(),
  language: LanguageSchema,
})
export type ShortNewsItem = z.infer<typeof ShortNewsItemSchema>

export const HomeFeedQuerySchema = CursorQuerySchema.extend({
  city: z.string().optional(),
  lang: LanguageSchema.default('hi'),
})
export type HomeFeedQuery = z.infer<typeof HomeFeedQuerySchema>

export const SectionFeedQuerySchema = HomeFeedQuerySchema
export type SectionFeedQuery = z.infer<typeof SectionFeedQuerySchema>

export const ShortNewsQuerySchema = CursorQuerySchema.extend({
  /** YYYY-MM-DD, for /short-news/<date>/ */
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')
    .optional(),
  city: z.string().optional(),
  lang: LanguageSchema.default('hi'),
})
export type ShortNewsQuery = z.infer<typeof ShortNewsQuerySchema>

export const SearchQuerySchema = CursorQuerySchema.extend({
  q: z.string().min(2, 'कम से कम दो अक्षर लिखें'),
  city: z.string().optional(),
  lang: LanguageSchema.default('hi'),
})
export type SearchQuery = z.infer<typeof SearchQuerySchema>

export const ZODIAC_SIGNS = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
] as const

export const ZodiacSignSchema = z.enum(ZODIAC_SIGNS)
export type ZodiacSign = z.infer<typeof ZodiacSignSchema>

export const HOROSCOPE_DAYS_AHEAD = 7

/** Add calendar days to an ISO date without applying the runtime's time zone. */
export function horoscopeDateAfter(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export const HoroscopeSchema = z.object({
  sign: ZodiacSignSchema,
  date: z.string(),
  language: LanguageSchema,
  text: z.string(),
  love: z.string().nullable().optional(),
  career: z.string().nullable().optional(),
  health: z.string().nullable().optional(),
  luckyColor: z.string().nullable().optional(),
  luckyNumber: z.string().nullable().optional(),
  direction: z.string().nullable().optional(),
})
export type Horoscope = z.infer<typeof HoroscopeSchema>
