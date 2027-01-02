// Bot matnlari (HTML parse_mode).
export const LETTERS = ['A', 'B', 'C', 'D']
export const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const pre = (code) => (code ? `\n<pre>${escape(code)}</pre>` : '')

export const questionMessage = (q) => {
  const head = `<b>${escape(q.topic)}</b>\n${escape(q.text)}${pre(q.code)}`
  if (q.kind === 'open') return { text: `${head}\n\n✍️ Javobni yozib yuboring.` }
  return {
    text: `${head}\n\n${q.options.map((o, i) => `<b>${LETTERS[i]})</b> ${escape(o)}`).join('\n')}`,
    reply_markup: { inline_keyboard: [q.options.map((_, i) => ({ text: LETTERS[i], callback_data: `a:${q.id}:${i}` }))] },
  }
}

export const resultText = (q, correct) => {
  if (correct) return `✅ To'g'ri.\n${escape(q.explanation)}`
  const right = q.kind === 'quiz' ? `${LETTERS[q.answer]}) ${q.options[q.answer]}` : q.answer
  return `❌ Noto'g'ri. To'g'ri javob:${pre(right)}\n${escape(q.explanation)}`
}

export const HELP = `<b>Qayroq</b>
Kun davomida 3 marta savol yuboraman.

/savol — hozir bitta savol
/holat — bugun nima qoldi
/statistika — natijalar va zaif joylar
/profil — daraja va mavzular`

const weakLines = (weak) =>
  weak.length ? weak.slice(0, 5).map((w) => `• ${escape(w.topic)}${w.notes.length ? `: ${escape(w.notes.at(-1))}` : ''}`).join('\n') : 'Hozircha yo\'q.'

export const statsText = ({ stats, answered, right, weak }) => `<b>Statistika</b>
Bugun: ${stats.today.done}/${stats.today.total}
Kecha: ${stats.yesterday.done}/${stats.yesterday.total}
Ketma-ket kunlar: ${stats.streak}
Bot savollari: ${right}/${answered} to'g'ri

<b>Zaif joylar</b>
${weakLines(weak)}`

export const profileText = ({ levels, current, strong }) => `<b>Profil</b>
${levels.map((l) => `${l.type}: ${l.level} (${l.percent}%)`).join('\n')}

<b>Hozirgi mavzu</b>
JavaScript: ${escape(current.js)}
React: ${escape(current.react)}

<b>Kuchli tomonlar</b>
${strong.length ? strong.map((s) => `• ${escape(s)}`).join('\n') : 'Hali aniqlanmadi.'}`

export const statusText = ({ tasks, debts, answered, asked, appUrl }) => `<b>Bugun</b>
${tasks.length ? tasks.map((t) => `${t.status === 'DONE' ? '✅' : '⬜️'} ${escape(t.task.title)}`).join('\n') : 'Topshiriqlar hali tayyor emas.'}
Qarzlar: ${debts}
Bot savollari: ${answered}/${asked} javob berilgan

${escape(appUrl)}`
