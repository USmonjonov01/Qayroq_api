import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hintResult, reviewResult } from '../src/schemas/ai.js'
import { revealsCode } from '../src/schemas/teaching.js'

test('kod yozilgan javob rad etiladi', () => {
  for (const leak of [
    '```js\nx\n```',
    'Shunday yozing: arr.reduce((a, b) => a + b, 0)',
    'const total = 0 deb boshlang',
    'oxirida return arr[0]; qiling',
    'nums.slice(0, k) ni oling',
    'if (n <= 0) tekshiruvini qo\'shing',
  ]) assert.equal(revealsCode(leak), true, leak)
  assert.equal(hintResult.safeParse({ hint: 'arr.filter(Boolean) qiling', focus: 'x' }).success, false)
})

test('mantiqni tushuntiradigan oddiy matn o\'tadi', () => {
  for (const ok of [
    'reduce metodi bo\'sh massivda nimadan boshlaydi?',
    'map() va forEach() farqini o\'ylab ko\'ring.',
    'Agar (masalan) massiv bo\'sh bo\'lsa, funksiya nima qaytarishi kerak?',
    'let va var scope jihatidan farq qiladi.',
    'Funksiya nima return qilishi kerakligini talabdan qayta o\'qing.',
  ]) assert.equal(revealsCode(ok), false, ok)
  assert.equal(reviewResult.safeParse({ review: 'Chekka holat o\'ylanmagan.', question: 'Nega?' }).success, true)
})
