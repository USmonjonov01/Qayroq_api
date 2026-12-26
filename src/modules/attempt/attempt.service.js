// Test natijasi yagona haqiqat manbai; AI faqat sifat bo'yicha fikr bildiradi.
import { runTests } from '../../runner/run.js'
import { reactReview, reviewResult } from '../../schemas/ai.js'
import { buildReviewPrompt, REVIEW_SYSTEM } from './attempt.prompts.js'
import { nextSkill, normalizeOutput } from './attempt.rules.js'

const FALLBACK = { review: "AI izohi olinmadi. Natija testlar bo'yicha.", question: "Nega aynan shu yechimni tanladingiz?" }
const httpError = (status, message) => Object.assign(new Error(message), { status })

export const createAttemptService = ({ prisma, ai }) => {
  const askReview = (schema, input) => ai.askJson({ purpose: 'REVIEW', schema, system: REVIEW_SYSTEM, prompt: buildReviewPrompt(input) })

  const testResults = async (task, answer) => {
    if (task.type === 'OUTPUT') {
      const passed = normalizeOutput(answer) === normalizeOutput(task.solution)
      return [{ name: 'Kutilgan console.log chiqishi', passed, hidden: false }]
    }
    const results = await runTests({ code: answer, functionName: task.functionName, testCases: task.testCases })
    return results.map(({ name, passed, hidden }) => ({ name, passed, hidden }))
  }

  const grade = async (input) => {
    const { task, answer } = input
    if (task.type === 'REACT') {
      const { data } = await askReview(reactReview, input)
      const results = task.rubric.map((name, i) => ({ name, passed: data.items[i]?.passed === true, hidden: false }))
      return { results, review: data.review, question: data.question }
    }
    const results = await testResults(task, answer)
    try {
      const { data } = await askReview(reviewResult, { ...input, results })
      return { results, ...data }
    } catch (error) {
      console.error('AI izohi olinmadi:', error.message)
      return { results, ...FALLBACK }
    }
  }

  return {
    async submit(id, { answer, leaves = 0, pastes = 0 }, now = new Date()) {
      const assignment = await prisma.assignment.findUnique({
        where: { id },
        include: { task: { include: { testCases: true } }, attempts: { orderBy: { submittedAt: 'desc' }, take: 1 } },
      })
      if (!assignment) throw httpError(404, 'Topshiriq topilmadi')
      if (!assignment.startedAt) throw httpError(409, 'Avval topshiriqni boshlang')
      const activeNow = assignment.sessionStartedAt ? Math.max(0, Math.floor((now - assignment.sessionStartedAt) / 1000)) : 0
      const seconds = assignment.activeSeconds + activeNow
      const { task } = assignment
      const graded = await grade({ task, answer, seconds, leaves, pastes })
      const passed = graded.results.length > 0 && graded.results.every((r) => r.passed)
      const skill = await prisma.skill.findUnique({ where: { type: task.type } })
      const next = nextSkill(task.type, skill, { passed, seconds, minutes: task.minutes })

      await prisma.$transaction([
        prisma.attempt.create({
          data: { assignmentId: id, answer, seconds, leaves, pastes, passed, testResults: graded.results, review: graded.review, question: graded.question },
        }),
        prisma.assignment.update({
          where: { id },
          data: { status: passed ? 'DONE' : 'TODO', activeSeconds: seconds, sessionStartedAt: null },
        }),
        ...(passed ? [prisma.skill.upsert({ where: { type: task.type }, create: { type: task.type, ...next }, update: next })] : []),
      ])
    },

    async explain(id, explanation, attemptId) {
      if (!attemptId) throw httpError(400, 'Urinish identifikatori yuborilmadi')
      const { count } = await prisma.attempt.updateMany({
        where: { id: attemptId, assignmentId: id, explanation: null },
        data: { explanation },
      })
      if (count === 0) throw httpError(409, 'Izoh allaqachon yozilgan yoki urinish topilmadi')
    },
  }
}
