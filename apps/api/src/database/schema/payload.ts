/**
 * Read-models for Payload-owned tables.
 *
 * These are hand-written to match the columns Payload generates. They exist so
 * NestJS can query articles, sections and geo with Drizzle instead of going
 * over HTTP to the CMS on every feed request.
 *
 * THEY WILL DRIFT. Adding a field to a Payload collection changes the real
 * table and nothing here. The guard is the schema-drift test
 * (src/database/schema-drift.spec.ts), which SELECTs every column named below
 * and fails CI when one disappears. That is cheaper than generating these and
 * more honest than assuming they stay correct.
 *
 * Everything here is read-only except the narrow writes the Postgres grants
 * allow: articles.view_count, and inserts into public_reports.
 */
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  numeric,
  pgSchema,
  serial,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core'

export const payload = pgSchema('payload')

export const articles = payload.table('articles', {
  id: serial('id').primaryKey(),
  title: varchar('title'),
  slug: varchar('slug'),
  standfirst: varchar('standfirst'),
  heroImageId: integer('hero_image_id'),
  sectionId: integer('section_id'),
  authorId: integer('author_id'),
  stateId: integer('state_id'),
  districtId: integer('district_id'),
  cityId: integer('city_id'),
  language: varchar('language'),
  translationOfId: integer('translation_of_id'),
  isBreaking: boolean('is_breaking'),
  isEditorPick: boolean('is_editor_pick'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  viewCount: numeric('view_count'),
  seoTitle: varchar('seo_title'),
  seoDescription: varchar('seo_description'),
  canonicalUrl: varchar('canonical_url'),
  createdById: integer('created_by_id'),
  /** Lexical rich-text. jsonb, so the driver hands back a parsed object. */
  body: jsonb('body'),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }),
  /** Payload's draft/published flag. Only ever 'published' for public reads. */
  status: varchar('_status'),
  /** One point per line. Public only when highlightsApproved is true. */
  highlights: varchar('highlights'),
  highlightsApproved: boolean('highlights_approved'),
  /** A Postgres enum in the database; read as text here. */
  format: varchar('format'),
  videoUrl: varchar('video_url'),
  videoDuration: varchar('video_duration'),
})

/** Payload array-field tables: `_parent_id` is the article, `_order` the row. */
export const articlesLiveUpdates = payload.table('articles_live_updates', {
  id: varchar('id').primaryKey(),
  order: integer('_order'),
  parentId: integer('_parent_id'),
  at: timestamp('at', { withTimezone: true }),
  title: varchar('title'),
  text: varchar('text'),
})

export const articlesGallery = payload.table('articles_gallery', {
  id: varchar('id').primaryKey(),
  order: integer('_order'),
  parentId: integer('_parent_id'),
  imageId: integer('image_id'),
  caption: varchar('caption'),
})

export const webStories = payload.table('web_stories', {
  id: serial('id').primaryKey(),
  title: varchar('title'),
  slug: varchar('slug'),
  coverId: integer('cover_id'),
  language: varchar('language'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
})

export const webStoriesSlides = payload.table('web_stories_slides', {
  id: varchar('id').primaryKey(),
  order: integer('_order'),
  parentId: integer('_parent_id'),
  imageId: integer('image_id'),
  heading: varchar('heading'),
  caption: varchar('caption'),
})

export const quizzes = payload.table('quizzes', {
  id: serial('id').primaryKey(),
  question: varchar('question'),
  answerIndex: numeric('answer_index'),
  explanation: varchar('explanation'),
  date: timestamp('date', { withTimezone: true }),
  language: varchar('language'),
})

export const quizzesOptions = payload.table('quizzes_options', {
  id: varchar('id').primaryKey(),
  order: integer('_order'),
  parentId: integer('_parent_id'),
  text: varchar('text'),
})

export const cartoons = payload.table('cartoons', {
  id: serial('id').primaryKey(),
  title: varchar('title'),
  imageId: integer('image_id'),
  caption: varchar('caption'),
  date: timestamp('date', { withTimezone: true }),
  language: varchar('language'),
})

export const shortNews = payload.table('short_news', {
  id: serial('id').primaryKey(),
  text: varchar('text'),
  imageId: integer('image_id'),
  videoId: integer('video_id'),
  sectionId: integer('section_id'),
  authorId: integer('author_id'),
  stateId: integer('state_id'),
  districtId: integer('district_id'),
  cityId: integer('city_id'),
  language: varchar('language'),
  isEditorial: boolean('is_editorial'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdById: integer('created_by_id'),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }),
})

export const shortNewsVideos = payload.table('short_news_videos', {
  id: serial('id').primaryKey(),
  url: varchar('url'),
})

