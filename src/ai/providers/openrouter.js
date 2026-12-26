import { openaiCompatible } from './openaiCompatible.js'

export const openrouter = (env) =>
  openaiCompatible({
    name: 'OPENROUTER',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    key: env.OPENROUTER_API_KEY,
    model: env.OPENROUTER_MODEL,
  })
