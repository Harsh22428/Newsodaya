/**
 * Tables NestJS owns, in the `app` Postgres schema.
 *
 * Payload owns `payload` and migrates it itself. Drizzle must never touch it --
 * drizzle.config.ts sets schemaFilter: ['app'] to enforce that, without which
 * `drizzle-kit generate` introspects Payload's tables and emits DROP
 * statements for all of them.
 */
import { sql } from 'drizzle-orm'
import {
  bigserial,
  boolean,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core'

export const app = pgSchema('app')

/**
 * Readers. Deliberately separate from payload.cms_users (newsroom staff):
 * different auth, different lifecycle (readers can delete themselves under
 * Play Store rules), and wildly different row counts.
 */
export const appUser = app.table(
  'app_user',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    email: varchar('email', { length: 255 }).notNull(),
    /** E.164. Nullable now; becomes the primary identifier when OTP ships. */
    phone: varchar('phone', { length: 20 }),
    passwordHash: text('password_hash'),
    name: varchar('name', { length: 120 }).notNull(),
    photoUrl: text('photo_url'),
    cityId: integer('city_id'),
    languagePref: varchar('language_pref', { length: 5 }).notNull().default('hi'),
    isVerified: boolean('is_verified').notNull().default(false),
    /** DPDP Act 2023 wants provable consent, so both are captured server-side. */
    consentAcceptedAt: timestamp('consent_accepted_at', { withTimezone: true }),
    consentIp: varchar('consent_ip', { length: 64 }),
    dataSaver: boolean('data_saver').notNull().default(false),
    readerScale: real('reader_scale').notNull().default(1),
    notificationTopics: jsonb('notification_topics').$type<string[]>().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    /** Soft delete. A 30-day purge job removes the row for real. */
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    bannedAt: timestamp('banned_at', { withTimezone: true }),
    banReason: text('ban_reason'),
  },
  (t) => [
    // A deleted user's email must be reusable, but two live accounts must
    // never share one. Partial unique via raw SQL -- Drizzle has no builder for this.
    uniqueIndex('app_user_email_live_idx').on(t.email).where(sql`deleted_at IS NULL`),
    index('app_user_phone_idx').on(t.phone),
    index('app_user_city_idx').on(t.cityId),
  ],
)

/**
 * Opaque refresh tokens, stored hashed.
 *
 * Not a JWT: a JWT refresh token cannot be revoked, which makes a 30-day
 * lifetime unacceptable. `familyId` groups every token descended from one
 * login, so presenting an already-rotated token can revoke the whole chain --
 * that reuse detection is what makes the long lifetime safe.
 */
export const refreshToken = app.table(
  'refresh_token',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    userId: integer('user_id').notNull(),
    tokenHash: varchar('token_hash', { length: 64 }).notNull(),
    familyId: varchar('family_id', { length: 36 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    replacedBy: integer('replaced_by'),
    userAgent: text('user_agent'),
    ip: varchar('ip', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('refresh_token_hash_idx').on(t.tokenHash),
    index('refresh_token_user_idx').on(t.userId),
    index('refresh_token_family_idx').on(t.familyId),
  ],
)

/** Phase-3 surface, stubbed provider. Shape settled now so it does not churn. */
export const otpRequest = app.table(
  'otp_request',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    phone: varchar('phone', { length: 20 }).notNull(),
    codeHash: varchar('code_hash', { length: 64 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
    ip: varchar('ip', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('otp_request_phone_idx').on(t.phone)],
)

export const userBookmark = app.table(
  'user_bookmark',
  {
    userId: integer('user_id').notNull(),
    articleId: integer('article_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.articleId] }),
    index('user_bookmark_user_idx').on(t.userId, t.createdAt),
  ],
)

/**
 * Read/dwell events -- the interest profile behind the sketch's note about
 * tracking what a user reads.
 *
 * This is the only table here that grows fast: ~29M rows/year at 8k DAU. It
 * must be partitioned monthly with a 90-day drop policy, otherwise it becomes
 * the whole database. Aggregates live in user_interest.
 * See infra/docker/initdb/03-partitions.sql.
 */
export const userReadEvent = app.table(
  'user_read_event',
  {
    id: bigserial('id', { mode: 'number' }),
    userId: integer('user_id'),
    /** Anonymous readers still generate signal. */
    deviceId: varchar('device_id', { length: 64 }),
    entityType: varchar('entity_type', { length: 24 }).notNull(),
    entityId: integer('entity_id').notNull(),
    sectionId: integer('section_id'),
    cityId: integer('city_id'),
    dwellMs: integer('dwell_ms'),
    completed: boolean('completed').notNull().default(false),
    readAt: timestamp('read_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('user_read_event_user_idx').on(t.userId, t.readAt),
    index('user_read_event_entity_idx').on(t.entityType, t.entityId),
  ],
)

/** Derived from read events. Feeds the section_followed term in feed ranking. */
export const userInterest = app.table(
  'user_interest',
  {
    userId: integer('user_id').notNull(),
    kind: varchar('kind', { length: 12 }).notNull(),
    refId: integer('ref_id').notNull(),
    score: real('score').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.kind, t.refId] })],
)

/** FCM tokens + topic subscriptions (city_lucknow, section_crime, breaking). */
export const device = app.table(
  'device',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    userId: integer('user_id'),
    fcmToken: text('fcm_token').notNull(),
    platform: varchar('platform', { length: 12 }).notNull(),
    appVersion: varchar('app_version', { length: 20 }),
    cityId: integer('city_id'),
    topics: jsonb('topics').$type<string[]>().default([]),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('device_fcm_idx').on(t.fcmToken), index('device_user_idx').on(t.userId)],
)

/** "मैं भी प्रभावित हूँ". One per user per report; the count is denormalised. */
export const publicReportMetoo = app.table(
  'public_report_metoo',
  {
    reportId: integer('report_id').notNull(),
    userId: integer('user_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.reportId, t.userId] }),
    index('public_report_metoo_report_idx').on(t.reportId),
  ],
)

/**
 * Audit log. A legal necessity for UGC under IT Rules 2021, not a nice-to-have:
 * takedown orders require showing who posted what, from where, and who acted
 * on it.
 */
export const auditLog = app.table(
  'audit_log',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    actorType: varchar('actor_type', { length: 16 }).notNull(),
    actorId: varchar('actor_id', { length: 64 }),
    action: varchar('action', { length: 64 }).notNull(),
    entityType: varchar('entity_type', { length: 32 }).notNull(),
    entityId: varchar('entity_id', { length: 64 }),
    diff: jsonb('diff'),
    ip: varchar('ip', { length: 64 }),
    userAgent: text('user_agent'),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('audit_log_entity_idx').on(t.entityType, t.entityId),
    index('audit_log_at_idx').on(t.at),
  ],
)

/**
 * Browser web-push subscriptions. Separate from `device` (FCM tokens from the
 * app): a browser subscription is an endpoint plus two keys, belongs to no
 * account, and dies when the reader clears site data.
 */
export const pushSubscription = app.table(
  'push_subscription',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    endpoint: text('endpoint').notNull(),
    p256dh: varchar('p256dh', { length: 200 }).notNull(),
    auth: varchar('auth', { length: 100 }).notNull(),
    citySlug: varchar('city_slug', { length: 80 }),
    lang: varchar('lang', { length: 4 }).notNull().default('hi'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('push_subscription_endpoint_idx').on(t.endpoint)],
)

export const appSchema = {
  appUser,
  refreshToken,
  otpRequest,
  userBookmark,
  userReadEvent,
  userInterest,
  device,
  publicReportMetoo,
  auditLog,
  pushSubscription,
}
