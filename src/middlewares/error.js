import { ZodError } from 'zod'

export const notFound = (_req, res) => res.status(404).json({ error: 'Topilmadi' })

// Express 5: async funksiyadagi xato ham shu yerga keladi, try/catch shart emas.
export const errorHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)

  if (error instanceof ZodError) {
    return res.status(400).json({
      error: 'Ma\'lumot noto\'g\'ri',
      issues: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    })
  }

  const status = error.status ?? 500
  if (status >= 500) console.error(error)
  // Ichki xato tafsiloti brauzerga chiqmaydi.
  res.status(status).json({ error: status >= 500 ? 'Server xatosi' : error.message })
}
