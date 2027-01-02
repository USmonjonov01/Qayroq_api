import cors from 'cors'
import express from 'express'
import { createProviders } from './ai/providers/index.js'
import { createAiRouter } from './ai/router.js'
import { requireAuth } from './middlewares/auth.js'
import { errorHandler, notFound } from './middlewares/error.js'
import { createAuthRoutes } from './modules/auth/auth.routes.js'
import { createBotRoutes } from './modules/bot/bot.routes.js'
import { createAttemptRoutes } from './modules/attempt/attempt.routes.js'
import { createStatsRoutes } from './modules/stats/stats.routes.js'
import { createTaskRoutes } from './modules/task/task.routes.js'

export const createApp = ({ env, prisma, ai = createAiRouter({ providers: createProviders(env), prisma }), daily = null, verdictJob = null, bot = null }) => {
  const app = express()
  const deps = { prisma, ai, daily, verdictJob, timeZone: env.TIMEZONE }

  app.disable('x-powered-by')
  const allowedOrigins = env.FRONTEND_URL.split(',').map((url) => new URL(url.trim()).origin)
  app.use(cors({ origin: allowedOrigins }))
  app.use(express.json({ limit: '100kb' }))

  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`
      res.json({ ok: true, db: true })
    } catch (error) {
      console.error('Baza javob bermadi:', error.message)
      res.status(503).json({ ok: false, db: false })
    }
  })

  if (bot) app.use('/telegram', createBotRoutes(bot))

  const api = express.Router()
  api.use('/auth', createAuthRoutes({ prisma, jwtSecret: env.JWT_SECRET }))
  api.use(requireAuth({ prisma, jwtSecret: env.JWT_SECRET }))
  api.get('/ping', (_req, res) => res.json({ ok: true }))
  api.use(createTaskRoutes(deps), createAttemptRoutes(deps), createStatsRoutes(deps))
  app.use('/api', api)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
