import { afterEach, expect, it, vi } from 'vitest'

import { eventKey } from '../shared/api'
import { handleApi } from './api'
import { calendars } from './calendars'
import { type EventsSnapshot, SNAPSHOT_KEY } from './events/store'

vi.mock('./calendars', async () => ({
  calendars: (await import('../content/calendars.json')).default,
}))

const event = {
  id: 'instance',
  title: 'Round',
  start: '2026-12-20T18:00:00Z',
  end: '2026-12-20T20:00:00Z',
  allDay: false,
  cancelled: false,
  location: null,
  description: [],
  url: null,
}
const snapshot: EventsSnapshot = {
  version: 1,
  refreshedAt: '2026-12-09T12:00:00Z',
  calendars: { [calendars[0].id]: { updatedAt: '2026-12-09T12:00:00Z', events: [event] } },
}
const get = vi.fn()
const env = { EVENTS: { get } } as unknown as Env
const path = `/api/events/${eventKey({ ...event, calendar: calendars[0].slug })}.ics`
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
it('serves a cached occurrence as an inline calendar without contacting Google', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-09T12:00:00Z'))
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  get.mockResolvedValue(snapshot)
  try {
    const response = await handleApi(new Request(`https://www.mhdgc.org${path}`), env)
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('text/calendar; charset=utf-8')
    expect(response.headers.get('Content-Disposition')).toBe(
      `inline; filename="${eventKey({ ...event, calendar: calendars[0].slug })}.ics"`,
    )
    expect(response.headers.get('Cache-Control')).toBe(
      'public, max-age=300, stale-while-revalidate=600',
    )
    expect(await response.text()).toContain('SUMMARY:Round')
    expect(get).toHaveBeenCalledWith(SNAPSHOT_KEY, 'json')
    expect(fetch).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})
it.each(['/api/events/missing.ics', '/api/events/%invalid.ics'])(
  'returns 404 for %s',
  async (path) => {
    get.mockResolvedValue(snapshot)
    const response = await handleApi(new Request(`https://www.mhdgc.org${path}`), env)
    expect(response.status).toBe(404)
  },
)
it('rejects writes and permits HEAD on downloads', async () => {
  get.mockResolvedValue(null)
  const post = await handleApi(new Request(`https://www.mhdgc.org${path}`, { method: 'POST' }), env)
  expect(post.status).toBe(405)
  expect(post.headers.get('Allow')).toBe('GET, HEAD')
  const head = await handleApi(new Request(`https://www.mhdgc.org${path}`, { method: 'HEAD' }), env)
  expect(head.status).toBe(404)
})
it('returns 503 for a failed cache read', async () => {
  get.mockRejectedValue(new Error('KV unavailable'))
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  expect((await handleApi(new Request(`https://www.mhdgc.org${path}`), env)).status).toBe(503)
})
