import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createTaskService, todayIn } from '../src/modules/task/task.service.js'
import { verifyTask } from '../src/modules/task/task.verify.js'
import { runScript, runTests } from '../src/runner/run.js'

const cases = [
  { name: 'oddiy', input: [[1, 2]], expected: 3, hidden: false },
  { name: 'bitta', input: [[5]], expected: 5, hidden: false },
  { name: 'uchta', input: [[1, 1, 1]], expected: 3, hidden: true },
  { name: 'bo\'sh', input: [[]], expected: 0, hidden: true },
]
const good = 'const sum = (a) => a.reduce((x, y) => x + y, 0)'
const hiddenBug = 'const sum = (a) => a.reduce((x, y) => x + y)'
const algorithm = { type: 'ALGORITHM', functionName: 'sum', testCases: cases, solution: good, starter: 'function sum(a) {}' }
const review = { ...algorithm, type: 'REVIEW', starter: hiddenBug }

test('to\'g\'ri algoritm topshirig\'i qabul qilinadi', async () => {
  assert.equal((await verifyTask(algorithm)).ok, true)
})

test('namunaviy yechimi xato topshiriq rad etiladi', async () => {
  assert.equal((await verifyTask({ ...algorithm, solution: 'const sum = () => 0' })).ok, false)
})

test('yashirin xatoli kod qabul qilinadi, xatosiz yoki ochiq xatoli rad etiladi', async () => {
  assert.equal((await verifyTask(review)).ok, true)
  assert.equal((await verifyTask({ ...review, starter: good })).ok, false)
  assert.equal((await verifyTask({ ...review, starter: 'const sum = () => 0' })).ok, false)
})

test('OUTPUT javobi haqiqiy chiqishdan olinadi', async () => {
  const code = `console.log('a')
setTimeout(() => console.log('timeout'), 0)
Promise.resolve().then(() => console.log('micro'))
for (var i = 0; i < 2; i++) setTimeout(() => console.log(i), 0)
console.log('b')`
  const result = await verifyTask({ type: 'OUTPUT', starter: code, solution: 'noto\'g\'ri' })
  assert.equal(result.task.solution, 'a\nb\nmicro\ntimeout\n2\n2')
})

test('cheksiz sikl to\'xtatiladi', async () => {
  const [result] = await runTests({ code: 'function f() { while (true) {} }', functionName: 'f', testCases: [cases[0]] })
  assert.equal(result.passed, false)
  assert.match(result.error, /timed out/)
})

test('sandbox ichidan env, require va constructor hiylasi ishlamaydi', async () => {
  for (const code of [
    'console.log(process.env)',
    'require("node:fs")',
    'console.log(this.constructor.constructor("return process")())',
    'console.log(console.log.constructor("return process")())',
  ]) {
    assert.equal((await runScript(code)).ok, false, code)
  }
})

test('todayIn vaqt mintaqasini hisobga oladi', () => {
  const lateUtc = new Date('2026-12-26T20:00:00Z')
  assert.equal(todayIn('Asia/Tashkent', lateUtc).toISOString(), '2026-12-27T00:00:00.000Z')
})

test('kunlik to\'plam: rad etilgan urinishdan keyin qayta yaratadi', async () => {
  const saved = []
  const assignments = []
  const prisma = {
    assignment: { findMany: async () => [{ position: 2 }, { position: 3 }, { position: 4 }, { position: 5 }], create: async ({ data }) => assignments.push(data) },
    botQuestion: { findMany: async () => [] },
    skill: { findMany: async () => [] },
    task: {
      findMany: async () => [],
      create: async ({ data }) => {
        saved.push(data)
        return { id: String(saved.length), ...data }
      },
    },
  }
  const base = { ...algorithm, topic: 't', title: 'Yig\'indi', description: 'd', minutes: 5 }
  const answers = [{ ...base, solution: 'const sum = () => 0' }, base]
  const ai = { askJson: async () => ({ data: answers.shift(), provider: 'X', model: 'm' }) }

  const result = await createTaskService({ prisma, ai }).createDailySet(new Date())

  assert.deepEqual(saved.map((t) => t.status), ['REJECTED', 'VERIFIED'])
  assert.deepEqual(assignments.map((a) => [a.taskId, a.position]), [['2', 1]])
  assert.equal(saved[1].level, 8)
  assert.equal(result.failed.length, 0)
})

test('izohlar olib tashlanadi va ikki marta escape qilingan kod tiklanadi', async () => {
  const starter = `// bo'sh massivda yiqiladi\n${hiddenBug} // xato shu yerda`
  const checked = await verifyTask({ ...review, starter })
  assert.equal(checked.ok, true)
  assert.equal(checked.task.starter, hiddenBug)

  const output = await verifyTask({ type: 'OUTPUT', starter: 'console.log("http://a") /* 1 */\\nconsole.log(2) // 2', solution: 'x' })
  assert.equal(output.task.starter, 'console.log("http://a")\nconsole.log(2)')
  assert.equal(output.task.solution, 'http://a\n2')
})

test('yashirin xato ko\'zga tashlansa, hakam rad etadi', async () => {
  const saved = []
  const prisma = {
    assignment: { findMany: async () => [1, 2, 3, 4].map((position) => ({ position })), create: async () => {} },
    botQuestion: { findMany: async () => [] },
    skill: { findMany: async () => [] },
    task: {
      findMany: async () => [],
      create: async ({ data }) => (saved.push(data), { id: String(saved.length), ...data }),
    },
  }
  const task = { ...review, topic: 't', title: 'Yig\'indi', description: 'd', minutes: 5 }
  const verdicts = [true, false]
  const ai = {
    askJson: async ({ purpose }) => ({
      data: purpose === 'GENERATE' ? task : { obvious: verdicts.shift(), reason: 'r' },
      provider: 'X',
      model: 'm',
    }),
  }

  await createTaskService({ prisma, ai }).createDailySet(new Date())

  assert.deepEqual(saved.map((t) => t.status), ['REJECTED', 'VERIFIED'])
})