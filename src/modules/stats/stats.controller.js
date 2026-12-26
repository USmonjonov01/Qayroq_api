import { todayIn } from '../task/task.service.js'
import { levelLabel } from '../task/task.view.js'
import { buildStamps, buildStats, dateLabel } from './stats.service.js'

const TYPES = ['ALGORITHM', 'OUTPUT', 'REACT', 'REVIEW']
const START = { ALGORITHM: 8, OUTPUT: 1, REACT: 1, REVIEW: 1 }

export const createStatsController = ({ prisma, timeZone }) => {
  // Bitta foydalanuvchi, kuniga 5 ta yozuv: hammasini o'qish yetarli.
  const loadAssignments = () =>
    prisma.assignment.findMany({
      select: {
        date: true,
        status: true,
        task: { select: { type: true } },
        attempt: { select: { seconds: true, passed: true, pastes: true } },
      },
    })

  return {
    async stats(_req, res) {
      const [assignments, verdicts] = await Promise.all([
        loadAssignments(),
        prisma.verdict.findMany({ orderBy: { date: 'desc' }, take: 10 }),
      ])
      res.json({
        ...buildStats(assignments, todayIn(timeZone)),
        verdictHistory: verdicts.map((v) => ({ date: dateLabel(v.date), text: v.text })),
      })
    },

    async profile(_req, res) {
      const [assignments, skills] = await Promise.all([loadAssignments(), prisma.skill.findMany()])
      const { streak } = buildStats(assignments, todayIn(timeZone)).stats

      res.json({
        profile: {
          name: 'Azizbek',
          role: 'Frontend dasturchi',
          streak,
          solved: assignments.filter((a) => a.attempt?.passed).length,
          levels: TYPES.map((type) => {
            const skill = skills.find((s) => s.type === type)
            return {
              type: type.toLowerCase(),
              level: levelLabel(type, skill?.level ?? START[type]),
              percent: skill?.percent ?? 0,
            }
          }),
        },
        stamps: buildStamps(assignments, skills, streak),
      })
    },
  }
}