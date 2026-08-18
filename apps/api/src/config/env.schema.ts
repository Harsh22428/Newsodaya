import { z } from 'zod'

/**
 * Boot-time env validation.
 *
 * The app refuses to start on a bad env rather than 500ing later on the first
 * request that needs the missing value. On Cloud Run that difference is the
 * difference between a failed deploy and a silently broken revision.
 */
export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(8080),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 chars'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 chars'),

  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),
  COOKIE_DOMAIN: z.string().optional(),
  PAYLOAD_URL: z.string().default('http://localhost:3001'),

  /**
   * Public Report submissions per hour, per IP.
   *
   * This is a cost control, not the abuse defence -- pre-moderation is, and
   * nothing reaches the public feed without a moderator approving it. The
   * limit counts REJECTED submissions too (the guard runs before validation),
   * so setting it near the honest-user floor locks out a first-time poster who
   * fumbles the form two or three times. 15 tolerates that while still capping
   * a script.
   */
  THROTTLE_UGC_PER_HOUR: z.coerce.number().int().min(1).default(15),
  RESEND_API_KEY: z.string().optional(),
})

export type Env = z.infer<typeof EnvSchema>

export const validateEnv = (raw: Record<string, unknown>): Env => {
  const parsed = EnvSchema.safeParse(raw)
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    throw new Error(`Invalid environment:\n${lines.join('\n')}`)
  }
  if (parsed.data.NODE_ENV === 'production') {
    for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'] as const) {
      if (parsed.data[key].includes('dev-') || parsed.data[key].includes('change-me')) {
        throw new Error(`${key} still holds a development placeholder in production.`)
      }
    }
  }
  return parsed.data
}
