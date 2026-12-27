// Zaif joylar: yiqilgan urinish, olingan ishora va yuzaki izohlar bo'yicha mavzular reytingi.
export const buildWeaknesses = (assignments, limit = 5) => {
  const topics = new Map()

  for (const { task, attempts = [], sessionHints = [] } of assignments) {
    const failed = attempts.filter((a) => !a.passed).length
    const shallow = attempts.filter((a) => a.understood === false).length
    const hints = [...attempts.flatMap((a) => a.hints ?? []), ...(sessionHints ?? [])]
    if (!failed && !shallow && !hints.length) continue

    const item = topics.get(task.topic) ?? { topic: task.topic, type: task.type.toLowerCase(), failed: 0, hints: 0, shallow: 0, notes: [] }
    item.failed += failed
    item.shallow += shallow
    item.hints += hints.length
    item.notes.push(...attempts.map((a) => a.weakness), ...hints.map((h) => h.focus))
    topics.set(task.topic, item)
  }

  const score = (t) => t.failed * 2 + t.hints + t.shallow
  return [...topics.values()]
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit)
    .map(({ notes, ...item }) => ({ ...item, notes: [...new Set(notes.filter(Boolean))].slice(0, 3) }))
}
