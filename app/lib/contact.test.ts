import { afterEach, expect, test, vi } from 'vitest'

import { sendContactMessage } from './contact'

const message = {
  name: 'Jane',
  email: 'jane@example.com',
  comment: 'Hello',
  token: 't',
  website: '',
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test.each([
  [200, { ok: true }, { status: 'sent' }],
  [400, { ok: false, errors: { name: 'No' } }, { status: 'invalid', errors: { name: 'No' } }],
  [403, { ok: false }, { status: 'unverified' }],
  [429, { ok: false }, { status: 'limited' }],
  [503, { ok: false, error: 'Down' }, { status: 'failed' }],
  [502, '<html>', { status: 'failed' }],
])('turns a %i into an outcome', async (status, body, outcome) => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  const fetch = vi.fn().mockResolvedValue(new Response(text, { status }))
  vi.stubGlobal('fetch', fetch)
  expect(await sendContactMessage(message)).toEqual(outcome)
  expect(fetch).toHaveBeenCalledWith(
    '/api/contact',
    expect.objectContaining({ method: 'POST', body: JSON.stringify(message) }),
  )
})

test('reports a dropped connection as failed', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
  expect(await sendContactMessage(message)).toEqual({ status: 'failed' })
})
