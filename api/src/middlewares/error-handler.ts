import type { ErrorRequestHandler } from 'express'
import { AppError } from '../utils/app-error.js'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error)

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      message: error.message,
    })
    return
  }

  res.status(500).json({
    message: 'Erro interno do servidor.',
  })
}
