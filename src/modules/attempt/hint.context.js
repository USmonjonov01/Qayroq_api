// Ishora beruvchi AI ga o'quvchi kodining hozirgi holatini tushuntiradi.
// Namunaviy yechim va yashirin test qiymatlari berilmaydi: ishora javobni oshkor qilmasin.
import { runTests } from '../../runner/run.js'
import { normalizeOutput } from './attempt.rules.js'

const show = (value) => String(JSON.stringify(value)).slice(0, 300)

const outputState = (task, answer) => {
  const mine = normalizeOutput(answer).split('\n')
  const right = normalizeOutput(task.solution).split('\n')
  const wrong = right.findIndex((line, i) => mine[i] !== line)
  if (wrong === -1 && mine.length === right.length) return 'Javob to\'g\'ri, hali topshirilmagan.'
  return `Birinchi xato ${(wrong === -1 ? right.length : wrong) + 1}-qatorda.`
}

export const describeCodeState = async (task, answer) => {
  if (!answer.trim()) return 'Hali javob yozilmagan.'
  if (task.type === 'OUTPUT') return outputState(task, answer)
  if (task.type === 'REACT') return `Kod ishga tushirilmaydi. Baholash mezonlari:\n${task.rubric.join('\n')}`
  try {
    const results = await runTests({ code: answer, functionName: task.functionName, testCases: task.testCases })
    const failed = results.filter((r) => !r.passed)
    const lines = failed.filter((r) => !r.hidden).slice(0, 3).map((r) => {
      const test = task.testCases.find((t) => t.name === r.name)
      return `Kirish ${show(test.input)}: kutilgan ${show(test.expected)}, ${r.error ? `xato: ${r.error}` : `chiqdi ${show(r.actual)}`}`
    })
    const hidden = failed.filter((r) => r.hidden).length
    return [`Testlar: ${results.length - failed.length}/${results.length} o'tdi.`, ...lines, hidden ? `Yana ${hidden} ta yashirin holat yiqilyapti (chekka holatlarni o'ylash kerak).` : ''].filter(Boolean).join('\n')
  } catch (error) {
    return `Kod bajarilmadi: ${error.message}`
  }
}
