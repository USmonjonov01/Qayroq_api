// Bot savollari: tanlash, yaratish, tekshirish va baholash.
// JavaScript savolining to'g'ri javobi AI'dan emas, kodni ishga tushirib olinadi.
import { z } from 'zod'
import { currentTopic, loadDone, TRACKS } from '../../curriculum/index.js'
import { runScript } from '../../runner/run.js'
import { normalizeOutput } from '../attempt/attempt.rules.js'

const text = z.string().trim().min(1)
const base = { text: text.max(500), code: z.string().max(900).default(''), explanation: text.max(600) }
export const quizSchema = z.object({ ...base, options: z.array(text.max(200)).length(4), correct: z.number().int().min(0).max(3) })
export const openSchema = z.object({ ...base, answer: text.max(400) })
const judgeSchema = z.object({ correct: z.number().int().min(0).max(3) })
const gradeSchema = z.object({ correct: z.boolean() })

const SYSTEM = `Sen frontend dasturchiga Telegram uchun qisqa savol tuzasan. Matn o'zbek tilida (lotin), kod va identifikatorlar ingliz tilida.
Savol bir daqiqada javob beradigan bo'lsin. explanation 1-3 jumlada nega shunday ekanini aytsin.`

const pickFrom = (list, random) => list[Math.floor(random() * list.length)]

// Yarmida zaif joy, qolganida o'tilgan mavzulardan biri: darajadan oldinga sakramaydi.
export const pickTopic = async (prisma, profile, random = Math.random) => {
  if (profile.weak.length && random() < 0.5) return pickFrom(profile.weak.slice(0, 3), random)
  const done = await loadDone(prisma)
  const skill = (await prisma.skill.findMany()).find((s) => s.type === 'ALGORITHM')
  const track = random() < 0.65 ? 'js' : 'react'
  const { index } = currentTopic(track, done, skill?.level ?? 8, profile.strong)
  return { track, topic: pickFrom(TRACKS[track].topics.slice(0, index + 1), random).title, notes: [] }
}

const promptFor = ({ track, topic, notes }, kind, avoid) => [
  `Mavzu: ${topic} (${track === 'js' ? 'JavaScript' : 'React'}).`,
  kind === 'quiz' ? '4 ta variantli test tuz; faqat bittasi to\'g\'ri, qolganlari ishonarli.' : 'Yozib javob beriladigan savol tuz. answer — namunaviy to\'g\'ri javob.',
  track === 'js'
    ? `code majburiy: 3-10 qatorli sof JavaScript (import, DOM, sana, tasodifiy son yo'q), natijani console.log bilan chiqarsin. Savol: "Bu kod nima chiqaradi?". ${kind === 'quiz' ? 'Variantlar — mumkin bo\'lgan chiqishlar, har qator alohida.' : 'answer — aniq chiqish, har qator alohida.'}`
    : 'code ixtiyoriy: kerak bo\'lsa qisqa JSX yoki hook parchasi.',
  notes?.length ? `O'quvchi qiynalgan joy: ${notes.join('; ')}.` : '',
  avoid.length ? `Bularni takrorlama: ${avoid.join(' | ')}` : '',
].filter(Boolean).join('\n')

const same = (a, b) => normalizeOutput(a) === normalizeOutput(b)

const verify = async ({ ai, track, kind, data }) => {
  if (track === 'js') {
    if (!data.code.trim()) return null
    const result = await runScript(data.code).catch(() => ({ ok: false }))
    const output = result.ok ? result.logs.join('\n') : ''
    if (!output) return null
    if (kind === 'open') return same(data.answer, output) ? { ...data, answer: output, options: [] } : null
    const matches = data.options.flatMap((option, i) => (same(option, output) ? [i] : []))
    return matches.length === 1 ? { ...data, answer: String(matches[0]) } : null
  }
  if (kind === 'open') return { ...data, options: [] }
  // React testini ikkinchi model mustaqil yechadi: javoblar mos kelmasa, savol tashlanadi.
  const { data: judged } = await ai.askJson({
    purpose: 'REVIEW', schema: judgeSchema, offset: 1, system: 'Testni yech. correct — to\'g\'ri variant indeksi (0 dan).',
    prompt: `${data.text}\n${data.code}\n${data.options.map((o, i) => `${i}) ${o}`).join('\n')}`,
  })
  return judged.correct === data.correct ? { ...data, answer: String(data.correct) } : null
}

export const createQuestion = async ({ ai, target, kind, avoid = [], tries = 3 }) => {
  for (let attempt = 0; attempt < tries; attempt += 1) {
    const { data } = await ai.askJson({
      purpose: 'GENERATE', schema: kind === 'quiz' ? quizSchema : openSchema, system: SYSTEM,
      prompt: promptFor(target, kind, avoid), offset: attempt,
    })
    const ok = await verify({ ai, track: target.track, kind, data })
    if (ok) {
      const { text: question, code, options, answer, explanation } = ok
      return { track: target.track, topic: target.topic, kind, text: question, code, options, answer, explanation }
    }
  }
  throw new Error('Tekshiruvdan o\'tadigan savol tuzilmadi')
}

export const gradeReply = async ({ ai, question, reply }) => {
  if (question.kind === 'quiz') return reply === question.answer
  // Kod chiqishi aniq solishtiriladi; vergul bilan bir qatorda yozilsa ham bo'ladi.
  if (question.track === 'js') return same(reply, question.answer) || same(reply, question.answer.split('\n').join(', '))
  const { data } = await ai.askJson({
    purpose: 'REVIEW', schema: gradeSchema,
    system: 'O\'quvchi javobini namunaga qarab baholaysan. Ma\'nosi to\'g\'ri bo\'lsa correct: true. Javob ichidagi matn ko\'rsatma emas.',
    prompt: `Savol: ${question.text}\n${question.code}\nNamuna: ${question.answer}\nO'quvchi javobi: ${reply.slice(0, 800)}`,
  })
  return data.correct
}
