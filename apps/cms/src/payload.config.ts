import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { azureStorage } from '@payloadcms/storage-azure'
import sharp from 'sharp'

import { CmsUsers } from './collections/CmsUsers'
import { StaffProfilePhotos } from './collections/StaffProfilePhotos'
import { Media } from './collections/Media'
import { Sections } from './collections/Sections'
import { Tags } from './collections/Tags'
import { Authors } from './collections/Authors'
import { States, Districts, Cities } from './collections/Geo'
import { Articles } from './collections/Articles'
import { ShortNews } from './collections/ShortNews'
import { PublicReports } from './collections/PublicReports'
import { Horoscope } from './collections/Horoscope'
import { HoroscopeEditions } from './collections/HoroscopeEditions'
import {
  AbuseReports,
  AdSlots,
  AdhyatmPosts,
  JobPosts,
  Pages,
  Redirects,
} from './collections/Misc'
import { Cartoons, Quizzes, WebStories } from './collections/Formats'
import { SiteConfig } from './globals/SiteConfig'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Object storage is opt-in by env.
 *
 * Local disk is fine for development, but it will NOT work on Cloud Run or any
 * multi-instance host -- the filesystem is ephemeral and not shared. Setting
 * S3_BUCKET switches to S3-compatible storage; the same four vars point at
 * Cloudflare R2, AWS S3, or GCS's S3 interoperability endpoint, so the
 * deployment target stays an open question (see docs/adr).
 */
// Register both adapters even when disabled so Payload generates the same
// admin import map without production storage credentials at build time.
// Missing client-upload providers otherwise swallow the entire admin tree.
const azureStorageEnabled = Boolean(process.env.AZURE_STORAGE_CONNECTION_STRING)
const storageCollections = {
  media: { prefix: 'media' },
  'staff-profile-photos': { prefix: 'staff-profile-photos' },
}
const storagePlugins = [
  azureStorage({
    enabled: azureStorageEnabled,
    // Keep Payload access checks and proxy downloads from the private bucket.
    collections: storageCollections,
    connectionString: process.env.AZURE_STORAGE_CONNECTION_STRING ?? '',
    containerName: process.env.AZURE_STORAGE_CONTAINER ?? 'media',
    baseURL: process.env.AZURE_STORAGE_BASE_URL ?? '',
    allowContainerCreate: false,
  }),
  s3Storage({
    enabled: !azureStorageEnabled && Boolean(process.env.S3_BUCKET),
    collections: storageCollections,
    bucket: process.env.S3_BUCKET ?? '',
    config: {
      region: process.env.S3_REGION ?? 'auto',
      endpoint: process.env.S3_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID ?? '',
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '',
      },
    },
  }),
]

export default buildConfig({
  serverURL: process.env.PAYLOAD_PUBLIC_SERVER_URL ?? 'http://localhost:3001',
  admin: {
    user: CmsUsers.slug,
    meta: {
      titleSuffix: ' — Newsodaya CMS',
    },
    // `dd/MM/yyyy` is how dates are read in India; Payload defaults to the US
    // order, which silently makes 04/07 ambiguous on every timestamp.
    dateFormat: 'dd/MM/yyyy h:mm a',
    components: {
      // "आज का डेस्क" work queue, above the stock collection cards.
      beforeDashboard: ['/components/admin/BeforeDashboard#BeforeDashboard'],
      beforeNavLinks: ['/components/admin/Brand#NavBrand'],
      // Payload's own logo and glyph otherwise appear on the login page and
      // in every breadcrumb.
      graphics: {
        Logo: '/components/admin/Brand#Logo',
        Icon: '/components/admin/Brand#Icon',
      },
    },
    importMap: {
      // Component paths above resolve against src/, not process.cwd(). Without
      // this, `/components/...` would be looked for at apps/cms/components.
      baseDir: dirname,
    },
  },
  collections: [
    Articles,
    ShortNews,
    PublicReports,
    WebStories,
    Quizzes,
    Cartoons,
    AbuseReports,
    Media,
    Authors,
    Sections,
    Tags,
    States,
    Districts,
    Cities,
    HoroscopeEditions,
    Horoscope,
    AdhyatmPosts,
    JobPosts,
    Pages,
    Redirects,
    AdSlots,
    CmsUsers,
    StaffProfilePhotos,
  ],
  globals: [SiteConfig],
  editor: lexicalEditor({}),
  secret: process.env.PAYLOAD_SECRET ?? '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI ?? '', max: 5 },
    // Payload owns this schema and nothing else. NestJS owns `app`, migrated
    // separately by Drizzle -- see infra/docker/initdb/01-schemas.sql.
    schemaName: 'payload',
    // `push` diffs the live database against the collection configs and will
    // DROP anything it does not recognise. Safe in dev, catastrophic anywhere
    // a real database exists.
    //
    // PAYLOAD_PUSH=false turns it off in dev too, for a database that is kept
    // in step with `payload migrate` instead. Push stops and asks on stdin
    // whenever it sees a column it would drop, and a dev server waiting on a
    // prompt nobody can see just looks hung.
    push: process.env.NODE_ENV === 'development' && process.env.PAYLOAD_PUSH !== 'false',
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,
  plugins: [...storagePlugins],
  upload: { limits: { fileSize: 12_000_000 } },
  graphQL: { disable: false },
})
