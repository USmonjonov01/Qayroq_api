import { z, ZodError } from 'zod'
import { createApp } from './app.js'
import { loadEnv } from './config/env.js'
import { createPrisma } from './lib/prisma.js'

let env
try {
  env = loadEnv()
} catch (error) {
  if (!(error instanceof ZodError)) throw error
  // Faqat o'zgaruvchi nomi va sababi chiqadi, qiymatlar emas.
  console.error(`.env xatosi:\n${z.prettifyError(error)}`)
  process.exit(1)
}

const prisma = createPrisma(env.DATABASE_URL)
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
