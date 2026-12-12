import HTTP_STATUS from '../constants/httpStatus.js'
import ApiError from '../utils/ApiError.js'

export default function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    })

    if (!result.success) {
      const errors = result.error.issues.map(issue => ({
        field: issue.path.join('.'),
        message: issue.message,
      }))
      return next(new ApiError(HTTP_STATUS.BAD_REQUEST, 'Validation failed', errors))
    }

    if (result.data.body) req.body = result.data.body
    if (result.data.query) req.query = result.data.query
    if (result.data.params) req.params = result.data.params

    return next()
  }
}
