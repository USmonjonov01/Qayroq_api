// Kuniga jami 3 ta ishora (barcha topshiriqlar uchun umumiy).
import { todayIn } from '../task/task.service.js'

export const HINTS_PER_DAY = 3

export const createHintQuota = ({ prisma, timeZone, now = () => new Date() }) => {
  const today = () => todayIn(timeZone, now())
  return {
    async left() {
      const row = await prisma.hintUsage.findUnique({ where: { date: today() } })
      return Math.max(0, HINTS_PER_DAY - (row?.count ?? 0))
    },
    // Avval band qilinadi: bir vaqtda kelgan so'rovlar limitdan oshib ketmaydi.
    async take() {
      const date = today()
      await prisma.hintUsage.upsert({ where: { date }, create: { date }, update: {} })
      const { count } = await prisma.hintUsage.updateMany({ where: { date, count: { lt: HINTS_PER_DAY } }, data: { count: { increment: 1 } } })
      return count === 1 ? date : null
    },
    // AI javob bermasa ishora hisobdan yechilmaydi.
    giveBack: (date) => prisma.hintUsage.updateMany({ where: { date, count: { gt: 0 } }, data: { count: { decrement: 1 } } }),
  }
}
