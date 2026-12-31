// Kod alohida Node jarayonida cheklangan environment, fayl ruxsati, vaqt va xotira limiti bilan bajariladi.
// MUHIM: node:vm xavfsizlik chegarasi emas va Node permission modeli tarmoqni izolyatsiya qilmaydi.
// Ishonchsiz foydalanuvchi kodini production'da alohida OS/container sandbox ichida bajarish shart.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

const WORKER = fileURLToPath(new URL('./worker.cjs', import.meta.url))
const PROCESS_TIMEOUT_MS = 10_000
const MAX_OUTPUT = 1_000_000

// Windows'da Node SystemRoot'siz ishga tushmasligi mumkin.
const childEnv = process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}

const runJob = (job) =>
  new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ['--permission', `--allow-fs-read=${WORKER}`, '--max-old-space-size=64', WORKER],
      { env: childEnv, timeout: PROCESS_TIMEOUT_MS, killSignal: 'SIGKILL' },
    )
    let out = ''
    let err = ''
    child.stdout.on('data', (chunk) => {
      out += chunk
      if (out.length > MAX_OUTPUT) child.kill('SIGKILL')
    })
    child.stderr.on('data', (chunk) => (err = (err + chunk).slice(-2_000)))
    child.stdin.on('error', () => {})
    child.on('error', reject)
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(`Kod bajarilmadi (vaqt yoki xotira chegarasi). ${err.trim().slice(-300)}`))
      resolve(JSON.parse(out))
    })
    child.stdin.end(JSON.stringify(job))
  })

// Har bir test uchun { name, hidden, passed, actual?, error? }
export const runTests = async ({ code, functionName, testCases }) => {
  if (!/^[A-Za-z_$][\w$]*$/.test(functionName)) throw new Error(`Noto'g'ri funksiya nomi: ${functionName}`)

  const results = await runJob({ mode: 'tests', code, functionName, inputs: testCases.map((t) => t.input) })

  return testCases.map(({ name, hidden, expected }, index) => {
    const result = results[index]
    if (!result.ok) return { name, hidden, passed: false, error: result.error }
    const actual = JSON.parse(result.output).value
    return { name, hidden, passed: isDeepStrictEqual(actual, expected), actual }
  })
}

// console.log chiqishini qaytaradi: { ok, logs } yoki { ok: false, error }
export const runScript = (code) => runJob({ mode: 'script', code })
