import { todayIn } from '../task/task.service.js'
import { toTaskView } from '../task/task.view.js'
import { createAttemptService } from './attempt.service.js'

export const createAttemptController = ({ prisma, ai, timeZone }) => {
  const service = createAttemptService({ prisma, ai })

  const sendResult = async (res, id) => {
    const assignment = await prisma.assignment.findUnique({ where: { id }, include: { task: true, attempt: true } })
    if (!assignment?.attempt) return res.status(404).json({ error: 'Natija topilmadi' })

    const { seconds, leaves, pastes, passed, testResults, review, question, explanation } = assignment.attempt
    res.json({
      task: toTaskView(assignment, todayIn(timeZone)),
      attempt: { seconds, leaves, pastes },
      result: { passed, tests: testResults, review, question, explained: explanation !== null },
    })
  }

  return {
    async submit(req, res) {
      await service.submit(req.valid.params.id, req.valid.body)
      await sendResult(res, req.valid.params.id)
    },

    async result(req, res) {
      await sendResult(res, req.valid.params.id)
    },

    async explain(req, res) {
      await service.explain(req.valid.params.id, req.valid.body.explanation)
      res.json({ ok: true })
    },
  }
}