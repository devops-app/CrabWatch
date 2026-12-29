import { NextFunction, Request, Response } from 'express'
import { csrfProtection } from '../../middleware/csrf'
import { createContainer, resetContainer } from '../../services/container'

describe('csrfProtection', () => {
  let req: Partial<Request>
  let res: Partial<Response>
  let next: jest.MockedFunction<NextFunction>

  beforeEach(() => {
    createContainer(
      {} as never,
      {
        corsOrigins: ['https://crabwatch-web.azurewebsites.net', 'http://localhost:3000'],
        frontendUrl: 'https://crabwatch-web.azurewebsites.net',
      } as never,
      {} as never,
      jest.fn() as never
    )
    req = { method: 'POST', headers: {} }
    res = { status: jest.fn().mockReturnThis(), json: jest.fn() }
    next = jest.fn()
  })

  afterEach(() => {
    resetContainer()
  })

  it('allows safe methods', () => {
    req.method = 'GET'
    req.headers = { cookie: 'auth_token=abc', origin: 'https://evil.example' }
    csrfProtection(req as Request, res as Response, next)
    expect(next).toHaveBeenCalled()
  })

  it('allows Bearer-token requests regardless of origin', () => {
    req.headers = { authorization: 'Bearer token', cookie: 'auth_token=abc', origin: 'https://evil.example' }
    csrfProtection(req as Request, res as Response, next)
    expect(next).toHaveBeenCalled()
  })

  it('allows cookie requests without an Origin header (non-browser clients)', () => {
    req.headers = { cookie: 'auth_token=abc' }
    csrfProtection(req as Request, res as Response, next)
    expect(next).toHaveBeenCalled()
  })

  it('allows cookie requests from an allowed origin', () => {
    req.headers = { cookie: 'auth_token=abc', origin: 'https://crabwatch-web.azurewebsites.net' }
    csrfProtection(req as Request, res as Response, next)
    expect(next).toHaveBeenCalled()
  })

  it('rejects cookie requests from a foreign origin', () => {
    req.headers = { cookie: 'auth_token=abc', origin: 'https://evil.example' }
    csrfProtection(req as Request, res as Response, next)
    expect(res.status).toHaveBeenCalledWith(403)
    expect(next).not.toHaveBeenCalled()
  })

  it('rejects cookie requests with a malformed Origin', () => {
    req.headers = { cookie: 'auth_token=abc', origin: 'not a url' }
    csrfProtection(req as Request, res as Response, next)
    expect(res.status).toHaveBeenCalledWith(403)
    expect(next).not.toHaveBeenCalled()
  })

  it('falls back to Referer when Origin is absent', () => {
    req.headers = { cookie: 'auth_token=abc', referer: 'http://localhost:3000/dashboard' }
    csrfProtection(req as Request, res as Response, next)
    expect(next).toHaveBeenCalled()
  })
})
