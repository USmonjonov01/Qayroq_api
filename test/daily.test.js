import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDailyScheduler } from '../src/jobs/scheduler.js'
import { createAttemptService } from '../src/modules/attempt/attempt.service.js'
import { describeCodeState } from '../src/modules/attempt/hint.context.js'

const setup = ({ count = 0, failed = [] } = {}) => {
  const calls = []
  let time = new Date('2026-12-27T05:00:00Z')
  const scheduler = createDailyScheduler({
    prisma: { assignment: { count: async () => count } },
    generator: { createDailySet: async (date) => { calls.push(date.toISOString().slice(0, 10)); return { failed } } },
    timeZone: 'Asia/Tashkent',
    now: () => time,
  })
  return { scheduler, calls, setTime: (value) => { time = new Date(value) } }
}

test('yangi kunda to\'plam yaratiladi, parallel chaqiruv ikki marta yaratmaydi', async () => {
  const { scheduler, calls } = setup()
  await Promise.all([scheduler.ensure(), scheduler.ensure()])
  assert.deepEqual(calls, ['2026-12-27'])
})

test('to\'liq to\'plam qayta yaratilmaydi', async () => {
  const { scheduler, calls } = setup({ count: 5 })
  await scheduler.ensure()
  assert.equal(calls.length, 0)
})

test('xatodan keyin tanaffus bor; majburiy chaqiruv va yangi kun uni chetlab o\'tadi', async () => {
  const { scheduler, calls, setTime } = setup({ failed: [{ type: 'REACT', reason: 'offline' }] })
  await scheduler.ensure()
  await scheduler.ensure()
  assert.equal(calls.length, 1)
  assert.match(scheduler.status().error, /1 ta/)
  await scheduler.ensure({ force: true })
  setTime('2026-12-27T19:01:00Z') // Toshkentda 28-dekabr 00:01
  await scheduler.ensure()
  assert.deepEqual(calls, ['2026-12-27', '2026-12-27', '2026-12-28'])
})

const hintSetup = (askJson) => {
  const usage = { count: 0 }
  let assignment = { id: 'a', status: 'TODO', sessionStartedAt: new Date(), sessionHints: [], task: { type: 'OUTPUT', title: 't', description: 'd', starter: 'console.log(1)', solution: '1', testCases: [] } }
  const prisma = {
    assignment: { findUnique: async () => assignment, update: async ({ data }) => (assignment = { ...assignment, ...data }) },
    hintUsage: {
      findUnique: async () => usage,
      upsert: async () => usage,
      updateMany: async ({ where, data }) => {
        if (data.count.increment && !(usage.count < where.count.lt)) return { count: 0 }
        usage.count += data.count.increment ?? -data.count.decrement
        return { count: 1 }
      },
    },
  }
  return { service: createAttemptService({ prisma, ai: { askJson }, timeZone: 'Asia/Tashkent' }), usage }
}

test('kuniga 3 ta ishora, to\'rtinchisi rad etiladi', async () => {
  const { service } = hintSetup(async () => ({ data: { hint: 'h', focus: 'f' } }))
  for (const left of [2, 1, 0]) assert.equal((await service.hint('a', '2')).left, left)
  await assert.rejects(service.hint('a', '2'), { status: 429 })
})

test('AI javob bermasa ishora hisobdan yechilmaydi', async () => {
  const { service, usage } = hintSetup(async () => { throw new Error('offline') })
  await assert.rejects(service.hint('a', '2'))
  assert.equal(usage.count, 0)
})

test('ishora konteksti yiqilgan testni ko\'rsatadi, yashirin qiymatni bermaydi', async () => {
  const state = await describeCodeState({
    type: 'ALGORITHM', functionName: 'f',
    testCases: [
      { name: 'ochiq', input: [1], expected: 2, hidden: false },
      { name: 'sirli', input: [777], expected: 778, hidden: true },
    ],
  }, 'const f = (n) => n')
  assert.match(state, /kutilgan 2, chiqdi 1/)
  assert.doesNotMatch(state, /777|sirli/)
})
