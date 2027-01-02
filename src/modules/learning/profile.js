// O'quvchi profili: qayerda zaif, qayerda kuchli. Yechilgan topshiriqlar va bot javoblaridan hisoblanadi.
import { TRACKS, trackOf } from '../../curriculum/index.js'

// Zaif joy ketma-ket shuncha toza javobdan keyin yopiladi.
export const HEAL = 2
const DAY = 86_400_000

const known = (track, topic) => TRACKS[track]?.topics.some((item) => item.title === topic)

// Bitta topshiriq = bitta voqea: qayta urinib o'tish toza yechim hisoblanmaydi.
const taskEvent = ({ task, attempts = [], sessionHints }) => {
  if (!task) return null
  const hints = [...attempts.flatMap((a) => a.hints ?? []), ...(sessionHints ?? [])]
  if (!attempts.length && !hints.length) return null
  const failed = attempts.filter((a) => !a.passed).length
  const shallow = attempts.filter((a) => a.understood === false).length
  const times = [...attempts.map((a) => a.submittedAt), ...hints.map((h) => h.createdAt)].filter(Boolean)
  return {
    track: trackOf(task.type), topic: task.topic, weight: failed * 2 + hints.length + shallow,
    at: Math.max(0, ...times.map((t) => new Date(t).getTime())),
    notes: [...attempts.map((a) => a.weakness), ...hints.map((h) => h.focus)].filter(Boolean),
  }
}

const botEvent = (q) => ({ track: q.track, topic: q.topic, weight: q.correct ? 0 : 1, at: new Date(q.answeredAt).getTime(), notes: [] })

export const buildProfile = (assignments, questions = []) => {
  const events = [...assignments.map(taskEvent), ...questions.map(botEvent)]
    .filter((event) => event && known(event.track, event.topic))
    .sort((a, b) => a.at - b.at)

  const topics = new Map()
  for (const { track, topic, weight, notes } of events) {
    const key = `${track}|${topic}`
    const item = topics.get(key) ?? { track, topic, score: 0, clean: 0, streak: 0, notes: [] }
    if (weight) {
      item.score += weight
      item.streak = 0
      item.notes.push(...notes)
    } else {
      item.clean += 1
      item.streak += 1
      if (item.streak >= HEAL) {
        item.score = 0
        item.notes = []
      }
    }
    topics.set(key, item)
  }

  const all = [...topics.values()]
  return {
    weak: all.filter((t) => t.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ track, topic, score, notes }) => ({ track, topic, score, notes: [...new Set(notes)].slice(-3) })),
    strong: new Set(all.filter((t) => t.score === 0 && t.clean >= HEAL - 1).map((t) => `${t.track}|${t.topic}`)),
  }
}

const reasonOf = ({ topic, notes }) => (notes.length ? `${topic}: ${notes.at(-1)}` : `${topic}: bu mavzuda qiynalgansiz`)

// Kunlik rejadagi qaysi o'rin zaif joyga beriladi. Qolganlari mavzular tartibida qoladi.
export const planFocus = (plan, profile, date) => {
  const focus = new Map()
  const give = (position, weak) => weak && focus.set(position, { ...weak, reason: reasonOf(weak) })
  const js = profile.weak.filter((w) => w.track === 'js')
  give(plan.lastIndexOf('ALGORITHM') + 1, js[0])
  give(plan.indexOf('REVIEW') + 1, js[1])
  // React kuniga bitta: zaif joy bo'lsa ham, yo'l to'xtab qolmasligi uchun kun oralab.
  if (Math.floor(date.getTime() / DAY) % 2 === 0) give(plan.indexOf('REACT') + 1, profile.weak.find((w) => w.track === 'react'))
  return focus
}

export const loadProfile = async (prisma) => {
  const [assignments, questions] = await Promise.all([
    prisma.assignment.findMany({
      where: { isTest: false },
      select: { sessionHints: true, task: { select: { type: true, topic: true } }, attempts: { select: { passed: true, understood: true, weakness: true, hints: true, submittedAt: true } } },
    }),
    prisma.botQuestion.findMany({ where: { answeredAt: { not: null } }, select: { track: true, topic: true, correct: true, answeredAt: true } }),
  ])
  return buildProfile(assignments, questions)
}
