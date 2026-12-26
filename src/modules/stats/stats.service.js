// Statistika hisoblari. Kirish: barcha assignment'lar { date, status, task, attempt }.
const DAY = 86_400_000
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']

export const dateLabel = (date) => `${date.getUTCDate()}-${MONTHS[date.getUTCMonth()]}`

const daysAgo = (today, n) => new Date(today.getTime() - n * DAY)
const average = (numbers) => (numbers.length ? numbers.reduce((a, b) => a + b, 0) / numbers.length : 0)

const byDay = (assignments) => {
  const days = new Map()
  for (const a of assignments) {
    const key = a.date.getTime()
    days.set(key, [...(days.get(key) ?? []), a])
  }
  return days
}

const summary = (list = []) => ({
  done: list.filter((a) => a.status === 'DONE').length,
  total: list.length,
  avgSeconds: Math.round(average(list.filter((a) => a.attempt).map((a) => a.attempt.seconds))),
})

// Ketma-ket to'liq bajarilgan kunlar. Bugun hali tugamagan bo'lsa, zanjir uzilmaydi.
const streakOf = (days, today) => {
  const complete = (date) => {
    const list = days.get(date.getTime())
    return Boolean(list) && list.every((a) => a.status === 'DONE')
  }
  let streak = complete(today) ? 1 : 0
  for (let n = 1; complete(daysAgo(today, n)); n += 1) streak += 1
  return streak
}

// Oxirgi 6 haftada yechilgan topshiriqlarning o'rtacha vaqti.
const speedOf = (assignments, today) =>
  [5, 4, 3, 2, 1, 0]
    .map((week) =>
      assignments.filter((a) => {
        const age = Math.floor((today - a.date) / DAY)
        return a.attempt?.passed && Math.floor(age / 7) === week
      }),
    )
    .filter((list) => list.length)
    .map((list, i) => ({
      week: `${i + 1}-hafta`,
      minutes: Math.round(average(list.map((a) => a.attempt.seconds)) / 6) / 10,
    }))

export const buildStats = (assignments, today) => {
  const days = byDay(assignments)
  return {
    stats: {
      today: summary(days.get(today.getTime())),
      yesterday: summary(days.get(daysAgo(today, 1).getTime())),
      streak: streakOf(days, today),
    },
    history: Array.from({ length: 30 }, (_, i) => summary(days.get(daysAgo(today, 29 - i).getTime())).done),
    speed: speedOf(assignments, today),
  }
}

export const buildStamps = (assignments, skills, streak) => {
  const attempts = assignments.filter((a) => a.attempt)
  const solved = attempts.filter((a) => a.attempt.passed)
  const algorithm = skills.find((s) => s.type === 'ALGORITHM')?.level ?? 8

  return [
    { title: 'Birinchi uchqun', rule: 'Birinchi topshiriqni yechish', earned: solved.length >= 1 },
    { title: 'Bir hafta', rule: '7 kun ketma-ket', earned: streak >= 7 },
    { title: 'Toza qo\'l', rule: '20 javob paste urinishisiz', earned: attempts.filter((a) => a.attempt.pastes === 0).length >= 20 },
    { title: 'Ovchi', rule: '10 ta yashirin xato topish', earned: solved.filter((a) => a.task.type === 'REVIEW').length >= 10 },
    { title: '6 kyu', rule: 'Algoritmda 6 kyu darajasi', earned: algorithm <= 6 },
  ]
}