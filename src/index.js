import { z, ZodError } from 'zod'
import { createApp } from './app.js'
import { loadEnv } from './config/env.js'
import { createPrisma } from './lib/prisma.js'
import { hashPassword } from './modules/auth/auth.crypto.js'

let env
try {
  env = loadEnv()
} catch (error) {
  if (!(error instanceof ZodError)) throw error
  console.error(`.env xatosi:\n${z.prettifyError(error)}`)
  process.exit(1)
}

const prisma = createPrisma(env.DATABASE_URL)
const existingAdmin = await prisma.adminAccount.findFirst()
if (!existingAdmin) {
  if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD) {
    console.error('Birinchi ishga tushirish uchun ADMIN_USERNAME va ADMIN_PASSWORD environment variables kerak.')
    process.exit(1)
  }
  await prisma.adminAccount.create({
    data: {
      username: env.ADMIN_USERNAME.toLowerCase(),
      passwordHash: await hashPassword(env.ADMIN_PASSWORD),
    },
  })
  console.log('Birinchi administrator hisobi yaratildi.')
}

const server = createApp({ env, prisma }).listen(env.PORT, (error) => {
  if (error) throw error
  console.log(`Qayroq backend: http://localhost:${env.PORT}`)
})

const shutdown = () => {
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
