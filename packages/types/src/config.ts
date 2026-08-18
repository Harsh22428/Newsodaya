import { z } from 'zod'
import { SectionRefSchema, TagRefSchema } from './common.js'

/**
 * /v1/config — everything the clients need to render chrome without a deploy.
 * Includes forceUpdate, because old app versions eventually have to be killed
 * (ARCHITECTURE.md §8).
 */
export const AppConfigSchema = z.object({
  sections: z.array(SectionRefSchema.extend({ isInBottomNav: z.boolean().default(false) })),
  trendingChips: z.array(TagRefSchema).default([]),
  ads: z.object({
    enabled: z.boolean().default(false),
    publisherId: z.string().nullable().optional(),
  }),
  legal: z.object({
    ugcDisclaimer: z.string(),
    grievanceOfficer: z
      .object({
        name: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
        phone: z.string().nullable().optional(),
        address: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
  }),
  app: z.object({
    minAppVersion: z.string().nullable().optional(),
    playStoreUrl: z.string().nullable().optional(),
    appStoreUrl: z.string().nullable().optional(),
  }),
})
export type AppConfig = z.infer<typeof AppConfigSchema>
