import { currentTopic, loadDone, TRACKS } from '../../curriculum/index.js'
import { START } from '../attempt/attempt.rules.js'
import { loadProfile } from '../learning/profile.js'
import { buildStats } from '../stats/stats.service.js'
import { levelLabel } from '../task/task.view.js'
import { todayIn } from '../task/task.service.js'
import { HELP, profileText, questionMessage, resultText, statsText, statusText } from './bot.messages.js'
import { createQuestion, gradeReply, pickTopic } from './bot.questions.js'
import { dueSlot } from './bot.schedule.js'

export const createBot = ({ prisma, ai, telegram, chatId, timeZone, appUrl, now = () => new Date(), random = Math.random }) => {
  let asking = null
  const send = (text, extra = {}) => telegram.call('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML', ...extra })
  // Toshkent kuni boshlanishi (UTC+5), bot savollarini sanash uchun.
  const dayStart = () => new Date(todayIn(timeZone, now()).getTime() - 5 * 3_600_000)

  const ask = (slot = null) => {
    asking ??= (async () => {
      if (slot && (await prisma.botQuestion.findUnique({ where: { slot } }))) return
      const profile = await loadProfile(prisma)
      const recent = await prisma.botQuestion.findMany({ orderBy: { askedAt: 'desc' }, take: 15 })
      const target = await pickTopic(prisma, profile, random)
      const kind = recent[0]?.kind === 'quiz' ? 'open' : 'quiz'
      const data = await createQuestion({ ai, target, kind, avoid: recent.map((q) => `${q.text} ${q.code}`.slice(0, 120)) })
      const question = await prisma.botQuestion.create({ data: { ...data, slot, askedAt: now() } })
      const { text, ...extra } = questionMessage(question)
      try {
        await send(text, extra)
      } catch (error) {
        await prisma.botQuestion.delete({ where: { id: question.id } })
        throw error
      }
    })().finally(() => { asking = null })
    return asking
  }

  const answer = async (question, reply) => {
    const correct = await gradeReply({ ai, question, reply })
    // Ikki marta bosilsa, faqat birinchisi hisoblanadi.
    const { count } = await prisma.botQuestion.updateMany({ where: { id: question.id, answeredAt: null }, data: { reply, correct, answeredAt: now() } })
    if (count) await send(resultText(question, correct))
  }

  const loadAll = () => prisma.assignment.findMany({
    where: { isTest: false },
    select: { date: true, status: true, task: { select: { type: true, topic: true, title: true } }, attempts: { select: { seconds: true, passed: true }, orderBy: { submittedAt: 'desc' } } },
  })

  const commands = {
    '/start': () => send(HELP),
    '/savol': async () => {
      await send('Savol tayyorlanyapti...')
      await ask()
    },
    '/statistika': async () => {
      const [assignments, profile, answered, right] = await Promise.all([
        loadAll(), loadProfile(prisma),
        prisma.botQuestion.count({ where: { answeredAt: { not: null } } }),
        prisma.botQuestion.count({ where: { correct: true } }),
      ])
      await send(statsText({ stats: buildStats(assignments, todayIn(timeZone, now())).stats, answered, right, weak: profile.weak }))
    },
    '/profil': async () => {
      const [skills, done, profile] = await Promise.all([prisma.skill.findMany(), loadDone(prisma), loadProfile(prisma)])
      const levelOf = (type) => skills.find((s) => s.type === type)?.level ?? START[type]
      const topicOf = (track) => currentTopic(track, done, levelOf('ALGORITHM'), profile.strong).topic.title
      await send(profileText({
        levels: Object.keys(START).map((type) => ({ type: type.toLowerCase(), level: levelLabel(type, levelOf(type)), percent: skills.find((s) => s.type === type)?.percent ?? 0 })),
        current: { js: topicOf('js'), react: topicOf('react') },
        strong: Object.entries(TRACKS).flatMap(([track, { topics }]) => topics.filter((t) => profile.strong.has(`${track}|${t.title}`)).map((t) => t.title)),
      }))
    },
    '/holat': async () => {
      const today = todayIn(timeZone, now())
      const [assignments, asked, answered] = await Promise.all([
        loadAll(),
        prisma.botQuestion.count({ where: { askedAt: { gte: dayStart() } } }),
        prisma.botQuestion.count({ where: { askedAt: { gte: dayStart() }, answeredAt: { not: null } } }),
      ])
      await send(statusText({
        tasks: assignments.filter((a) => a.date.getTime() === today.getTime()),
        debts: assignments.filter((a) => a.date < today && a.status !== 'DONE').length,
        asked, answered, appUrl,
      }))
    },
  }

  const onButton = async ({ id, data, message }) => {
    await telegram.call('answerCallbackQuery', { callback_query_id: id })
    if (String(message?.chat?.id) !== String(chatId)) return
    const [, questionId, choice] = data?.split(':') ?? []
    const question = questionId && (await prisma.botQuestion.findUnique({ where: { id: questionId } }))
    if (question && !question.answeredAt) await answer(question, choice)
  }

  const onMessage = async ({ chat, text }) => {
    // Bot shaxsiy: boshqa odamga javob bermaydi.
    if (String(chat?.id) !== String(chatId) || !text) return
    const command = text.startsWith('/') ? commands[text.split(/[\s@]/)[0]] : null
    if (command) return command()
    const open = await prisma.botQuestion.findFirst({ where: { kind: 'open', answeredAt: null }, orderBy: { askedAt: 'desc' } })
    if (open) return answer(open, text.trim())
    await send(HELP)
  }

  return {
    async handle(update) {
      try {
        if (update?.callback_query) await onButton(update.callback_query)
        else if (update?.message) await onMessage(update.message)
      } catch (error) {
        console.error('Bot xatosi:', error.message)
        await send('Hozir bajarib bo\'lmadi. Birozdan keyin qayta urinib ko\'ring.').catch(() => {})
      }
    },
    async tick() {
      const slot = dueSlot(now(), timeZone)
      if (slot) await ask(slot.key).catch((error) => console.error('Bot savoli yuborilmadi:', error.message))
    },
  }
}
