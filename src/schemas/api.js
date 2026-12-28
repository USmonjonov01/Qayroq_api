import { z } from 'zod'
export const idParams=z.object({id:z.uuid()})
export const submitAttemptBody=z.strictObject({answer:z.string().trim().min(1).max(20000),leaves:z.number().int().min(0).max(10000).default(0),pastes:z.number().int().min(0).max(10000).default(0)})
export const explanationBody=z.strictObject({attemptId:z.uuid(),explanation:z.string().trim().min(10).max(2000)})
export const analysisBody=z.strictObject({attemptId:z.uuid()})
export const hintBody=z.strictObject({answer:z.string().max(20000).default('')})
