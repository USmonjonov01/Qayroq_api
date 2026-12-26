import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)
const KEY_LENGTH = 64

export const hashPassword = async (password) => {
  const salt = randomBytes(16).toString('hex')
  const derived = await scrypt(password, salt, KEY_LENGTH)
  return `scrypt:${salt}:${Buffer.from(derived).toString('hex')}`
}

export const verifyPassword = async (password, storedHash) => {
  const [algorithm, salt, hash] = storedHash.split(':')
  if (algorithm !== 'scrypt' || !salt || !hash) return false
  const expected = Buffer.from(hash, 'hex')
  const actual = Buffer.from(await scrypt(password, salt, KEY_LENGTH))
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
