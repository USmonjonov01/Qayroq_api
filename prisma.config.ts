import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Faqat Prisma CLI (migratsiya) uchun. Ilova DATABASE_URL bilan ulanadi.
  datasource: { url: env('DIRECT_URL') },
})
