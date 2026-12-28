// Kunlik AI xulosasi: kuniga bitta chaqiruv.
// Qachon: bugungi hamma topshiriq bajarilganda, yoki kun oxirida (23:00 dan keyin, yoki ertasi kuni).
import { todayIn } from '../modules/task/task.service.js'
import { verdictResult } from '../schemas/ai.js'
import { buildVerdictPrompt, VERDICT_SYSTEM } from './verdict.prompts.js'

const DAY = 86_400_000
const EVENING_HOUR = 23
export const NOTHING_DONE = 'Bu kuni birorta ham topshiriqqa javob topshirilmadi.'

export const createVerdictJob = ({ prisma, ai, timeZone, now = () => new Date(), cooldownMs = 10 * 60_000 }) => {
  let run = null
  let failedAt = 0
  const hour = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(now()))

  const write = async (date, isPast) => {
    const assignments = await prisma.assignment.findMany({
      where: { date, isTest: false },
      include: { task: true, attempts: { orderBy: { submittedAt: 'desc' } } },
      orderBy: { position: 'asc' },
    })
    if (!assignments.length) return
    const allDone = assignments.every((a) => a.status === 'DONE')
    if (!isPast && !allDone && hour() < EVENING_HOUR) return

    const saved = await prisma.verdict.findUnique({ where: { date } })
    // Kechqurungi xulosadan keyin qolgani ham bajarilsa, xulosa yangilanadi.
    const last = Math.max(0, ...assignments.flatMap((a) => a.attempts.map((x) => x.submittedAt.getTime())))
    if (saved && !(allDone && saved.createdAt.getTime() < last)) return

    let text = NOTHING_DONE
    if (last) {
      const { data } = await ai.askJson({ purpose: 'VERDICT', schema: verdictResult, system: VERDICT_SYSTEM, prompt: buildVerdictPrompt(assignments) })
      text = data.text
      // Zaif joylar statistikaga ham shu bitta chaqiruvdan tushadi.
      for (const { position, weakness } of data.weaknesses) {
        const attempt = assignments.find((a) => a.position === position)?.attempts[0]
        if (attempt) await prisma.attempt.update({ where: { id: attempt.id }, data: { weakness } })
      }
    }
    const createdAt = now()
    await prisma.verdict.upsert({ where: { date }, create: { date, text, createdAt }, update: { text, createdAt } })
  }

  const check = async () => {
    try {
      const today = todayIn(timeZone, now())
      await write(new Date(today.getTime() - DAY), true)
      await write(today, false)
      failedAt = 0
    } catch (error) {
      failedAt = now().getTime()
      console.error('Kunlik xulosa yozilmadi:', error.message)
    }
  }

  return {
    ensure() {
      if (run) return run
      if (failedAt && now().getTime() - failedAt < cooldownMs) return Promise.resolve()
      run = check().finally(() => { run = null })
      return run
    },
  }
}
