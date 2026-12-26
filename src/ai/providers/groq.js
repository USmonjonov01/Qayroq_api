import { openaiCompatible } from './openaiCompatible.js'

export const groq = (env) =>
  openaiCompatible({
    name: 'GROQ',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    key: env.GROQ_API_KEY,
    model: env.GROQ_MODEL,
  })
