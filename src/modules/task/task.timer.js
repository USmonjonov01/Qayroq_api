// Signal uzilsa (brauzer yopildi yoki qotdi, kompyuter uxladi), vaqt oxirgi signalda to'xtaydi.
// Brauzer har 15 soniyada signal yuboradi.
const MAX_GAP_MS = 90_000

export const isStale = ({ sessionStartedAt, sessionSeenAt }, now) =>
  Boolean(sessionStartedAt) && now - (sessionSeenAt ?? sessionStartedAt) > MAX_GAP_MS

// Ochiq seansning hisobga o'tadigan soniyalari.
export const sessionSeconds = (assignment, now) => {
  const { sessionStartedAt, sessionSeenAt } = assignment
  if (!sessionStartedAt) return 0
  const end = isStale(assignment, now) ? (sessionSeenAt ?? sessionStartedAt) : now
  return Math.max(0, Math.floor((end - sessionStartedAt) / 1000))
}
