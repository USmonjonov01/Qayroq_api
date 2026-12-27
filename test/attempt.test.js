import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createAttemptService } from '../src/modules/attempt/attempt.service.js'

const makePrisma = () => {
  const state = {
    assignment: {
      id: 'assignment-1',
      startedAt: new Date('2026-12-26T10:00:00Z'),
      sessionStartedAt: null,
      activeSeconds: 35,
      sessionHints: [{ hint: 'Tekshir indeksni', focus: 'Chegara' }],
      status: 'TODO',
      task: { type: 'OUTPUT', title: 'Chiqish', description: '42 ni chiqar', starter: 'console.log(42)', solution: '42', minutes: 5, testCases: [] },
    },
    attempts: [],
    updates: [],
  }
  const prisma = {
    assignment: {
      findUnique: async () => state.assignment,
      update: async ({ data }) => { state.assignment = { ...state.assignment, ...data }; state.updates.push(data); return state.assignment },
    },
    attempt: {
      create: async ({ data }) => { const row = { id: `attempt-${state.attempts.length+1}`, ...data }; state.attempts.push(row); return row },
      findUnique: async ({ where }) => ({ ...state.attempts.find((a) => a.id === where.id), assignment: state.assignment }),
      update: async ({ where, data }) => Object.assign(state.attempts.find((a) => a.id === where.id), data),
      updateMany: async ({ where, data }) => {
        const row = state.attempts.find((a) => a.id === where.id && a.assignmentId === where.assignmentId && !a.feedback)
        if (!row) return { count: 0 }
        Object.assign(row, data)
        return { count: 1 }
      },
    },
    skill: { findUnique: async () => null, upsert: async () => ({}) },
    $transaction: async (operations) => Promise.all(operations),
  }
  return { prisma, state }
}

test('wrong answer is saved as failed and assignment remains retryable', async () => {
  const { prisma, state } = makePrisma()
  const service = createAttemptService({ prisma, ai: { askJson: async () => { throw new Error('offline') } } })
  await service.submit('assignment-1', { answer: '41' }, new Date('2026-12-26T10:00:40Z'))
  assert.equal(state.attempts[0].passed, false)
  assert.equal(state.assignment.status, 'TODO')
  assert.equal(state.assignment.startedAt, null)
  assert.deepEqual(state.attempts[0].hints, [{ hint: 'Tekshir indeksni', focus: 'Chegara' }])
})

test('a later correct retry is stored separately and completes assignment', async () => {
  const { prisma, state } = makePrisma()
  const service = createAttemptService({ prisma, ai: { askJson: async () => { throw new Error('offline') } } })
  await service.submit('assignment-1', { answer: '41' }, new Date('2026-12-26T10:00:40Z'))
  state.assignment.startedAt = new Date('2026-12-26T11:00:00Z')
  state.assignment.sessionStartedAt = new Date('2026-12-26T11:00:00Z')
  await service.submit('assignment-1', { answer: '42' }, new Date('2026-12-26T11:00:20Z'))
  assert.equal(state.attempts.length, 2)
  assert.equal(state.attempts[1].passed, true)
  assert.equal(state.attempts[1].seconds, 20)
  assert.equal(state.assignment.status, 'DONE')
})

test('solution explanation is attached to the exact attempt', async () => {
  const { prisma, state } = makePrisma()
  state.attempts.push({ id: 'attempt-9', assignmentId: 'assignment-1', explanation: null })
  const ai = { askJson: async () => ({ data: { understood: true, feedback: 'To‘g‘ri.' } }) }
  const service = createAttemptService({ prisma, ai })
  await service.explain('assignment-1', 'Men reduce ishlatdim, chunki yig‘indi kerak.', 'attempt-9')
  assert.equal(state.attempts[0].explanation, 'Men reduce ishlatdim, chunki yig‘indi kerak.')
  assert.equal(state.attempts[0].feedback, 'To‘g‘ri.')
})
