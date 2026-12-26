import { cohere } from './cohere.js'
import { gemini } from './gemini.js'
import { groq } from './groq.js'
import { openrouter } from './openrouter.js'

// Tartib muhim: asosiylar oldinda, limiti torlari zaxirada.
const factories = { GEMINI: gemini, GROQ: groq, OPENROUTER: openrouter, COHERE: cohere }

export const createProviders = (env) =>
  Object.entries(factories)
    .filter(([name]) => env[`${name}_API_KEY`] && env[`${name}_MODEL`])
    .map(([, create]) => create(env))
