import express from 'express'

export const createBotRoutes = ({ bot, secret }) => {
  const router = express.Router()
  router.post('/webhook', (req, res) => {
    if (req.get('x-telegram-bot-api-secret-token') !== secret) return res.sendStatus(401)
    // Telegram javobni uzoq kutmaydi: avval 200, keyin ishlov.
    res.sendStatus(200)
    bot.handle(req.body)
  })
  return router
}
