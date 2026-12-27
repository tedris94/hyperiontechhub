import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import sharp from 'sharp'

import { migrations } from './migrations'
import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Services } from './collections/Services'
import { TeamMembers } from './collections/TeamMembers'
import { PortfolioItems } from './collections/PortfolioItems'
import { Jobs } from './collections/Jobs'
import { Applications } from './collections/Applications'
import { Employees } from './collections/Employees'
import { LeaveRequests } from './collections/LeaveRequests'
import { AttendanceRecords } from './collections/AttendanceRecords'
import { PerformanceReviews } from './collections/PerformanceReviews'
import { PayrollRuns } from './collections/PayrollRuns'
import { Payslips } from './collections/Payslips'
import { ContactSubmissions } from './collections/ContactSubmissions'
import { Consultations } from './collections/Consultations'
import { DashboardRoles } from './collections/DashboardRoles'
import { AnalyticsEvents } from './collections/AnalyticsEvents'
import { AuditLogs } from './collections/AuditLogs'
import { CourseCategories } from './collections/CourseCategories'
import { Courses } from './collections/Courses'
import { CourseSections } from './collections/CourseSections'
import { Lessons } from './collections/Lessons'
import { Quizzes } from './collections/Quizzes'
import { Enrollments } from './collections/Enrollments'
import { LessonProgress } from './collections/LessonProgress'
import { QuizAttempts } from './collections/QuizAttempts'
import { Reviews } from './collections/Reviews'
import { Certificates } from './collections/Certificates'
import { Orders } from './collections/Orders'
import { SiteSettings } from './globals/SiteSettings'
import { HomePage } from './globals/HomePage'
import { Header } from './globals/Header'
import { Footer } from './globals/Footer'
import { GetStartedPage } from './globals/GetStartedPage'
import { CareersPage } from './globals/CareersPage'
import { ConsultationPage } from './globals/ConsultationPage'
import { withAudit, withGlobalAudit } from './lib/audit'
import { edusuiteCollections } from './collections/edusuite'
import { icmsCollections } from './collections/icms'
import { idstudioCollections } from './collections/idstudio'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const serverURL =
  process.env.NODE_ENV === 'production'
    ? process.env.NEXT_PUBLIC_SITE_URL || 'https://www.hyperiontechhub.com'
    : process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

