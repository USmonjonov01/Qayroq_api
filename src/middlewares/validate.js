// validate({ params: idParams, body: submitAttemptBody })
// Tekshirilgan qiymatlar req.valid ga yoziladi. Xato bo'lsa ZodError error middleware'ga tushadi.
export const validate = (schemas) => (req, _res, next) => {
  req.valid = {}
  for (const [part, schema] of Object.entries(schemas)) {
    req.valid[part] = schema.parse(req[part])
  }
  next()
}
