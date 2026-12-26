// npm run ai:check  — har bir provayderga bittadan sinov so'rovi.
import { z } from 'zod'
import { loadEnv } from '../config/env.js'
import { createProviders } from './providers/index.js'
import { extractJson } from './router.js'

const schema = z.object({ sum: z.literal(5) })

for (const provider of createProviders(loadEnv())) {
  const startedAt = Date.now()
  try {
    const text = await provider.complete([{ role: 'user', content: 'Faqat JSON qaytar: {"sum": <2+3>}' }])
    schema.parse(extractJson(text))
    console.log(`OK    ${provider.name} (${provider.model}) ${Date.now() - startedAt} ms`)
  } catch (error) {
    console.log(`XATO  ${provider.name} (${provider.model}): ${error.message.slice(0, 300)}`)
    process.exitCode = 1
  }
}
