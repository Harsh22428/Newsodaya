import { z } from 'zod'
import { LanguageSchema } from './common.js'

/**
 * Indian mobile numbers. Stored E.164 (+91XXXXXXXXXX); accepted with or
 * without the country code because that is how people type them.
 */
export const PhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ''))
  .refine((v) => /^(\+91)?[6-9]\d{9}$/.test(v), 'मान्य मोबाइल नंबर डालें')
  .transform((v) => (v.startsWith('+91') ? v : `+91${v}`))

export const PasswordSchema = z
  .string()
  .min(8, 'पासवर्ड कम से कम 8 अक्षर का होना चाहिए')
  .max(128)

export const RegisterBodySchema = z.object({
  name: z.string().trim().min(2, 'नाम डालें').max(80),
  email: z.email('मान्य ईमेल डालें').toLowerCase(),
  phone: PhoneSchema.optional(),
  password: PasswordSchema,
  cityId: z.union([z.string(), z.number()]).optional(),
  language: LanguageSchema.default('hi'),
  /**
   * The sketch's consent checkbox. Required, and the acceptance timestamp and
   * IP are stored server-side -- DPDP Act 2023 wants provable consent, and a
   * client-supplied timestamp proves nothing.
   */
  consentAccepted: z.literal(true, {
    error: 'नियम व शर्तों से सहमत होना आवश्यक है',
  }),
})
export type RegisterBody = z.infer<typeof RegisterBodySchema>

export const LoginBodySchema = z.object({
  email: z.email('मान्य ईमेल डालें').toLowerCase(),
  password: z.string().min(1, 'पासवर्ड डालें'),
})
export type LoginBody = z.infer<typeof LoginBodySchema>

/** Phase-3 surface. Wired now, provider stubbed, so the shape does not churn. */
export const OtpRequestBodySchema = z.object({ phone: PhoneSchema })
export const OtpVerifyBodySchema = z.object({
  phone: PhoneSchema,
  code: z.string().regex(/^\d{6}$/, '6 अंकों का कोड डालें'),
})
export type OtpRequestBody = z.infer<typeof OtpRequestBodySchema>
export type OtpVerifyBody = z.infer<typeof OtpVerifyBodySchema>

export const RefreshBodySchema = z.object({
  /** App sends it in the body; web sends it in an httpOnly cookie. */
  refreshToken: z.string().optional(),
})

export const AuthUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable().optional(),
  photoUrl: z.string().nullable().optional(),
  cityId: z.union([z.string(), z.number()]).nullable().optional(),
  language: LanguageSchema,
  isVerified: z.boolean().default(false),
  createdAt: z.string(),
})
export type AuthUser = z.infer<typeof AuthUserSchema>

export const AuthTokensSchema = z.object({
  accessToken: z.string(),
  /** Omitted for web clients -- it lives in an httpOnly cookie instead. */
  refreshToken: z.string().optional(),
  expiresIn: z.number().int(),
})

export const AuthResponseSchema = z.object({
  user: AuthUserSchema,
  tokens: AuthTokensSchema,
})
export type AuthResponse = z.infer<typeof AuthResponseSchema>

export const UpdateMeBodySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: PhoneSchema.optional(),
  cityId: z.union([z.string(), z.number()]).nullable().optional(),
  photoUrl: z.string().nullable().optional(),
})
export type UpdateMeBody = z.infer<typeof UpdateMeBodySchema>

export const PreferencesSchema = z.object({
  language: LanguageSchema.optional(),
  cityId: z.union([z.string(), z.number()]).nullable().optional(),
  /** FCM topics: breaking, city_<slug>, section_<slug> */
  notificationTopics: z.array(z.string()).optional(),
  dataSaver: z.boolean().optional(),
  /** Reader font-size control (A− A A+), persisted across devices. */
  readerScale: z.number().min(0.875).max(1.5).optional(),
})
export type Preferences = z.infer<typeof PreferencesSchema>
