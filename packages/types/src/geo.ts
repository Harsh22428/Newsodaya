import { z } from 'zod'

export const StateSchema = z.object({
  id: z.union([z.string(), z.number()]),
  slug: z.string(),
  name_hi: z.string().nullable().optional(),
  name_en: z.string().nullable().optional(),
  lgdCode: z.number().int().nullable().optional(),
  isUnionTerritory: z.boolean().default(false),
})
export type State = z.infer<typeof StateSchema>

export const DistrictSchema = StateSchema.omit({ isUnionTerritory: true }).extend({
  state: z.union([z.string(), z.number()]),
})
export type District = z.infer<typeof DistrictSchema>

export const CitySchema = StateSchema.omit({ isUnionTerritory: true }).extend({
  district: z.union([z.string(), z.number()]),
  state: z.union([z.string(), z.number()]),
  lat: z.number().nullable().optional(),
  lng: z.number().nullable().optional(),
  isPopular: z.boolean().default(false),
})
export type City = z.infer<typeof CitySchema>
