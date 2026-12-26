// Bazadagi yozuvni brauzerga xavfsiz ko'rinishga o'tkazadi.
export const levelLabel = (type, level) => (type === 'ALGORITHM' ? `${level} kyu` : `${level}-daraja`)
export const statusOf = (assignment, today) => {
  if (assignment.status === 'DONE') return 'done'
  return assignment.date < today ? 'missed' : 'todo'
}
export const toTaskView = (assignment, today) => {
  const { task } = assignment
  const latest = assignment.attempts?.[0] ?? assignment.attempt ?? null
  const isOutput = task.type === 'OUTPUT'
  const examples = (task.testCases ?? []).filter((test) => !test.hidden).slice(0, 3).map((test) => ({
    input: test.input, expected: test.expected, name: test.name,
  }))
  return {
    id: assignment.id, type: task.type.toLowerCase(), level: levelLabel(task.type, task.level),
    title: task.title, minutes: task.minutes, status: statusOf(assignment, today),
    spent: latest?.seconds ?? assignment.activeSeconds ?? null,
    description: isOutput ? `${task.description}\n\n${task.starter}` : task.description,
    starter: isOutput ? '' : task.starter,
    examples: isOutput ? [{ name: 'Kutilgan console.log chiqishi', expected: task.solution }] : examples,
    attemptsCount: assignment.attempts?.length ?? (latest ? 1 : 0),
    canRetry: assignment.status !== 'DONE',
  }
}
