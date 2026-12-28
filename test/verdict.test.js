import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createVerdictJob, NOTHING_DONE } from '../src/jobs/verdict.js'
import { createAttemptService } from '../src/modules/attempt/attempt.service.js'

const TODAY = '2026-12-28T00:00:00.000Z'
const attempt = (at) => ({ id: 'x', submittedAt: new Date(at), testResults: [{ passed: true }], seconds: 30, pastes: 0, leaves: 0, answer: 'a' })

const setup = ({ today = [], yesterday = [], clock = '2026-12-28T05:00:00Z' } = {}) => {
  const verdicts = new Map()
  const updates = []
  let calls = 0
  let time = new Date(clock)
  const prisma = {
    assignment: { findMany: async ({ where }) => (where.date.toISOString() === TODAY ? today : yesterday) },
    attempt: { update: async (args) => updates.push(args) },
    verdict: {
      findUnique: async ({ where }) => verdicts.get(where.date.toISOString()) ?? null,
      upsert: async ({ where, create }) => verdicts.set(where.date.toISOString(), create),
    },
  }
  const ai = { askJson: async () => { calls += 1; return { data: { text: 'Xulosa', weaknesses: [{ position: 1, weakness: 'reduce' }] } } } }
  const job = createVerdictJob({ prisma, ai, timeZone: 'Asia/Tashkent', now: () => time })
  return { job, verdicts, updates, calls: () => calls, setTime: (value) => { time = new Date(value) } }
}

const task = { type: 'ALGORITHM', title: 't', minutes: 5 }
const done = { position: 1, status: 'DONE', task, attempts: [attempt('2026-12-28T04:00:00Z')] }
const open = { position: 2, status: 'TODO', task, attempts: [] }

test('kun tugamagan va topshiriq qolgan bo\'lsa AI chaqirilmaydi', async () => {
  const s = setup({ today: [done, open] })
  await s.job.ensure()
  assert.equal(s.calls(), 0)
})

test('hammasi bajarilganda bitta xulosa yoziladi va zaiflik saqlanadi', async () => {
  const s = setup({ today: [done] })
  await s.job.ensure()
  await s.job.ensure()
  assert.equal(s.calls(), 1)
  assert.equal(s.verdicts.get(TODAY).text, 'Xulosa')
  assert.equal(s.updates[0].data.weakness, 'reduce')
})

test('23:00 dagi xulosa keyin hammasi bajarilsa yangilanadi', async () => {
  const today = [{ ...done, attempts: [attempt('2026-12-28T10:00:00Z')] }, { ...open }]
  const s = setup({ today, clock: '2026-12-28T18:05:00Z' })
  await s.job.ensure()
  assert.equal(s.calls(), 1)
  today[1] = { ...done, position: 2, attempts: [attempt('2026-12-28T18:30:00Z')] }
  s.setTime('2026-12-28T18:31:00Z')
  await s.job.ensure()
  assert.equal(s.calls(), 2)
})

test('kecha hech narsa topshirilmagan bo\'lsa token sarflanmaydi', async () => {
  const s = setup({ yesterday: [open] })
  await s.job.ensure()
  assert.equal(s.calls(), 0)
  assert.equal(s.verdicts.get('2026-12-27T00:00:00.000Z').text, NOTHING_DONE)
})

test('algoritm javobi AI chaqirmasdan tekshiriladi', async () => {
  const rows = []
  const prisma = {
    assignment: {
      findUnique: async () => ({
        startedAt: new Date(), sessionStartedAt: null, activeSeconds: 10, status: 'TODO', sessionHints: [],
        task: { type: 'ALGORITHM', functionName: 'f', minutes: 5, testCases: [{ name: 'a', input: [2], expected: 4, hidden: false }] },
      }),
      update: async () => {},
    },
    attempt: { create: async ({ data }) => rows.push(data) },
    skill: { findUnique: async () => null, upsert: async () => {} },
    $transaction: async (ops) => Promise.all(ops),
  }
  const ai = { askJson: async () => assert.fail('AI chaqirilmasligi kerak') }
  await createAttemptService({ prisma, ai }).submit('id', { answer: 'const f = (n) => n * 2' })
  assert.equal(rows[0].passed, true)
  assert.equal(rows[0].review, null)
})
