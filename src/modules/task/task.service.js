// Kunlik to'plamni yaratish.
import { Prisma } from '@prisma/client'
import { currentTopic, loadDone, trackOf, TRACKS } from '../../curriculum/index.js'
import { loadProfile, planFocus } from '../learning/profile.js'
import { bugJudgement, generatedTask } from '../../schemas/ai.js'
import { buildJudgePrompt, buildPrompt, JUDGE_SYSTEM, SYSTEM } from './task.prompts.js'
import { verifyTask } from './task.verify.js'
import { START } from '../attempt/attempt.rules.js'

export const DAILY_PLAN = ['ALGORITHM', 'ALGORITHM', 'OUTPUT', 'REACT', 'REVIEW']
const MAX_TRIES = 3
export const todayIn = (timeZone, now = new Date()) =>
  new Date(`${new Intl.DateTimeFormat('en-CA', { timeZone }).format(now)}T00:00:00.000Z`)
const json = (value) => (value === null ? Prisma.JsonNull : value)
const toRecord = ({ testCases = [], rubric = [], functionName, starter = '', ...task }, extra) => ({
  ...task, ...extra, starter, rubric, functionName: functionName ?? null,
  testCases: { create: testCases.map((t) => ({ ...t, input: json(t.input), expected: json(t.expected) })) },
})

export const createTaskService = ({ prisma, ai }) => {
  const judge = async (check, offset) => {
    if (!check.ok || check.task.type !== 'REVIEW') return check
    const { data } = await ai.askJson({ purpose: 'REVIEW', schema: bugJudgement, system: JUDGE_SYSTEM, prompt: buildJudgePrompt(check.task), offset })
    return data.obvious ? { ok: false, reason: `Xato juda ko'zga tashlanadi: ${data.reason}` } : check
  }
  const generateVerified = async ({ type, level, topic, known, avoid, focus, strong, offset }) => {
    const reasons = []
    for (let attempt = 0; attempt < MAX_TRIES; attempt += 1) {
      try {
        const { data, provider, model } = await ai.askJson({
          purpose: 'GENERATE', schema: generatedTask, system: SYSTEM,
          prompt: buildPrompt({ type, level, topic, known, avoid, focus, strong }), offset: offset + attempt,
        })
        if (data.type !== type) { reasons.push(`${provider}: noto'g'ri tur ${data.type}`); continue }
        const verified = await verifyTask(data)
        const check = attempt === MAX_TRIES - 1 ? verified : await judge(verified, offset + attempt + 1)
        const saved = await prisma.task.create({ data: toRecord({ ...(check.ok ? check.task : data), topic: topic.title }, {
          level, provider, model, focus: focus?.reason ?? null, status: check.ok ? 'VERIFIED' : 'REJECTED',
        }) })
        if (check.ok) return saved
        reasons.push(`${provider}: ${check.reason}`)
      } catch (error) { reasons.push(error.message) }
    }
    throw new Error(`${type} topshirig'i ${MAX_TRIES} urinishda ham tayyor bo'lmadi:\n${reasons.join('\n')}`)
  }
  const createDailySet = async (date, { onProgress = () => {} } = {}) => {
    const existing = await prisma.assignment.findMany({ where: { date, isTest: false }, select: { position: true } })
    const taken = new Set(existing.map((a) => a.position))
    const done = await loadDone(prisma)
    const profile = await loadProfile(prisma)
    const focuses = planFocus(DAILY_PLAN, profile, date)
    // Daraja oldin yechilgan topshiriqlardan hisoblanib, Skill jadvalida turadi.
    const skills = await prisma.skill.findMany()
    const levelOf = (type) => skills.find((s) => s.type === type)?.level ?? START[type]
    const recent = await prisma.task.findMany({
      where: { status: 'VERIFIED' }, orderBy: { createdAt: 'desc' }, take: 40, select: { title: true },
    })
    const avoid = recent.map((t) => t.title), failed = []
    for (const [index, type] of DAILY_PLAN.entries()) {
      const position = index + 1
      if (taken.has(position)) continue
      const track = trackOf(type)
      const focus = focuses.get(position)
      const current = currentTopic(track, done, levelOf('ALGORITHM'), profile.strong)
      // Zaif joy bo'lsa, shu o'rin unga beriladi; qolganlari mavzular tartibida ketadi.
      const at = focus ? TRACKS[track].topics.findIndex((item) => item.title === focus.topic) : current.index
      const topic = TRACKS[track].topics[at]
      const strong = TRACKS[track].topics.map((item) => item.title).filter((title) => title !== topic.title && profile.strong.has(`${track}|${title}`))
      const level = levelOf(type)
      const known = TRACKS[track].topics.slice(0, at).map((item) => item.title)
      try {
        const task = await generateVerified({ type, level, topic, known, avoid, focus, strong, offset: index })
        await prisma.assignment.create({ data: { taskId: task.id, date, position } })
        avoid.push(task.title)
        onProgress({ position, type, level, title: task.title, provider: task.provider })
      } catch (error) {
        failed.push({ position, type, reason: error.message })
        onProgress({ position, type, level, error: error.message })
      }
    }
    return { existing: taken.size, failed }
  }
  return { createDailySet }
}
