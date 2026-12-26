import { z } from 'zod'

// Model JSON atrofiga ```json yoki izoh qo'shib yuborishi mumkin.
export const extractJson = (text) => {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end < start) throw new Error('Javobda JSON yo\'q')
  return JSON.parse(text.slice(start, end + 1))
}

export const createAiRouter = ({ providers, prisma }) => {
  // Log yozilmasa ham asosiy ish to'xtamaydi.
  const log = async (data) => {
    try {
      await prisma.aiCall.create({ data })
    } catch (error) {
      console.error('AiCall log yozilmadi:', error.message)
    }
  }

  return {
    // purpose: 'GENERATE' | 'REVIEW' | 'VERDICT'
    // Qaytaradi: { data, provider, model }. data har doim schema'dan o'tgan.
    async askJson({ purpose, schema, system, prompt, offset = 0 }) {
      const messages = [
        {
          role: 'system',
          content: `${system}\n\nFaqat bitta JSON obyekt qaytar. JSON Schema:\n${JSON.stringify(z.toJSONSchema(schema))}`,
        },
        { role: 'user', content: prompt },
      ]
      const failures = []
      // offset: qaysi provayderdan boshlash. Yiqilsa, navbatdagisiga o'tadi.
      const start = offset % providers.length
      const ordered = [...providers.slice(start), ...providers.slice(0, start)]

      for (const provider of ordered) {
        const startedAt = Date.now()
        const entry = { provider: provider.name, model: provider.model, purpose }
        try {
          const data = schema.parse(extractJson(await provider.complete(messages)))
          await log({ ...entry, ok: true, ms: Date.now() - startedAt })
          return { data, provider: provider.name, model: provider.model }
        } catch (error) {
          const message = error.message.slice(0, 500)
          failures.push(`${provider.name}: ${message}`)
          await log({ ...entry, ok: false, error: message, ms: Date.now() - startedAt })
        }
      }

      const error = new Error(`Barcha AI provayderlar yiqildi.\n${failures.join('\n')}`)
      error.status = 502
      throw error
    },
  }
}
