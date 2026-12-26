import { createHmac, timingSafeEqual } from 'node:crypto'

const sign = (value, secret) => createHmac('sha256', secret).update(value).digest('base64url')

export const createToken = (account, secret, now = Date.now()) => {
  const payload = Buffer.from(JSON.stringify({
    sub: account.id,
    ver: account.tokenVersion,
    iat: Math.floor(now / 1000),
    exp: Math.floor(now / 1000) + 60 * 60 * 12,
  })).toString('base64url')
  const input = `v1.${payload}`
  return `${input}.${sign(input, secret)}`
}

export const verifyToken = (token, secret, now = Date.now()) => {
  const parts = token.split('.')
  if (parts.length !== 3 || parts[0] !== 'v1') return null
  const input = `${parts[0]}.${parts[1]}`
  const expected = Buffer.from(sign(input, secret))
  const actual = Buffer.from(parts[2])
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null

  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
    if (!payload.sub || !Number.isInteger(payload.ver) || payload.exp <= Math.floor(now / 1000)) return null
    return payload
  } catch {
    return null
  }
}

export const requireAuth = ({ prisma, jwtSecret }) => async (req, res, next) => {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ')
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Tizimga kiring' })

  const payload = verifyToken(token, jwtSecret)
  if (!payload) return res.status(401).json({ error: 'Sessiya yaroqsiz yoki muddati tugagan' })

  const account = await prisma.adminAccount.findUnique({ where: { id: payload.sub } })
  if (!account || account.tokenVersion !== payload.ver) {
    return res.status(401).json({ error: 'Sessiya bekor qilingan. Qayta kiring.' })
  }

  req.adminAccount = account
  next()
}
