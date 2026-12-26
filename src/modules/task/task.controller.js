import { todayIn } from './task.service.js'
import { toTaskView } from './task.view.js'

const include = { task: true, attempt: true }

export const createTaskController = ({ prisma, timeZone }) => ({
  // Bugungi 5 topshiriq, qarzlar va oxirgi AI xulosa.
  async today(_req, res) {
    const today = todayIn(timeZone)
    const [tasks, unfinished, verdict] = await Promise.all([
      prisma.assignment.findMany({ where: { date: today }, include, orderBy: { position: 'asc' } }),
      prisma.assignment.findMany({
        where: { date: { lt: today }, status: { not: 'DONE' } },
        include,
        orderBy: [{ date: 'desc' }, { position: 'asc' }],
        take: 10,
      }),
      prisma.verdict.findFirst({ orderBy: { date: 'desc' } }),
    ])

    res.json({
      tasks: tasks.map((a) => toTaskView(a, today)),
      unfinished: unfinished.map((a) => toTaskView(a, today)),
      verdict: { text: verdict?.text ?? 'Hali xulosa yo\'q. Avval topshiriqlarni yeching.' },
    })
  },

  async getOne(req, res) {
    const assignment = await prisma.assignment.findUnique({ where: { id: req.valid.params.id }, include })
    if (!assignment) return res.status(404).json({ error: 'Topshiriq topilmadi' })
    res.json(toTaskView(assignment, todayIn(timeZone)))
  },

  // Taymer serverda: birinchi ochilgan vaqt saqlanadi, qayta ochish uni yangilamaydi.
  async start(req, res) {
    const { id } = req.valid.params
    await prisma.assignment.updateMany({ where: { id, startedAt: null }, data: { startedAt: new Date() } })

    const assignment = await prisma.assignment.findUnique({ where: { id } })
    if (!assignment) return res.status(404).json({ error: 'Topshiriq topilmadi' })

    const seconds = Math.floor((Date.now() - assignment.startedAt.getTime()) / 1000)
    res.json({ startedAt: assignment.startedAt, seconds })
  },
})