import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { handleApi } from './api'
import { contactEmail } from './contact'

vi.mock('./calendars', async () => ({
  calendars: (await import('../content/calendars.json')).default,
}))

const send = vi.fn()
const limit = vi.fn()
const verify = vi.fn()
const env = {
  CONTACT_EMAIL: { send },
  CONTACT_RATE_LIMIT: { limit },
  TURNSTILE_SECRET_KEY: 'secret',
} as unknown as Env

const fields = { name: 'Jane Smith', email: 'jane@example.com', comment: 'Hello' }
const message = { ...fields, token: 'token', website: '' }

function post(body: unknown, headers: Record<string, string> = {}) {
  const request = new Request('https://www.mhdgc.org/api/contact', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'CF-Connecting-IP': '203.0.113.7',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  return handleApi(request, env)
}

beforeEach(() => {
  send.mockResolvedValue({ messageId: '1' })
  limit.mockResolvedValue({ success: true })
  verify.mockImplementation(() => Promise.resolve(Response.json({ success: true })))
  vi.stubGlobal('fetch', verify)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

it('emails the club once Turnstile accepts the token', async () => {
  const response = await post(message)
  expect(response.status).toBe(200)
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(await response.json()).toEqual({ ok: true })

  expect(limit).toHaveBeenCalledWith({ key: '203.0.113.7' })
  const [url, init] = verify.mock.calls[0] as [string, { body: string }]
  expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify')
  expect(JSON.parse(init.body)).toEqual({
    secret: 'secret',
    response: 'token',
    remoteip: '203.0.113.7',
  })
  expect(send).toHaveBeenCalledExactlyOnceWith({
    from: { name: 'Jane Smith via MHDGC', email: 'tech@mhdgc.org' },
    to: 'info@mhdgc.org',
    replyTo: 'jane@example.com',
    subject: 'Contact form message from Jane Smith',
    text: 'Name: Jane Smith\nEmail: jane@example.com\n\nHello\n',
  })
})

it('keeps line breaks, control characters and reordering marks out of the headers', () => {
  const { from, subject } = contactEmail({
    ...fields,
    name: 'Jane\r\nBcc: x@example.com\u2028\u202eSmith\0',
  })
  expect(from.name).toBe('Jane Bcc: x@example.com Smith via MHDGC')
  expect(subject).toBe('Contact form message from Jane Bcc: x@example.com Smith')
})

it('returns the fields that need fixing without using up the token', async () => {
  const response = await post({ ...message, email: 'jane' })
  expect(response.status).toBe(400)
  expect(await response.json()).toMatchObject({ errors: { email: 'Enter a valid email address' } })
  expect(verify).not.toHaveBeenCalled()
  expect(send).not.toHaveBeenCalled()
})

it('stops an IP address that sends too many messages', async () => {
  limit.mockResolvedValue({ success: false })
  expect((await post(message)).status).toBe(429)
  expect(verify).not.toHaveBeenCalled()
})

it('turns down a message with the honeypot filled in', async () => {
  expect((await post({ ...message, website: 'https://example.com' })).status).toBe(403)
  expect(send).not.toHaveBeenCalled()
})

it.each([undefined, '', 'a'.repeat(2049)])('turns down the token %j unchecked', async (token) => {
  expect((await post({ ...message, token })).status).toBe(403)
  expect(verify).not.toHaveBeenCalled()
})

it.each([
  ['an expired or reused token', ['timeout-or-duplicate'], 403],
  ['a made-up token', ['invalid-input-response'], 403],
  ['a wrong secret key', ['invalid-input-secret'], 503],
  ['a Turnstile outage', ['internal-error'], 503],
])('sends nothing for %s', async (_case, codes, status) => {
  verify.mockResolvedValue(Response.json({ success: false, 'error-codes': codes }))
  expect((await post(message)).status).toBe(status)
  expect(send).not.toHaveBeenCalled()
})

it('returns 503 when the email fails to send', async () => {
  send.mockRejectedValue(Object.assign(new Error('No'), { code: 'E_RECIPIENT_NOT_ALLOWED' }))
  expect((await post(message)).status).toBe(503)
  expect(console.error).toHaveBeenCalledWith(
    expect.any(String),
    'E_RECIPIENT_NOT_ALLOWED',
    'Error: No',
  )
})

it.each([
  ['{', {}, 400],
  ['null', {}, 400],
  [message, { 'Content-Length': '100000' }, 400],
  [message, { 'Content-Type': 'text/plain' }, 415],
])('rejects the body %j with %j', async (body, headers, status) => {
  expect((await post(body, headers)).status).toBe(status)
  expect(verify).not.toHaveBeenCalled()
})

it('rejects a long body that has no Content-Length, as in a chunked request', async () => {
  expect((await post({ ...message, padding: 'a'.repeat(65_536) })).status).toBe(400)
  expect(verify).not.toHaveBeenCalled()
})

it('only accepts POST', async () => {
  const response = await handleApi(new Request('https://www.mhdgc.org/api/contact'), env)
  expect(response.status).toBe(405)
  expect(response.headers.get('Allow')).toBe('POST')
})
