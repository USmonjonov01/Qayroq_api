import { z, ZodError } from 'zod'
import { createProviders } from './ai/providers/index.js'
import { createAiRouter } from './ai/router.js'
import { createApp } from './app.js'
import { loadEnv } from './config/env.js'
import { createDailyScheduler } from './jobs/scheduler.js'
import { createVerdictJob } from './jobs/verdict.js'
import { createPrisma } from './lib/prisma.js'
import { hashPassword } from './modules/auth/auth.crypto.js'
import { createTelegram, startTransport } from './modules/bot/bot.api.js'
import { createBot } from './modules/bot/bot.service.js'
import { createTaskService } from './modules/task/task.service.js'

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

const ai = createAiRouter({ providers: createProviders(env), prisma })
const daily = createDailyScheduler({ prisma, generator: createTaskService({ prisma, ai }), timeZone: env.TIMEZONE })

const verdictJob = createVerdictJob({ prisma, ai, timeZone: env.TIMEZONE })

const telegram = createTelegram(env.TELEGRAM_BOT_TOKEN)
const bot = createBot({ prisma, ai, telegram, chatId: env.TELEGRAM_CHAT_ID, timeZone: env.TIMEZONE, appUrl: env.FRONTEND_URL.split(',')[0].trim() })
const transport = startTransport({ env, telegram, bot })

const server = createApp({ env, prisma, ai, daily, verdictJob, bot: { bot, secret: transport.secret } }).listen(env.PORT, (error) => {
  if (error) throw error
  console.log(`Qayroq backend: http://localhost:${env.PORT}`)
})

// Server uyg'onishi bilan va har 5 daqiqada tekshiradi: yangi kun boshlangan bo'lsa, to'plam yaratiladi.
const tick = () => {
  daily.ensure()
  verdictJob.ensure()
  bot.tick()
}
tick()
const timer = setInterval(tick, 5 * 60_000)

const shutdown = () => {
  clearInterval(timer)
  transport.stop()
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
