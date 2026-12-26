import { todayIn } from './task.service.js'
import { toTaskView } from './task.view.js'
const include = { task: { include: { testCases: { where: { hidden: false }, take: 3 } } }, attempts: { orderBy: { submittedAt: 'desc' }, take: 1 } }

export const createTaskController = ({ prisma, timeZone }) => ({
  async today(_req, res) {
    const today = todayIn(timeZone)
    const [tasks, unfinished, verdict] = await Promise.all([
      prisma.assignment.findMany({ where: { date: today }, include, orderBy: { position: 'asc' } }),
      prisma.assignment.findMany({ where: { date: { lt: today }, status: { not: 'DONE' } }, include, orderBy: [{ date: 'desc' }, { position: 'asc' }], take: 10 }),
      prisma.verdict.findFirst({ orderBy: { date: 'desc' } }),
    ])
    res.json({
      tasks: tasks.map((a) => toTaskView(a, today)),
      unfinished: unfinished.map((a) => toTaskView(a, today)),
      verdict: { text: verdict?.text ?? "Hali xulosa yo'q. Avval topshiriqlarni yeching." },
    })
  },
  async getOne(req, res) {
    const assignment = await prisma.assignment.findUnique({
      where: { id: req.valid.params.id },
      include: { task: { include: { testCases: { where: { hidden: false }, take: 3 } } }, attempts: { orderBy: { submittedAt: 'desc' }, take: 1 } },
    })
    if (!assignment) return res.status(404).json({ error: 'Topshiriq topilmadi' })
    res.json(toTaskView(assignment, todayIn(timeZone)))
  },
  async start(req, res) {
    const { id } = req.valid.params
    const now = new Date()
    await prisma.assignment.updateMany({
      where: { id, sessionStartedAt: null, status: { not: 'DONE' } },
      data: { startedAt: { set: now }, sessionStartedAt: now },
    })
    const assignment = await prisma.assignment.findUnique({ where: { id } })
    if (!assignment) return res.status(404).json({ error: 'Topshiriq topilmadi' })
    if (assignment.status === 'DONE') return res.status(409).json({ error: "Topshiriq muvaffaqiyatli yakunlangan." })
    const seconds = assignment.activeSeconds + (assignment.sessionStartedAt ? Math.max(0, Math.floor((now - assignment.sessionStartedAt) / 1000)) : 0)
    res.json({ startedAt: assignment.startedAt, seconds, active: Boolean(assignment.sessionStartedAt) })
  },
  async pause(req, res) {
    const { id } = req.valid.params
    const assignment = await prisma.assignment.findUnique({ where: { id } })
    if (!assignment) return res.status(404).json({ error: 'Topshiriq topilmadi' })
    if (!assignment.sessionStartedAt) return res.json({ seconds: assignment.activeSeconds, active: false })
    const now = new Date()
    const elapsed = Math.max(0, Math.floor((now - assignment.sessionStartedAt) / 1000))
    await prisma.assignment.updateMany({
      where: { id, sessionStartedAt: assignment.sessionStartedAt },
      data: { activeSeconds: { increment: elapsed }, sessionStartedAt: null },
    })
    const updated = await prisma.assignment.findUnique({ where: { id }, select: { activeSeconds: true } })
    res.json({ seconds: updated.activeSeconds, active: false })
  },
})
