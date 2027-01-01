// Baholash va daraja qoidalari. O'zgartirmoqchi bo'lsangiz, shu fayl.
export const START = { ALGORITHM: 8, OUTPUT: 1, REACT: 1, REVIEW: 1 }
// ALGORITHM da kyu kamayishi = o'sish (8 -> 4).
const LIMIT = { ALGORITHM: 4, OUTPUT: 3, REACT: 4, REVIEW: 3 }

const GAIN = { inTime: 20, overtime: 10, failed: -10 }

export const nextSkill = (type, skill, { passed, seconds, minutes }) => {
  const level = skill?.level ?? START[type]
  const gain = !passed ? GAIN.failed : seconds <= minutes * 60 ? GAIN.inTime : GAIN.overtime
  const percent = Math.max(0, (skill?.percent ?? 0) + gain)

  if (percent < 100) return { level, percent }
  if (level === LIMIT[type]) return { level, percent: 100 }
  return { level: type === 'ALGORITHM' ? level - 1 : level + 1, percent: 0 }
}

// Ortiqcha bo'sh joy va qator oxiri farqi xato hisoblanmaydi.
export const normalizeOutput = (text) =>
  text
    .trim()
    .split('\n')
    .map((line) => line.trim())
    .join('\n')