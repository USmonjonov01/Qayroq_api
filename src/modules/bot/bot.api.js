// Telegram Bot API: kutubxonasiz, fetch bilan.
import { createHash } from 'node:crypto'

export const createTelegram = (token) => {
  const call = async (method, body = {}, timeoutMs = 20_000) => {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
    const data = await response.json().catch(() => ({}))
    // Token xato matniga tushmasligi uchun faqat Telegram izohi olinadi.
    if (!data.ok) throw new Error(`Telegram ${method}: ${data.description ?? response.status}`)
    return data.result
  }
  return { call }
}

const COMMANDS = [
  { command: 'savol', description: 'Hozir bitta savol' },
  { command: 'holat', description: 'Bugun nima qoldi' },
  { command: 'statistika', description: 'Natijalar va zaif joylar' },
  { command: 'profil', description: 'Daraja va mavzular' },
]

// Server manzili bo'lsa webhook (uxlagan serverni ham uyg'otadi), lokalda BOT_POLLING=1.
export const startTransport = ({ env, telegram, bot }) => {
  const secret = createHash('sha256').update(`telegram:${env.CRON_SECRET}`).digest('hex')
  const url = env.PUBLIC_URL ?? env.RENDER_EXTERNAL_URL
  let stopped = false

  const poll = async () => {
    let offset = 0
    while (!stopped) {
      try {
        for (const update of await telegram.call('getUpdates', { offset, timeout: 30 }, 40_000)) {
          offset = update.update_id + 1
          await bot.handle(update)
        }
      } catch (error) {
        console.error(error.message)
        await new Promise((resolve) => setTimeout(resolve, 5_000))
      }
    }
  }

  const start = async () => {
    if (env.BOT_POLLING === '1') {
      await telegram.call('deleteWebhook')
      poll()
    } else if (url) {
      await telegram.call('setWebhook', { url: new URL('/telegram/webhook', url).href, secret_token: secret, allowed_updates: ['message', 'callback_query'] })
    } else return console.log('Telegram bot o\'chiq: PUBLIC_URL ham, BOT_POLLING ham yo\'q.')
    await telegram.call('setMyCommands', { commands: COMMANDS })
  }
  start().catch((error) => console.error('Telegram bot ulanmadi:', error.message))

  return { secret, stop: () => { stopped = true } }
}
