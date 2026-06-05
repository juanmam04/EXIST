import type { Request, Response, NextFunction } from 'express'

export interface AuthedRequest extends Request {
  userId: string
}

export function requireUserId(req: Request, res: Response, next: NextFunction) {
  const userId = req.header('x-user-id')
  if (!userId?.trim()) {
    res.status(401).json({ error: 'Missing X-User-Id header.' })
    return
  }
  ;(req as AuthedRequest).userId = userId.trim()
  next()
}
