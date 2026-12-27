import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sessionSeconds } from '../src/modules/task/task.timer.js'
import { toTaskView } from '../src/modules/task/task.view.js'

const at = (s) => new Date(1_800_000_000_000 + s * 1000)

test('signal uzilsa vaqt oxirgi signalda to\'xtaydi', () => {
  const session = { sessionStartedAt: at(0), sessionSeenAt: at(60) }
  assert.equal(sessionSeconds(session, at(70)), 70)
  assert.equal(sessionSeconds(session, at(3600)), 60)
  assert.equal(sessionSeconds({ sessionStartedAt: null }, at(10)), 0)
})

test('OUTPUT javobi brauzerga chiqmaydi', () => {
  const task = { type: 'OUTPUT', level: 1, title: 't', description: 'd', starter: 'console.log(6*7)', solution: 'MAXFIY', minutes: 5 }
  assert.doesNotMatch(JSON.stringify(toTaskView({ id: '1', date: at(0), status: 'TODO', task }, at(0))), /MAXFIY/)
})
