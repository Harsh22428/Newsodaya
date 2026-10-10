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
  /** Follow links. A client shows a button only for the ones present. */
  social: z
    .object({
      whatsappChannelUrl: z.string().nullable().optional(),
      googleNewsUrl: z.string().nullable().optional(),
      facebookUrl: z.string().nullable().optional(),
      xUrl: z.string().nullable().optional(),
      instagramUrl: z.string().nullable().optional(),
      youtubeUrl: z.string().nullable().optional(),
    })
    .optional(),
  /** The desk-entered daily rates. Null when nothing recent has been entered. */
  rates: z
    .object({
      asOf: z.string(),
      city: z.string().nullable().optional(),
      gold: z.number().nullable().optional(),
      silver: z.number().nullable().optional(),
      petrol: z.number().nullable().optional(),
      diesel: z.number().nullable().optional(),
      mandi: z
        .array(
          z.object({ crop: z.string(), market: z.string().nullable().optional(), price: z.number() }),
        )
        .default([]),
    })
    .nullable()
    .optional(),
  /** The counting-day results board. Null unless switched on. */
  election: z
    .object({
      title: z.string(),
      totalSeats: z.number().nullable().optional(),
      majority: z.number().nullable().optional(),
      note: z.string().nullable().optional(),
      link: z.string().nullable().optional(),
      parties: z.array(
        z.object({
          name: z.string(),
          won: z.number(),
          leading: z.number(),
          color: z.string().nullable().optional(),
        }),
      ),
    })
    .nullable()
    .optional(),
})
export type AppConfig = z.infer<typeof AppConfigSchema>
