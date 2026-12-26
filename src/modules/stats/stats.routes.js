import express from 'express'
import { createStatsController } from './stats.controller.js'

export const createStatsRoutes = (deps) => {
  const controller = createStatsController(deps)
  const router = express.Router()

  router.get('/stats', controller.stats)
  router.get('/profile', controller.profile)

  return router
}