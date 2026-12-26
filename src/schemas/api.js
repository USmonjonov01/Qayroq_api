// Brauzerdan keladigan so'rovlar.
import { z } from 'zod'

export const idParams = z.object({ id: z.uuid() })

// seconds yo'q: uni server startedAt bo'yicha o'zi hisoblaydi.
export const submitAttemptBody = z.strictObject({
  answer: z.string().trim().min(1).max(20_000),
  leaves: z.number().int().min(0).max(10_000),
  pastes: z.number().int().min(0).max(10_000),
})

export const explanationBody = z.strictObject({
  explanation: z.string().trim().min(10).max(2_000),
})
