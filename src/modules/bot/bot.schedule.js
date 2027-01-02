// Savol vaqtlari: har oraliqda bittadan, daqiqasi sanadan hisoblanadi (server qayta yonsa ham o'zgarmaydi).
import { createHash } from 'node:crypto'

export const WINDOWS = [[9, 12], [13, 17], [18, 22]]

export const slotsFor = (day) =>
  WINDOWS.map(([from, to], i) => ({
    key: `${day}#${i}`,
    minute: from * 60 + (createHash('sha256').update(`${day}#${i}`).digest().readUInt32BE(0) % ((to - from) * 60)),
  }))

// Server uxlab qolgan bo'lsa, o'tib ketganlarning faqat oxirgisi yuboriladi.
export const dueSlot = (now, timeZone) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now).map((p) => [p.type, p.value]),
  )
  const minute = Number(parts.hour) * 60 + Number(parts.minute)
  if (minute >= 23 * 60) return null
  return slotsFor(`${parts.year}-${parts.month}-${parts.day}`).findLast((slot) => slot.minute <= minute) ?? null
}