export const sections = payload.table('sections', {
  id: serial('id').primaryKey(),
  nameHi: varchar('name_hi'),
  nameEn: varchar('name_en'),
  slug: varchar('slug'),
  parentId: integer('parent_id'),
  sortOrder: numeric('sort_order'),
  isInBottomNav: boolean('is_in_bottom_nav'),
  isInTopNav: boolean('is_in_top_nav'),
  description: varchar('description'),
})

export const tags = payload.table('tags', {
  id: serial('id').primaryKey(),
  nameHi: varchar('name_hi'),
  nameEn: varchar('name_en'),
  slug: varchar('slug'),
  isTrending: boolean('is_trending'),
  trendingRank: numeric('trending_rank'),
})

export const authors = payload.table('authors', {
  id: serial('id').primaryKey(),
  displayName: varchar('display_name'),
  slug: varchar('slug'),
  photoId: integer('photo_id'),
  designation: varchar('designation'),
  bioHi: varchar('bio_hi'),
  bioEn: varchar('bio_en'),
  cityId: integer('city_id'),
  userId: integer('user_id'),
})

export const media = payload.table('media', {
  id: serial('id').primaryKey(),
  altHi: varchar('alt_hi'),
  altEn: varchar('alt_en'),
  credit: varchar('credit'),
  url: varchar('url'),
  filename: varchar('filename'),
  mimeType: varchar('mime_type'),
  filesize: numeric('filesize'),
  width: numeric('width'),
  height: numeric('height'),
  // Payload flattens image sizes into sizes_<name>_<prop> columns rather than
  // a JSON blob, which is why ARCHITECTURE.md §4's `variants_json` was dropped.
  sizesOgUrl: varchar('sizes_og_url'),
  sizesW16x9Url: varchar('sizes_w16x9_url'),
  sizesW4x3Url: varchar('sizes_w4x3_url'),
  sizesW1x1Url: varchar('sizes_w1x1_url'),
  sizesCardUrl: varchar('sizes_card_url'),
  sizesThumbUrl: varchar('sizes_thumb_url'),
})

export const states = payload.table('states', {
  id: serial('id').primaryKey(),
  nameHi: varchar('name_hi'),
  nameEn: varchar('name_en'),
  slug: varchar('slug'),
  lgdCode: numeric('lgd_code'),
  isUnionTerritory: boolean('is_union_territory'),
})

export const districts = payload.table('districts', {
  id: serial('id').primaryKey(),
  nameHi: varchar('name_hi'),
  nameEn: varchar('name_en'),
  slug: varchar('slug'),
  lgdCode: numeric('lgd_code'),
  stateId: integer('state_id'),
})

