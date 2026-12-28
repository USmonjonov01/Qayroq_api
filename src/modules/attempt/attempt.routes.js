import express from 'express'
import { validate } from '../../middlewares/validate.js'
import { analysisBody,explanationBody,hintBody,idParams,submitAttemptBody } from '../../schemas/api.js'
import { createAttemptController } from './attempt.controller.js'
export const createAttemptRoutes=(deps)=>{
 const controller=createAttemptController(deps),router=express.Router()
 router.post('/tasks/:id/submit',validate({params:idParams,body:submitAttemptBody}),controller.submit)
 router.get('/tasks/:id/result',validate({params:idParams}),controller.result)
 router.post('/tasks/:id/explanation',validate({params:idParams,body:explanationBody}),controller.explain)
 router.post('/tasks/:id/analysis',validate({params:idParams,body:analysisBody}),controller.analyze)
 router.post('/tasks/:id/hint',validate({params:idParams,body:hintBody}),controller.hint)
 return router
}
