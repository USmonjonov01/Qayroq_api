import express from 'express'
import { z } from 'zod'
import { hashPassword, verifyPassword } from './auth.crypto.js'
import { createToken } from '../../middlewares/auth.js'

const loginSchema = z.object({
  username: z.string().trim().min(3).max(32),
  password: z.string().min(1).max(256),
})
const profileSchema = z.object({
  username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9._-]+$/),
  currentPassword: z.string().min(1).max(256),
  newPassword: z.string().min(12).max(256).optional(),
})

export const createAuthRoutes = ({ prisma, jwtSecret }) => {
  const router = express.Router()

  router.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: 'Username va parolni to‘g‘ri kiriting.' })

    const account = await prisma.adminAccount.findUnique({
      where: { username: parsed.data.username.toLowerCase() },
    })
    const valid = account && await verifyPassword(parsed.data.password, account.passwordHash)
    if (!valid) return res.status(401).json({ error: 'Username yoki parol noto‘g‘ri.' })

    res.json({
      token: createToken(account, jwtSecret),
      admin: { username: account.username },
    })
  })

  router.get('/me', async (req, res) => {
    const token = (req.get('authorization') ?? '').split(' ')[1]
    if (!token) return res.status(401).json({ error: 'Tizimga kiring.' })
    const { verifyToken } = await import('../../middlewares/auth.js')
    const payload = verifyToken(token, jwtSecret)
    if (!payload) return res.status(401).json({ error: 'Sessiya yaroqsiz.' })
    const account = await prisma.adminAccount.findUnique({ where: { id: payload.sub } })
    if (!account || account.tokenVersion !== payload.ver) return res.status(401).json({ error: 'Sessiya bekor qilingan.' })
    res.json({ admin: { username: account.username } })
  })

  router.patch('/profile', async (req, res) => {
    const parsed = profileSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: 'Profil ma’lumotlari noto‘g‘ri.' })
    const account = req.adminAccount
    if (!await verifyPassword(parsed.data.currentPassword, account.passwordHash)) {
      return res.status(401).json({ error: 'Joriy parol noto‘g‘ri.' })
    }

    const username = parsed.data.username.toLowerCase()
    const duplicate = await prisma.adminAccount.findFirst({
      where: { username, NOT: { id: account.id } },
    })
    if (duplicate) return res.status(409).json({ error: 'Bu username band.' })

    const updated = await prisma.adminAccount.update({
      where: { id: account.id },
      data: {
        username,
        ...(parsed.data.newPassword ? { passwordHash: await hashPassword(parsed.data.newPassword) } : {}),
        tokenVersion: { increment: 1 },
      },
    })
    res.json({
      token: createToken(updated, jwtSecret),
      admin: { username: updated.username },
    })
  })

  router.post('/logout', (_req, res) => res.json({ ok: true }))
  return router
}