const localDevCsrfOrigins =
  process.env.NODE_ENV !== 'production'
    ? [
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://192.168.11.158:3000',
        ...(process.env.ALLOWED_DEV_ORIGINS ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((h) => (h.startsWith('http') ? h : `http://${h.replace(/\/$/, '')}:3000`)),
      ]
    : []

const s3Endpoint = process.env.S3_ENDPOINT
const s3Bucket = process.env.S3_BUCKET
const s3AccessKey = process.env.S3_ACCESS_KEY_ID
const s3SecretKey = process.env.S3_SECRET_ACCESS_KEY

const plugins = []

if (s3Endpoint && s3Bucket && s3AccessKey && s3SecretKey) {
  plugins.push(
    s3Storage({
      collections: {
        media: {
          prefix: 'media',
        },
      },
      bucket: s3Bucket,
      config: {
        credentials: {
          accessKeyId: s3AccessKey,
          secretAccessKey: s3SecretKey,
        },
        region: process.env.S3_REGION || 'us-east-1',
        endpoint: s3Endpoint,
        forcePathStyle: true,
      },
    }),
  )
}

const dbUri = process.env.DATABASE_URI ?? ''
const supabaseDb = dbUri.includes('supabase')
const onVercel = process.env.VERCEL === '1'
const productionLike = process.env.NODE_ENV === 'production' || onVercel

/**
 * Product-scoped schema push for shared Postgres.
 * Without this, `db:push:*` diffs the full config and can drop another vertical's tables.
 * Set by scripts/push{Idstudio,Icms,Edusuite}Schema.ts — never for normal app boot.
 */
const pushScope = process.env.PAYLOAD_PUSH_SCOPE as
  | 'idstudio'
  | 'icms'
  | 'edusuite'
  | undefined

const sharedPushCollections = [withAudit(Users), withAudit(Media)]

const hubCollections = [
  withAudit(Pages),
  withAudit(Services),
  withAudit(TeamMembers),
  withAudit(PortfolioItems),
  withAudit(Jobs),
  withAudit(Applications),
  withAudit(Employees),
  withAudit(LeaveRequests),
  withAudit(AttendanceRecords),
  withAudit(PerformanceReviews),
  withAudit(PayrollRuns),
  withAudit(Payslips),
  withAudit(ContactSubmissions),
  withAudit(Consultations),
  withAudit(DashboardRoles),
  AnalyticsEvents,
  AuditLogs,
  withAudit(CourseCategories),
  withAudit(Courses),
  withAudit(CourseSections),
  withAudit(Lessons),
  withAudit(Quizzes),
  withAudit(Enrollments),
  withAudit(LessonProgress),
  withAudit(QuizAttempts),
  withAudit(Reviews),
  withAudit(Certificates),
  withAudit(Orders),
]

const scopedCollections =
  pushScope === 'idstudio'
    ? [...sharedPushCollections, ...idstudioCollections]
    : pushScope === 'icms'
      ? // Users required (admin.user). tablesFilter below is icms_* only so
        // Drizzle does not prompt to create/rename existing users enums.
        [...sharedPushCollections, ...icmsCollections]
      : pushScope === 'edusuite'
        ? [...sharedPushCollections, ...edusuiteCollections]
        : [
            ...sharedPushCollections,
            ...hubCollections,
            ...edusuiteCollections,
            ...icmsCollections,
            ...idstudioCollections,
          ]

const hubGlobals = [
  withGlobalAudit(SiteSettings),
  withGlobalAudit(HomePage),
  withGlobalAudit(Header),
  withGlobalAudit(Footer),
  withGlobalAudit(GetStartedPage),
  withGlobalAudit(CareersPage),
  withGlobalAudit(ConsultationPage),
]

/** Drizzle allowlist so push does not introspect / drop other verticals' tables. */
const scopedTablesFilter =
  pushScope === 'idstudio'
    ? ['idstudio_*', 'users', 'users_*', 'media', 'media_*', 'payload_*']
    : pushScope === 'icms'
      ? ['icms_*']
      : pushScope === 'edusuite'
        ? [
            'schools',
            'schools_*',
            'school_memberships',
            'school_memberships_*',
            'edu_*',
            'edu_payment_blacklist',
            'edu_payment_blacklist_*',
            'edu_delivery_logs',
            'edu_delivery_logs_*',
            'users',
            'users_*',
            'media',
            'media_*',
            'payload_*',
          ]
        : undefined

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || 'CHANGE_ME_DEV_ONLY',
  serverURL,
  csrf: localDevCsrfOrigins,
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: '— Hyperion CMS',
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: scopedCollections,
  // Omit hub globals during product push so SiteSettings/etc. are not part of the diff.
  globals: pushScope ? [] : hubGlobals,
  editor: lexicalEditor({}),
  typescript: {
    // Avoid rewriting payload-types.ts with a partial collection set during product push.
    outputFile: pushScope
      ? path.resolve(dirname, `.payload-types.${pushScope}.tmp.ts`)
      : path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI,
      ...(supabaseDb ? { ssl: { rejectUnauthorized: false } } : {}),
      // Vercel serverless: keep client pools tiny so Supabase session/transaction
      // poolers are not exhausted (EMAXCONNSESSION). Prefer DATABASE_URI on :6543.
      ...(onVercel
        ? {
            max: 2,
            idleTimeoutMillis: 5_000,
            connectionTimeoutMillis: 10_000,
            allowExitOnIdle: true,
          }
        : {}),
    },
    migrationDir: path.resolve(dirname, 'migrations'),
    // pushIcmsSchema sets this so connect can create ICMS tables before ALTER migrations exist.
    prodMigrations:
      process.env.PAYLOAD_SKIP_PROD_MIGRATIONS === '1' ? undefined : migrations,
    ...(scopedTablesFilter ? { tablesFilter: scopedTablesFilter } : {}),
    // Never auto-push against shared production databases. Explicit
    // PAYLOAD_DB_PUSH=1 (db:push:*) is the only production opt-in.
    push:
      process.env.PAYLOAD_DB_PUSH === '1'
        ? true
        : process.env.PAYLOAD_DB_PUSH === '0'
          ? false
          : !productionLike && !supabaseDb,
  }),
  sharp,
  plugins,
})
