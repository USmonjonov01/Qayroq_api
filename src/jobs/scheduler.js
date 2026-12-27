// Bugungi to'plamni o'zi yaratadi. Qarzlar bunga ta'sir qilmaydi: har kuni yangi 5 ta qo'shiladi.
import { DAILY_PLAN, todayIn } from '../modules/task/task.service.js'

export const createDailyScheduler = ({ prisma, generator, timeZone, now = () => new Date(), cooldownMs = 10 * 60_000 }) => {
  let run = null
  let failure = null
  const today = () => todayIn(timeZone, now())
  const lastFailure = () => (failure?.date === today().getTime() ? failure : null)

  const generate = async (date) => {
    try {
      const count = await prisma.assignment.count({ where: { date, isTest: false } })
      if (count >= DAILY_PLAN.length) return (failure = null)
      const { failed } = await generator.createDailySet(date)
      for (const item of failed) console.error(`Kunlik topshiriq yaratilmadi (${item.type}): ${item.reason}`)
      failure = failed.length
        ? { date: date.getTime(), at: now().getTime(), message: `${failed.length} ta topshiriqni AI yaratib bera olmadi.` }
        : null
    } catch (error) {
      console.error('Kunlik topshiriqlar yaratilmadi:', error.message)
      failure = { date: date.getTime(), at: now().getTime(), message: 'Bugungi topshiriqlarni yaratib bo\'lmadi.' }
    }
  }

  return {
    // force: foydalanuvchi o'zi "qayta urinish" bosganda tanaffus kutilmaydi.
    ensure({ force = false } = {}) {
      if (run) return run
      const last = lastFailure()
      if (!force && last && now().getTime() - last.at < cooldownMs) return Promise.resolve()
      run = generate(today()).finally(() => { run = null })
      return run
    },
    status: () => ({ generating: Boolean(run), error: run ? null : (lastFailure()?.message ?? null) }),
  }
}
