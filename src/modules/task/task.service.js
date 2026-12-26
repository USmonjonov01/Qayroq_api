// Kunlik to'plam: yaratish -> tekshirish -> bazaga yozish -> kunga biriktirish.
import { Prisma } from '@prisma/client'
import { bugJudgement, generatedTask } from '../../schemas/ai.js'
import { buildJudgePrompt, buildPrompt, JUDGE_SYSTEM, SYSTEM } from './task.prompts.js'
import { verifyTask } from './task.verify.js'

// position 1..5
export const DAILY_PLAN = ['ALGORITHM', 'ALGORITHM', 'OUTPUT', 'REACT', 'REVIEW']
const START_LEVEL = { ALGORITHM: 8, OUTPUT: 1, REACT: 1, REVIEW: 1 }
const MAX_TRIES = 3

// TIMEZONE bo'yicha bugungi sana, @db.Date ustuniga mos.
export const todayIn = (timeZone, now = new Date()) =>
  new Date(`${new Intl.DateTimeFormat('en-CA', { timeZone }).format(now)}T00:00:00.000Z`)

const json = (value) => (value === null ? Prisma.JsonNull : value)

const toRecord = ({ testCases = [], rubric = [], functionName, starter = '', ...task }, extra) => ({
  ...task,
  ...extra,
  starter,
  rubric,
  functionName: functionName ?? null,
  testCases: { create: testCases.map((t) => ({ ...t, input: json(t.input), expected: json(t.expected) })) },
})

export const createTaskService = ({ prisma, ai }) => {
  // Testlar xato borligini ko'rsatadi, yashirinligini esa boshqa provayder baholaydi.
  const judge = async (check, offset) => {
    if (!check.ok || check.task.type !== 'REVIEW') return check
    const { data } = await ai.askJson({
      purpose: 'REVIEW',
      schema: bugJudgement,
      system: JUDGE_SYSTEM,
      prompt: buildJudgePrompt(check.task),
      offset,
    })
    return data.obvious ? { ok: false, reason: `Xato juda ko'zga tashlanadi: ${data.reason}` } : check
  }

  const generateVerified = async ({ type, level, avoid, offset }) => {
    const reasons = []
    for (let attempt = 0; attempt < MAX_TRIES; attempt += 1) {
      try {
        const { data, provider, model } = await ai.askJson({
          purpose: 'GENERATE',
          schema: generatedTask,
          system: SYSTEM,
          prompt: buildPrompt({ type, level, avoid }),
          offset: offset + attempt, // har urinishda boshqa provayder
        })
        if (data.type !== type) {
          reasons.push(`${provider}: noto'g'ri tur ${data.type}`)
          continue
        }

        const verified = await verifyTask(data)
        // Oxirgi urinishda hakam chaqirilmaydi: mashina tekshiruvidan o'tgan topshiriq yetarli.
        const isLast = attempt === MAX_TRIES - 1
        const check = isLast ? verified : await judge(verified, offset + attempt + 1)
        const record = toRecord(check.ok ? check.task : data, {
          level,
          provider,
          model,
          status: check.ok ? 'VERIFIED' : 'REJECTED',
        })
        const saved = await prisma.task.create({ data: record })
        if (check.ok) return saved
        reasons.push(`${provider}: ${check.reason}`)
      } catch (error) {
        reasons.push(error.message)
      }
    }
    throw new Error(`${type} topshirig'i ${MAX_TRIES} urinishda ham tayyor bo'lmadi:\n${reasons.join('\n')}`)
  }

  return {
    // Takror ishga tushirsa bo'ladi: faqat yetishmayotgan o'rinlar to'ldiriladi.
    async createDailySet(date, { onProgress = () => {} } = {}) {
      const existing = await prisma.assignment.findMany({ where: { date }, select: { position: true } })
      const taken = new Set(existing.map((a) => a.position))
      const skills = await prisma.skill.findMany()
      const recent = await prisma.task.findMany({
        where: { status: 'VERIFIED' },
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: { title: true },
      })
      const avoid = recent.map((t) => t.title)
      const failed = []

      for (const [index, type] of DAILY_PLAN.entries()) {
        const position = index + 1
        if (taken.has(position)) continue

        const level = skills.find((s) => s.type === type)?.level ?? START_LEVEL[type]
        try {
          const task = await generateVerified({ type, level, avoid, offset: index })
          await prisma.assignment.create({ data: { taskId: task.id, date, position } })
          avoid.push(task.title)
          onProgress({ position, type, level, title: task.title, provider: task.provider })
        } catch (error) {
          // Bittasi yiqilsa, qolganlari baribir yaratiladi.
          failed.push({ position, type, reason: error.message })
          onProgress({ position, type, level, error: error.message })
        }
      }

      return { existing: taken.size, failed }
    },
  }
}