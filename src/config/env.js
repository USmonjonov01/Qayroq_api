import 'dotenv/config'
import { z } from 'zod'

const PROVIDERS = ['GEMINI', 'GROQ', 'OPENROUTER', 'COHERE']

const text = z.string().trim().min(1)
// .env dagi bo'sh qator "berilmagan" hisoblanadi.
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
    APP_ACCESS_KEY: z.string().min(32),
    CRON_SECRET: z.string().min(32),
    TELEGRAM_BOT_TOKEN: text,
    TELEGRAM_CHAT_ID: text,
    TIMEZONE: text.default('Asia/Tashkent'),
    ...providerFields,
  })
  .superRefine((env, ctx) => {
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
