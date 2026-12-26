import { openaiCompatible } from './openaiCompatible.js'

export const cohere = (env) =>
  openaiCompatible({
    name: 'COHERE',
    url: 'https://api.cohere.ai/compatibility/v1/chat/completions',
    key: env.COHERE_API_KEY,
    model: env.COHERE_MODEL,
  })
