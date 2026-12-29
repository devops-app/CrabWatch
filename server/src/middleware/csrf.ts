import { NextFunction, Request, Response } from 'express'
import { getConfig } from '../services/container'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * CSRF defense-in-depth for cookie-authenticated state changes.
 *
 * Bearer-token requests are not CSRF-able (custom headers require a CORS
 * preflight), so only requests that authenticate via the `auth_token`
 * cookie are checked. For those, a state-changing request must carry an
 * `Origin` (or `Referer`) matching an allowed frontend origin — browsers
 * always send `Origin` on cross-origin POST/PUT/PATCH/DELETE, so a
 * cross-site form/fetch cannot forge one. Requests with no `Origin` and
 * no `Referer` (non-browser clients) are allowed through.
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next()
    return
  }
  if (req.headers.authorization) {
    next()
    return
  }
  const cookieHeader = req.headers.cookie || ''
  if (!cookieHeader.includes('auth_token=')) {
    next()
    return
  }

  const origin = req.headers.origin || req.headers.referer
  if (!origin) {
    next()
    return
  }

  let requestOrigin: string
  try {
    requestOrigin = new URL(origin).origin
  } catch {
    res.status(403).json({ success: false, error: 'Forbidden' })
    return
  }

  const allowed = new Set<string>([...getConfig().corsOrigins, getConfig().frontendUrl])
  if (!allowed.has(requestOrigin)) {
    res.status(403).json({ success: false, error: 'Forbidden' })
    return
  }
  next()
}
