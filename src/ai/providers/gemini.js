import { openaiCompatible } from './openaiCompatible.js'

export const gemini = (env) =>
  openaiCompatible({
    name: 'GEMINI',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    key: env.GEMINI_API_KEY,
    model: env.GEMINI_MODEL,
  })
