// Bazadagi yozuvni brauzerga yuboriladigan shaklga o'tkazadi.
// solution, testlar va rubric bu yerdan hech qachon chiqmaydi.
export const levelLabel = (type, level) => (type === 'ALGORITHM' ? `${level} kyu` : `${level}-daraja`)

export const statusOf = (assignment, today) => {
  if (assignment.status === 'DONE') return 'done'
  return assignment.date < today ? 'missed' : 'todo'
}

// assignment: include { task: true, attempt: true }
export const toTaskView = (assignment, today) => {
  const { task, attempt } = assignment
  // OUTPUT: kod o'qiladi, javob esa bo'sh muharrirga yoziladi.
  const isOutput = task.type === 'OUTPUT'
  return {
    id: assignment.id,
    type: task.type.toLowerCase(),
    level: levelLabel(task.type, task.level),
    title: task.title,
    minutes: task.minutes,
    status: statusOf(assignment, today),
    spent: attempt?.seconds ?? null,
    description: isOutput ? `${task.description}\n\n${task.starter}` : task.description,
    starter: isOutput ? '' : task.starter,
  }
}