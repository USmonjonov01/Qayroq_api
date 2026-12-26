import test from 'node:test'
import assert from 'node:assert/strict'
import { hashPassword, verifyPassword } from '../src/modules/auth/auth.crypto.js'
import { createToken, verifyToken } from '../src/middlewares/auth.js'

test('password hash verifies only the original password', async () => {
  const hash = await hashPassword('a-long-test-password-123')
  assert.equal(await verifyPassword('a-long-test-password-123', hash), true)
  assert.equal(await verifyPassword('wrong-password', hash), false)
})

test('signed admin token verifies and expires', () => {
  const secret = 'a'.repeat(48)
  const now = 1_800_000_000_000
  const token = createToken({ id: 'admin-1', tokenVersion: 2 }, secret, now)
  assert.deepEqual(verifyToken(token, secret, now), {
    sub: 'admin-1',
    ver: 2,
    iat: Math.floor(now / 1000),
    exp: Math.floor(now / 1000) + 60 * 60 * 12,
  })
  assert.equal(verifyToken(token, 'b'.repeat(48), now), null)
  assert.equal(verifyToken(token, secret, now + 13 * 60 * 60 * 1000), null)
})
