// Mavzular yo'li va qiyinlik. Progress alohida saqlanmaydi: yechilgan topshiriqlarning mavzusidan hisoblanadi.
import { JS_TOPICS } from './js.js'
import { REACT_TOPICS } from './react.js'

export const TRACKS = {
  js: { topics: JS_TOPICS, need: 4 },
  react: { topics: REACT_TOPICS, need: 2 },
}
export const trackOf = (type) => (type === 'REACT' ? 'react' : 'js')

const passedOn = (done, track, title) =>
  done.filter(({ task }) => task && task.topic === title && trackOf(task.type) === track).length

// Darajadan ancha past mavzular o'tkazib yuboriladi: 6 kyu odam turlardan qayta boshlamaydi.
const floorOf = (track, kyu) =>
  track === 'js' ? Math.max(0, TRACKS.js.topics.findIndex((topic) => topic.kyu <= kyu + 1)) : 0

// Birinchi tugallanmagan mavzu. Yechilgan eng uzoq mavzudan orqaga qaytilmaydi.
export const currentTopic = (track, done, kyu = 8, strong = new Set()) => {
  const { topics, need } = TRACKS[track]
  const reached = topics.reduce((last, topic, i) => (passedOn(done, track, topic.title) ? i : last), 0)
  const from = Math.max(floorOf(track, kyu), reached)
  // Toza yechib kelayotgan mavzuda bitta kam topshiriq yetadi.
  const required = (title) => (strong.has(`${track}|${title}`) ? need - 1 : need)
  let index = topics.findIndex((topic, i) => i >= from && passedOn(done, track, topic.title) < required(topic.title))
  if (index === -1) index = topics.length - 1
  return { topic: topics[index], index }
}

export const lessonFor = (task) => {
  const { topics } = TRACKS[trackOf(task.type)]
  const index = topics.findIndex((item) => item.title === task.topic)
  if (index === -1) return null
  const { title, intro, points, examples, videos, doc } = topics[index]
  return { title, number: index + 1, total: topics.length, intro, points, examples, videos, doc }
}

export const loadDone = (prisma) =>
  prisma.assignment.findMany({
    where: { status: 'DONE', isTest: false },
    select: { task: { select: { type: true, topic: true } } },
  })
