import express from 'express'
import { validate } from '../../middlewares/validate.js'
import { idParams } from '../../schemas/api.js'
import { createTaskController } from './task.controller.js'
export const createTaskRoutes = (deps) => {
  const controller = createTaskController(deps)
  const router = express.Router()
  router.get('/today', controller.today)
  router.post('/test-set', controller.generateTestSet)
  router.post('/today/generate', controller.generateToday)
  router.get('/tasks/:id', validate({ params: idParams }), controller.getOne)
  router.post('/tasks/:id/start', validate({ params: idParams }), controller.start)
  router.post('/tasks/:id/pause', validate({ params: idParams }), controller.pause)
  return router
}
