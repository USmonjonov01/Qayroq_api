// npm run tasks:today  — bugungi 5 topshiriqni yaratadi (borini qayta yaratmaydi).
import { createProviders } from '../ai/providers/index.js'
import { createAiRouter } from '../ai/router.js'
import { loadEnv } from '../config/env.js'
import { createPrisma } from '../lib/prisma.js'
import { createTaskService, todayIn } from '../modules/task/task.service.js'

const env = loadEnv()
const prisma = createPrisma(env.DATABASE_URL)
const ai = createAiRouter({ providers: createProviders(env), prisma })

try {
  const date = todayIn(env.TIMEZONE)
  console.log(`Sana: ${date.toISOString().slice(0, 10)}. Bir necha daqiqa ketishi mumkin...`)

  const { existing, failed } = await createTaskService({ prisma, ai }).createDailySet(date, {
    onProgress: ({ position, type, level, title, provider, error }) =>
      console.log(
        error ? `XATO  ${position}. ${type}: ${error}` : `OK    ${position}. ${type} (daraja ${level}) ${title} [${provider}]`,
      ),
  })

  if (existing) console.log(`${existing} ta topshiriq avvaldan bor edi.`)
  if (failed.length) process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
