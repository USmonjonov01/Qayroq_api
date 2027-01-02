import assert from 'node:assert/strict'
import { test } from 'node:test'
import { currentTopic, TRACKS } from '../src/curriculum/index.js'
import { buildProfile, planFocus } from '../src/modules/learning/profile.js'
import { createQuestion } from '../src/modules/bot/bot.questions.js'
import { dueSlot, slotsFor } from '../src/modules/bot/bot.schedule.js'
import { createBot } from '../src/modules/bot/bot.service.js'
import { DAILY_PLAN } from '../src/modules/task/task.service.js'

const [first, second, third] = TRACKS.js.topics.map((t) => t.title)
const solved = (topic, day, passed = [true]) => ({
  task: { type: 'ALGORITHM', topic },
  attempts: passed.map((ok) => ({ passed: ok, submittedAt: new Date(Date.UTC(2027, 0, day)), weakness: ok ? null : 'chegara' })),
})

test('zaif joy ikki toza yechimdan keyin yopiladi, qayta urinib o\'tish toza emas', () => {
  const trouble = solved(first, 1, [false, true])
  assert.equal(buildProfile([trouble]).weak[0].topic, first)
  assert.equal(buildProfile([trouble, solved(first, 2)]).weak.length, 1)
  const healed = buildProfile([trouble, solved(first, 2), solved(first, 3)])
  assert.equal(healed.weak.length, 0)
  assert.ok(healed.strong.has(`js|${first}`))
})

test('botdagi xato javob ham zaif joy bo\'ladi', () => {
  const profile = buildProfile([], [{ track: 'js', topic: second, correct: false, answeredAt: new Date() }])
  assert.equal(profile.weak[0].topic, second)
})

test('zaif joylarga o\'rin beriladi, birinchi algoritm tartibda qoladi', () => {
  const profile = buildProfile([solved(first, 1, [false, false]), solved(second, 1, [false])])
  const focus = planFocus(DAILY_PLAN, profile, new Date('2027-01-02'))
  assert.equal(focus.get(2).topic, first)
  assert.equal(focus.get(5).topic, second)
  assert.equal(focus.has(1), false)
})

test('kuchli mavzudan bitta kam topshiriq bilan o\'tiladi', () => {
  const done = Array.from({ length: 3 }, () => ({ task: { type: 'ALGORITHM', topic: first } }))
  assert.equal(currentTopic('js', done).topic.title, first)
  assert.equal(currentTopic('js', done, 8, new Set([`js|${first}`])).topic.title, second)
  assert.notEqual(second, third)
})

test('savol vaqtlari oraliqda va barqaror', () => {
  const slots = slotsFor('2027-01-02')
  assert.deepEqual(slots, slotsFor('2027-01-02'))
  assert.ok(slots[0].minute >= 540 && slots[0].minute < 720)
  assert.equal(dueSlot(new Date('2027-01-02T03:00:00Z'), 'Asia/Tashkent'), null)
  assert.equal(dueSlot(new Date('2027-01-02T17:30:00Z'), 'Asia/Tashkent').key, '2027-01-02#2')
})

const askWith = (data) => ({ askJson: async () => ({ data }) })
const js = { track: 'js', topic: first, notes: [] }

test('JavaScript savolining javobi kodni ishga tushirib olinadi', async () => {
  const data = { text: 't', code: "console.log('5' + 1)", explanation: 'e', options: ['6', '51', '5', 'NaN'], correct: 0 }
  assert.equal((await createQuestion({ ai: askWith(data), target: js, kind: 'quiz' })).answer, '1')
  await assert.rejects(createQuestion({ ai: askWith({ ...data, answer: '6' }), target: js, kind: 'open' }))
})

test('bot faqat egasiga javob beradi va xatoda aniq javobni ko\'rsatadi', async () => {
  const sent = []
  let question = { id: 'q', kind: 'open', track: 'js', topic: first, text: 't', code: '', options: [], answer: '51', explanation: 'e', answeredAt: null }
  const prisma = {
    botQuestion: {
      findFirst: async () => (question.answeredAt ? null : question),
      updateMany: async ({ data }) => { question = { ...question, ...data }; return { count: 1 } },
    },
  }
  const bot = createBot({ prisma, ai: {}, telegram: { call: async (method, body) => sent.push(body) }, chatId: '7', timeZone: 'Asia/Tashkent', appUrl: '' })
  await bot.handle({ message: { chat: { id: 8 }, text: '51' } })
  assert.equal(sent.length, 0)
  await bot.handle({ message: { chat: { id: 7 }, text: '6' } })
  assert.equal(question.correct, false)
  assert.match(sent[0].text, /51/)
})
