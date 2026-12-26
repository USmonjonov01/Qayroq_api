import { createHash, timingSafeEqual } from 'node:crypto'

const hash = (value) => createHash('sha256').update(value).digest()

// Authorization: Bearer <kalit>
export const requireKey = (key) => (req, res, next) => {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ')
  // Vaqt bo'yicha hujumdan himoya: oddiy === ishlatilmaydi.
  if (scheme !== 'Bearer' || !token || !timingSafeEqual(hash(token), hash(key))) {
    return res.status(401).json({ error: 'Ruxsat yo\'q' })
  }
  next()
}
