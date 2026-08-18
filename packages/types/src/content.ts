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
})
export type ArticleCard = z.infer<typeof ArticleCardSchema>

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
})
export type Article = z.infer<typeof ArticleSchema>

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