export const cities = payload.table('cities', {
  id: serial('id').primaryKey(),
  nameHi: varchar('name_hi'),
  nameEn: varchar('name_en'),
  slug: varchar('slug'),
  lgdCode: numeric('lgd_code'),
  districtId: integer('district_id'),
  stateId: integer('state_id'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  isPopular: boolean('is_popular'),
})

export const publicReports = payload.table('public_reports', {
  id: serial('id').primaryKey(),
  title: varchar('title'),
  description: varchar('description'),
  category: varchar('category'),
  status: varchar('status'),
  rejectReason: varchar('reject_reason'),
  rejectNote: varchar('reject_note'),
  cityId: integer('city_id'),
  stateId: integer('state_id'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  pinnedByAdmin: boolean('pinned_by_admin'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  authorUserId: varchar('author_user_id'),
  authorName: varchar('author_name'),
  authorPhone: varchar('author_phone'),
  createdIp: varchar('created_ip'),
  createdDevice: varchar('created_device'),
  moderatedById: integer('moderated_by_id'),
  moderatedAt: timestamp('moderated_at', { withTimezone: true }),
  viewCount: numeric('view_count'),
  metooCount: numeric('metoo_count'),
  createdAt: timestamp('created_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
})

export const horoscopeEditions = payload.table('horoscope_editions', {
  id: serial('id').primaryKey(),
  date: varchar('date').notNull(),
})

export const horoscope = payload.table('horoscope', {
  id: serial('id').primaryKey(),
  sign: varchar('sign').notNull(),
  language: varchar('language').notNull(),
  text: varchar('text').notNull(),
  love: varchar('love'),
  career: varchar('career'),
  health: varchar('health'),
  luckyColor: varchar('lucky_color'),
  luckyNumber: varchar('lucky_number'),
  direction: varchar('direction'),
  editionId: integer('edition_id').notNull(),
  publishAt: timestamp('publish_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
})

export const abuseReports = payload.table('abuse_reports', {
  id: serial('id').primaryKey(),
  entityType: varchar('entity_type'),
  entityId: varchar('entity_id'),
  reason: varchar('reason'),
  note: varchar('note'),
  reporterUserId: varchar('reporter_user_id'),
  reporterContact: varchar('reporter_contact'),
  reporterIp: varchar('reporter_ip'),
  status: varchar('status'),
  acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
  resolutionNote: varchar('resolution_note'),
  createdAt: timestamp('created_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
})

export const jobPosts = payload.table('job_posts', {
  id: serial('id').primaryKey(),
  title: varchar('title'),
  slug: varchar('slug'),
  department: varchar('department'),
  qualification: varchar('qualification'),
  vacancies: numeric('vacancies'),
  lastDate: timestamp('last_date', { withTimezone: true }),
  applyUrl: varchar('apply_url'),
  stateId: integer('state_id'),
  body: jsonb('body'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  status: varchar('_status'),
})

export const adhyatmPosts = payload.table('adhyatm_posts', {
  id: serial('id').primaryKey(),
  title: varchar('title'),
  slug: varchar('slug'),
  type: varchar('type'),
  imageId: integer('image_id'),
  body: jsonb('body'),
  language: varchar('language'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  status: varchar('_status'),
})

export const pages = payload.table('pages', {
  id: serial('id').primaryKey(),
  title: varchar('title'),
  slug: varchar('slug'),
  language: varchar('language'),
  body: jsonb('body'),
  showInFooter: boolean('show_in_footer'),
  status: varchar('_status'),
})

/** Payload's polymorphic join table -- replaces ARCHITECTURE.md's article_tag. */
export const articlesRels = payload.table('articles_rels', {
  id: serial('id').primaryKey(),
  order: integer('order'),
  parentId: integer('parent_id'),
  path: varchar('path'),
  tagsId: integer('tags_id'),
})

/** Photos on a public report: an upload hasMany, so Payload keeps them here. */
export const publicReportsRels = payload.table('public_reports_rels', {
  id: serial('id').primaryKey(),
  order: integer('order'),
  parentId: integer('parent_id'),
  path: varchar('path'),
  mediaId: integer('media_id'),
})

export const siteConfig = payload.table('site_config', {
  id: serial('id').primaryKey(),
  adsTxt: varchar('ads_txt'),
  adsEnabled: boolean('ads_enabled'),
  adsensePublisherId: varchar('adsense_publisher_id'),
  minAppVersion: varchar('min_app_version'),
  appStoreUrl: varchar('app_store_url'),
  playStoreUrl: varchar('play_store_url'),
  ugcDisclaimer: varchar('ugc_disclaimer'),
  grievanceOfficerName: varchar('grievance_officer_name'),
  grievanceOfficerEmail: varchar('grievance_officer_email'),
  grievanceOfficerPhone: varchar('grievance_officer_phone'),
  grievanceOfficerAddress: varchar('grievance_officer_address'),
  leadStoryId: integer('lead_story_id'),
  leadStoryEnId: integer('lead_story_en_id'),
  socialWhatsappChannelUrl: varchar('social_whatsapp_channel_url'),
  socialGoogleNewsUrl: varchar('social_google_news_url'),
  socialFacebookUrl: varchar('social_facebook_url'),
  socialXUrl: varchar('social_x_url'),
  socialInstagramUrl: varchar('social_instagram_url'),
  socialYoutubeUrl: varchar('social_youtube_url'),
  ratesAsOf: timestamp('rates_as_of', { withTimezone: true }),
  ratesCity: varchar('rates_city'),
  ratesGold: numeric('rates_gold'),
  ratesSilver: numeric('rates_silver'),
  ratesPetrol: numeric('rates_petrol'),
  ratesDiesel: numeric('rates_diesel'),
  electionEnabled: boolean('election_enabled'),
  electionTitle: varchar('election_title'),
  electionTotalSeats: numeric('election_total_seats'),
  electionMajority: numeric('election_majority'),
  electionNote: varchar('election_note'),
  electionLink: varchar('election_link'),
})

export const siteConfigMandi = payload.table('site_config_mandi', {
  id: varchar('id').primaryKey(),
  order: integer('_order'),
  parentId: integer('_parent_id'),
  crop: varchar('crop'),
  market: varchar('market'),
  price: numeric('price'),
})

export const siteConfigElectionParties = payload.table('site_config_election_parties', {
  id: varchar('id').primaryKey(),
  order: integer('_order'),
  parentId: integer('_parent_id'),
  name: varchar('name'),
  won: numeric('won'),
  leading: numeric('leading'),
  color: varchar('color'),
})

export const payloadSchema = {
  articles,
  articlesRels,
  shortNews,
  shortNewsVideos,
  sections,
  tags,
  authors,
  media,
  states,
  districts,
  cities,
  publicReports,
  publicReportsRels,
  horoscope,
  horoscopeEditions,
  abuseReports,
  jobPosts,
  adhyatmPosts,
  pages,
  siteConfig,
  siteConfigMandi,
  siteConfigElectionParties,
  articlesLiveUpdates,
  articlesGallery,
  webStories,
  webStoriesSlides,
  quizzes,
  quizzesOptions,
  cartoons,
}
