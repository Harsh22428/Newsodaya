import { z } from 'zod'
import { CityRefSchema, CursorQuerySchema, ImageVariantsSchema } from './common.js'

export const REPORT_CATEGORIES = ['road', 'water', 'electricity', 'sanitation', 'other'] as const
export const ReportCategorySchema = z.enum(REPORT_CATEGORIES)
export type ReportCategory = z.infer<typeof ReportCategorySchema>

/** Hindi labels live with the schema so web and app cannot drift apart. */
export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  road: 'सड़क',
  water: 'पानी',
  electricity: 'बिजली',
  sanitation: 'सफाई',
  other: 'अन्य',
}

export const ReportStatusSchema = z.enum(['pending', 'approved', 'rejected', 'archived'])
export type ReportStatus = z.infer<typeof ReportStatusSchema>

/**
 * Submission body.
 *
 * Only registered users may post (PRD §6.5) -- the route is authenticated, so
 * identity is taken from the token, never from the body. The IP and device are
 * captured server-side for the audit log that IT Rules 2021 requires.
 */
export const CreatePublicReportBodySchema = z.object({
  title: z.string().trim().min(6, 'शीर्षक कम से कम 6 अक्षर का हो').max(160),
  description: z.string().trim().min(20, 'समस्या विस्तार से लिखें').max(500),
  category: ReportCategorySchema,
  /** Media ids from a prior upload. 1-4 photos. */
  photoIds: z
    .array(z.union([z.string(), z.number()]))
    .min(1, 'कम से कम एक फोटो लगाएँ')
    .max(4, 'अधिकतम चार फोटो'),
  cityId: z.union([z.string(), z.number()]),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
})
export type CreatePublicReportBody = z.infer<typeof CreatePublicReportBodySchema>

export const PublicReportSchema = z.object({
  id: z.union([z.string(), z.number()]),
  title: z.string(),
  description: z.string(),
  category: ReportCategorySchema,
  photos: z.array(ImageVariantsSchema).default([]),
  city: CityRefSchema.nullable().optional(),
  status: ReportStatusSchema,
  publishedAt: z.string().nullable().optional(),
  /** Auto-archives 7 days after approval unless an admin pins it. */
  expiresAt: z.string().nullable().optional(),
  viewCount: z.number().int().default(0),
  metooCount: z.number().int().default(0),
  /** Whether the requesting user has already tapped मैं भी प्रभावित हूँ. */
  hasMetoo: z.boolean().default(false),
  reporterName: z.string().nullable().optional(),
})
export type PublicReport = z.infer<typeof PublicReportSchema>

export const PublicReportQuerySchema = CursorQuerySchema.extend({
  city: z.string().optional(),
  category: ReportCategorySchema.optional(),
})
export type PublicReportQuery = z.infer<typeof PublicReportQuerySchema>

export const ABUSE_REASONS = [
  'defamation',
  'communal',
  'obscene',
  'misinformation',
  'privacy',
  'copyright',
  'other',
] as const

export const AbuseReasonSchema = z.enum(ABUSE_REASONS)

export const ABUSE_REASON_LABELS: Record<z.infer<typeof AbuseReasonSchema>, string> = {
  defamation: 'मानहानि',
  communal: 'सांप्रदायिक / भड़काऊ',
  obscene: 'अश्लील',
  misinformation: 'फ़र्ज़ी सूचना',
  privacy: 'निजता का उल्लंघन',
  copyright: 'कॉपीराइट',
  other: 'अन्य',
}

/** Must be reachable from every UGC post. Not optional under IT Rules 2021. */
export const CreateAbuseReportBodySchema = z.object({
  entityType: z.enum(['public-report', 'article', 'short-news']),
  entityId: z.union([z.string(), z.number()]),
  reason: AbuseReasonSchema,
  note: z.string().max(1000).optional(),
  reporterContact: z.string().max(160).optional(),
})
export type CreateAbuseReportBody = z.infer<typeof CreateAbuseReportBodySchema>
