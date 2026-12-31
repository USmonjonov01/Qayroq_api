// Alohida jarayonda ishlaydi: AI yoki foydalanuvchi kodi shu yerda bajariladi.
// Kirish: stdin'da JSON. Chiqish: stdout'ga bitta JSON.
const vm = require('node:vm')

const TIMEOUT_MS = 1_000

// Sandbox ichidagi yordamchilar. Tashqi (host) obyektlar ichkariga berilmaydi.
const PRELUDE = `
  const __logs = []
  const __timers = []
  const __format = (value) => {
    if (typeof value === 'string') return value
    if (value !== null && typeof value === 'object') return JSON.stringify(value)
    return String(value)
  }
  const __print = (...args) => {
    if (__logs.length < 200) __logs.push(args.map(__format).join(' ').slice(0, 500))
  }
  var console = { log: __print, info: __print, warn: __print, error: __print }
  var module = { exports: {} }
  var exports = module.exports
  var require = function () { throw new Error('require sandbox ichida o\'chirilgan') }
  var __filename = ''
  var __dirname = ''
  var setTimeout = (callback, delay = 0, ...args) =>
    __timers.push({ id: __timers.length + 1, delay, callback, args, done: false })
  var clearTimeout = (id) => { if (__timers[id - 1]) __timers[id - 1].done = true }
  var __clock = 0
  const __nextTimer = () => {
    const next = __timers.filter((t) => !t.done).sort((a, b) => a.delay - b.delay || a.id - b.id)[0]
    if (!next) return false
    next.done = true
    __clock = next.delay
    next.callback(...next.args)
    return true
  }
`

const createContext = () => {
  const context = vm.createContext(Object.create(null), {
    codeGeneration: { strings: false, wasm: false },
    // Har bir ishga tushirishdan keyin Promise navbati bo'shatiladi.
    microtaskMode: 'afterEvaluate',
  })
  const run = (code) => vm.runInContext(code, context, { timeout: TIMEOUT_MS })
  run(PRELUDE)
  return run
}

const message = (error) => String((error && error.message) || error).slice(0, 300)

const runCommonJs = (run, code, afterBody = '') =>
  run(`(function(exports, require, module, __filename, __dirname) {
${code}
${afterBody}
}).call(module.exports, exports, require, module, __filename, __dirname)`)

const runTests = ({ code, functionName, inputs }) =>
  inputs.map((input) => {
    try {
      const run = createContext()
      runCommonJs(run, code, `; globalThis.__qayroqTask = ${functionName};`)
      const args = JSON.stringify(JSON.stringify(input))
      const output = run(`JSON.stringify({ value: globalThis.__qayroqTask(...JSON.parse(${args})) })`)
      return { ok: true, output }
    } catch (error) {
      return { ok: false, error: message(error) }
    }
  })

const runScript = ({ code }) => {
  try {
    const run = createContext()
    runCommonJs(run, code)
    for (let i = 0; i < 100 && run('__nextTimer()'); i += 1);
    return { ok: true, logs: JSON.parse(run('JSON.stringify(__logs)')) }
  } catch (error) {
    return { ok: false, error: message(error) }
  }
}

let raw = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => (raw += chunk))
process.stdin.on('end', () => {
  const job = JSON.parse(raw)
  const result = job.mode === 'tests' ? runTests(job) : runScript(job)
  process.stdout.write(JSON.stringify(result))
})
