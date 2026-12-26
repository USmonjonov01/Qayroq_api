// 4 ta provayderning hammasi OpenAI formatini qabul qiladi, so'rov mantig'i shu yerda.
export const openaiCompatible = ({ name, url, key, model }) => ({
  name,
  model,
  async complete(messages, { timeoutMs = 60_000 } = {}) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model, messages }),
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (!response.ok) {
      const body = await response.text()
      throw new Error(`HTTP ${response.status}: ${body.slice(0, 300)}`)
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content
    if (!content) throw new Error('Bo\'sh javob keldi')
    return content
  },
})
