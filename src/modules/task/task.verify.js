// AI yaratgan topshiriqni foydalanuvchiga ko'rsatishdan oldin tekshiradi.
// Qaytaradi: { ok: true, task } yoki { ok: false, reason }.
import { runScript, runTests } from '../../runner/run.js'

const fail = (reason) => ({ ok: false, reason })
const describe = (results) =>
  results
    .filter((r) => !r.passed)
    .map((r) => `${r.name}: ${r.error ?? `chiqdi ${JSON.stringify(r.actual)}`}`)
    .join('; ')
    .slice(0, 500)

// Ba'zi modellar kodni ikki marta escape qiladi: haqiqiy qator o'rniga \n matni keladi.
const unescapeCode = (code) => {
  if (!code || code.includes('\n') || !code.includes('\\n')) return code
  const map = { n: '\n', t: '\t', '"': '"', '\\': '\\' }
  return code.replace(/\\(["\\nt])/g, (_, char) => map[char])
}

// Izoh javobni oshkor qiladi. Satr ichidagi // ga tegilmaydi.
const STRING_OR_COMMENT = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|[ \t]*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*)/g
const stripComments = (code) => code.replace(STRING_OR_COMMENT, (_, string) => string ?? '').trim()

const normalize = (task) => {
  const starter = unescapeCode(task.starter)
  return {
    ...task,
    solution: unescapeCode(task.solution),
    // REACT skeletidagi TODO izohlari qoladi.
    starter: ['REVIEW', 'OUTPUT'].includes(task.type) ? stripComments(starter) : starter,
  }
}

const verifyAlgorithm = async (task) => {
  const reference = await runTests({ ...task, code: task.solution })
  if (reference.some((r) => !r.passed)) return fail(`Namunaviy yechim testdan o'tmadi. ${describe(reference)}`)

  const starter = await runTests({ ...task, code: task.starter })
  if (starter.every((r) => r.passed)) return fail('Boshlang\'ich kodning o\'zi barcha testlardan o\'tyapti')

  return { ok: true, task }
}

// Yashirin xato: to'g'ri yechim hammasidan o'tadi,
// buzilgan kod ochiq testlardan o'tib, yashirinida yiqiladi.
const verifyReview = async (task) => {
  const reference = await runTests({ ...task, code: task.solution })
  if (reference.some((r) => !r.passed)) return fail(`Namunaviy yechim testdan o'tmadi. ${describe(reference)}`)

  const buggy = await runTests({ ...task, code: task.starter })
  if (buggy.some((r) => !r.hidden && !r.passed)) return fail('Xato ochiq testda ko\'rinib qolgan, yashirin emas')
  if (buggy.every((r) => r.passed)) return fail('Buzilgan kod hamma testdan o\'tdi, xato yo\'q')

  return { ok: true, task }
}

const isObjectLine = (line) => {
  try {
    const value = JSON.parse(line)
    return value !== null && typeof value === 'object'
  } catch {
    return false
  }
}

// To'g'ri javobni AI emas, kodning haqiqiy natijasi belgilaydi.
const verifyOutput = async (task) => {
  const result = await runScript(task.starter)
  if (!result.ok) return fail(`Kod xato berdi: ${result.error}`)
  if (result.logs.length === 0) return fail('Kod hech narsa chiqarmadi')
  // Obyekt yoki massiv chiqishi muhitga bog'liq: this yozilsa, sandbox ichki nomlari ko'rinib qoladi.
  if (result.logs.some(isObjectLine)) return fail('Kod obyekt yoki massiv chiqaryapti')
  return { ok: true, task: { ...task, solution: result.logs.join('\n') } }
}

const verifiers = {
  ALGORITHM: verifyAlgorithm,
  REVIEW: verifyReview,
  OUTPUT: verifyOutput,
  // React kodi ishga tushirilmaydi: javob keyin rubric bo'yicha baholanadi.
  REACT: async (task) => ({ ok: true, task }),
}

export const verifyTask = async (task) => {
  try {
    const clean = normalize(task)
    return await verifiers[clean.type](clean)
  } catch (error) {
    return fail(error.message.slice(0, 500))
  }
}