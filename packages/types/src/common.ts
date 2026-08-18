import { z } from 'zod'

/** hi is the default everywhere; en is the mirror (PRD §5.2). */
export const LanguageSchema = z.enum(['hi', 'en'])
export type Language = z.infer<typeof LanguageSchema>

/**
 * Cursor pagination, never offset.
 *
 * A news feed shifts constantly -- by the time a reader hits page 2, offset
 * pagination has already duplicated or skipped rows because new articles
 * landed at the top (ARCHITECTURE.md §5).
 */
export const CursorQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})
export type CursorQuery = z.infer<typeof CursorQuerySchema>

export const PageMetaSchema = z.object({
  nextCursor: z.string().nullable().default(null),
  count: z.number().int().optional(),
})
export type PageMeta = z.infer<typeof PageMetaSchema>

/** Every successful response is { data, meta }. */
export const envelope = <T extends z.ZodType>(data: T) =>
  z.object({ data, meta: PageMetaSchema.partial().optional() })

export const listEnvelope = <T extends z.ZodType>(item: T) =>
  z.object({ data: z.array(item), meta: PageMetaSchema })

/** RFC 7807 problem+json. Every error response uses this shape. */
export const ProblemSchema = z.object({
  type: z.string().default('about:blank'),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
  instance: z.string().optional(),
  errors: z.record(z.string(), z.array(z.string())).optional(),
})
export type Problem = z.infer<typeof ProblemSchema>

export const ImageVariantsSchema = z.object({
  url: z.string(),
  alt: z.string(),
  credit: z.string().optional(),
  width: z.number().int().optional(),
  height: z.number().int().optional(),
  /** Discover wants all three ratios at >=1200px (ARCHITECTURE.md §6). */
  og: z.string().optional(),
  w16x9: z.string().optional(),
  w4x3: z.string().optional(),
  w1x1: z.string().optional(),
  card: z.string().optional(),
  thumb: z.string().optional(),
})
export type ImageVariants = z.infer<typeof ImageVariantsSchema>

export const SectionRefSchema = z.object({
  id: z.union([z.string(), z.number()]),
  slug: z.string(),
  name_hi: z.string(),
  name_en: z.string().nullable().optional(),
})
export type SectionRef = z.infer<typeof SectionRefSchema>

export const CityRefSchema = z.object({
  id: z.union([z.string(), z.number()]),
  slug: z.string(),
  name_hi: z.string().nullable().optional(),
  name_en: z.string().nullable().optional(),
})
export type CityRef = z.infer<typeof CityRefSchema>

export const AuthorRefSchema = z.object({
  id: z.union([z.string(), z.number()]),
  slug: z.string(),
  displayName: z.string(),
  designation: z.string().nullable().optional(),
  photo: z.string().nullable().optional(),
})
export type AuthorRef = z.infer<typeof AuthorRefSchema>

export const TagRefSchema = z.object({
  id: z.union([z.string(), z.number()]),
  slug: z.string(),
  name_hi: z.string(),
  name_en: z.string().nullable().optional(),
})
export type TagRef = z.infer<typeof TagRefSchema>
