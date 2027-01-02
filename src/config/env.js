import 'dotenv/config'
import { z } from 'zod'

const PROVIDERS = ['GEMINI', 'GROQ', 'OPENROUTER', 'COHERE']
const text = z.string().trim().min(1)
const optional = z.preprocess((value) => value || undefined, text.optional())
const providerFields = Object.fromEntries(
  PROVIDERS.flatMap((name) => [
    [`${name}_API_KEY`, optional],
    [`${name}_MODEL`, optional],
  ]),
)

export const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(4000),
    FRONTEND_URL: z.string().trim().min(1),
    DATABASE_URL: text,
    DIRECT_URL: text,
    JWT_SECRET: z.string().min(32),
    ADMIN_USERNAME: z.preprocess((value) => value || undefined, z.string().trim().min(3).max(32).optional()),
    ADMIN_PASSWORD: z.preprocess((value) => value || undefined, z.string().min(12).optional()),
    CRON_SECRET: z.string().min(32),
    TELEGRAM_BOT_TOKEN: text,
    TELEGRAM_CHAT_ID: text,
    // Webhook manzili. Render'da RENDER_EXTERNAL_URL o'zi beriladi.
    PUBLIC_URL: optional,
    RENDER_EXTERNAL_URL: optional,
    // Lokal sinov uchun: webhook o'rniga so'rab turish. Production tokeni bilan yoqmang.
    BOT_POLLING: optional,
    TIMEZONE: text.default('Asia/Tashkent'),
    ...providerFields,
  })
  .superRefine((env, ctx) => {
    if (Boolean(env.ADMIN_USERNAME) !== Boolean(env.ADMIN_PASSWORD)) {
      ctx.addIssue({ code: 'custom', path: ['ADMIN_USERNAME'], message: 'Dastlabki administrator username va password ikkalasi ham berilishi kerak' })
    }
    const ready = []
    for (const name of PROVIDERS) {
      const key = env[`${name}_API_KEY`]
      const model = env[`${name}_MODEL`]
      if (key && !model) ctx.addIssue({ code: 'custom', path: [`${name}_MODEL`], message: 'Kalit bor, model yo\'q' })
      if (key && model) ready.push(name)
    }
    if (ready.length < 2) {
      ctx.addIssue({ code: 'custom', path: ['providers'], message: 'Kamida 2 ta AI provayder sozlang' })
    }
  })

export const loadEnv = (source = process.env) => envSchema.parse(source)
