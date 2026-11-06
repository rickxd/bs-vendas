import type { Request, Response } from 'express'

export function getCategories(_req: Request, res: Response) {
  res.json({
    message: 'Controller de categorias funcionando!',
  })
}
