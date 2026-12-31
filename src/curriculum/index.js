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

// Birinchi tugallanmagan mavzu. Hammasi tugagan bo'lsa, oxirgisida qoladi.
export const currentTopic = (track, done) => {
  const { topics, need } = TRACKS[track]
  let index = topics.findIndex((topic) => passedOn(done, track, topic.title) < need)
  if (index === -1) index = topics.length - 1
  const passed = passedOn(done, track, topics[index].title)
  return { topic: topics[index], index, passed, need, step: Math.min(3, 1 + Math.floor((passed * 2) / need)) }
}

export const courseView = (done) =>
  Object.fromEntries(Object.keys(TRACKS).map((track) => {
    const { topic, index, passed, need } = currentTopic(track, done)
    return [track, { title: topic.title, number: index + 1, total: TRACKS[track].topics.length, passed: Math.min(passed, need), need }]
  }))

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
