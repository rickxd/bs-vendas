import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../utils/app-error.js'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (
    !(error instanceof ZodError) &&
    (!(error instanceof AppError) || error.statusCode >= 500)
  ) {
    console.error('Erro inesperado durante o processamento da requisição.', {
      method: _req.method,
      path: _req.path,
      error,
    })
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      message: 'Dados inválidos.',
      errors: error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    })
    return
  }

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
