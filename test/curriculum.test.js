import assert from 'node:assert/strict'
import { test } from 'node:test'
import { courseView, currentTopic, lessonFor, TRACKS } from '../src/curriculum/index.js'
import { createTaskService } from '../src/modules/task/task.service.js'
import { runScript } from '../src/runner/run.js'

const solved = (title, count, type = 'ALGORITHM') => Array.from({ length: count }, () => ({ task: { type, topic: title } }))
const [first, second] = TRACKS.js.topics

test('mavzu yetarli yechilgandan keyingina almashadi va qadam asta oshadi', () => {
  assert.deepEqual([0, 1, 2, 3].map((n) => currentTopic('js', solved(first.title, n)).step), [1, 1, 2, 2])
  assert.equal(currentTopic('js', solved(first.title, 3)).topic, first)
  assert.equal(currentTopic('js', solved(first.title, 4)).topic, second)
  assert.equal(courseView(solved(first.title, 4)).react.number, 1)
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

test('kunlik to\'plam joriy mavzudan yaratiladi va mavzu nomi AI aytganidan qat\'i nazar saqlanadi', async () => {
  const prompts = []
  const saved = []
  const prisma = {
    assignment: {
      findMany: async ({ where }) => (where.status === 'DONE' ? solved(first.title, 4) : [{ position: 3 }, { position: 4 }, { position: 5 }]),
      create: async () => {},
    },
    task: { findMany: async () => [], create: async ({ data }) => { saved.push(data); return { id: '1', ...data } } },
  }
  const data = {
    type: 'ALGORITHM', topic: 'AI o\'ylab topgan', title: 't', description: 'd', minutes: 5, functionName: 'f',
    starter: 'function f(a) {}', solution: 'const f = (a) => a',
    testCases: [1, 2, 3, 4].map((n) => ({ name: String(n), input: [n], expected: n, hidden: n > 2 })),
  }
  const ai = { askJson: async ({ prompt }) => { prompts.push(prompt); return { data, provider: 'X', model: 'm' } } }

  await createTaskService({ prisma, ai }).createDailySet(new Date())

  assert.deepEqual(saved.map((t) => [t.topic, t.level]), [[second.title, 8], [second.title, 8]])
  assert.match(prompts[0], /Qadam 1\/3/)
  assert.match(prompts[1], /Qadam 2\/3/)
})
