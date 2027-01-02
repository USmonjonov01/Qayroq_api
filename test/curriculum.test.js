import assert from 'node:assert/strict'
import { test } from 'node:test'
import { currentTopic, lessonFor, TRACKS } from '../src/curriculum/index.js'
import { createTaskService } from '../src/modules/task/task.service.js'
import { runScript } from '../src/runner/run.js'

const solved = (title, count, type = 'ALGORITHM') => Array.from({ length: count }, () => ({ task: { type, topic: title } }))
const [first, second] = TRACKS.js.topics

test('mavzu yetarli yechilgandan keyin almashadi, darajadan past mavzular o\'tkaziladi', () => {
  assert.equal(currentTopic('js', solved(first.title, 3)).topic, first)
  assert.equal(currentTopic('js', solved(first.title, 4)).topic, second)
  assert.equal(currentTopic('js', [], 7).index, 0)
  assert.equal(currentTopic('js', [], 6).topic.title, 'Massiv asoslari')
  // Daraja pasaysa ham, yechilgan mavzudan orqaga qaytmaydi.
  assert.equal(currentTopic('js', solved(TRACKS.js.topics[5].title, 1), 8).index, 5)
})

test('har bir video ilova ichida ochiladi', () => {
  for (const { videos } of [...TRACKS.js.topics, ...TRACKS.react.topics]) {
    for (const { url } of videos) assert.match(url, /watch\?v=[\w-]{11}$/)
  }
})

test('yo\'ldan tashqaridagi eski mavzuda dars yo\'q', () => {
  assert.equal(lessonFor({ type: 'ALGORITHM', topic: 'eski' }), null)
  assert.equal(lessonFor({ type: 'OUTPUT', topic: first.title }).title, first.title)
  assert.equal(lessonFor({ type: 'OUTPUT', topic: second.title }).number, 2)
})

test('darslardagi har bir JavaScript misoli aytilgan natijani chiqaradi', async () => {
  for (const topic of TRACKS.js.topics) {
    for (const example of topic.examples) {
      const result = await runScript(example.code)
      assert.equal(result.ok, true, `${topic.title} / ${example.title}: ${result.error}`)
      assert.equal(result.logs.join('\n'), example.output, `${topic.title} / ${example.title}`)
    }
  }
})

test('daraja yechganlardan, mavzu yo\'ldan olinadi va mavzu nomi AI aytganidan qat\'i nazar saqlanadi', async () => {
  const prompts = []
  const saved = []
  const prisma = {
    skill: { findMany: async () => [{ type: 'ALGORITHM', level: 6 }] },
    assignment: {
      findMany: async ({ where }) => (where.status === 'DONE' ? solved(first.title, 4) : [{ position: 3 }, { position: 4 }, { position: 5 }]),
      create: async () => {},
    },
    botQuestion: { findMany: async () => [] },
    task: { findMany: async () => [], create: async ({ data }) => { saved.push(data); return { id: '1', ...data } } },
  }
  const data = {
    type: 'ALGORITHM', topic: 'AI o\'ylab topgan', title: 't', description: 'd', minutes: 5, functionName: 'f',
    starter: 'function f(a) {}', solution: 'const f = (a) => a',
    testCases: [1, 2, 3, 4].map((n) => ({ name: String(n), input: [n], expected: n, hidden: n > 2 })),
  }
  const ai = { askJson: async ({ prompt }) => { prompts.push(prompt); return { data, provider: 'X', model: 'm' } } }

  await createTaskService({ prisma, ai }).createDailySet(new Date())

  assert.deepEqual(saved.map((t) => t.level), [6, 6])
  assert.equal(saved[0].topic, 'Massiv asoslari')
  assert.match(prompts[0], /6 kyu/)
})
