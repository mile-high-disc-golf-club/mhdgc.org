import { eventKey, type HealthResponse } from '../shared/api'
import { calendars } from './calendars'
import { sendContactMessage } from './contact'
import { eventCalendar } from './events/ics'
import { type EventsSnapshot, readEvents, SNAPSHOT_KEY, toResponse } from './events/store'
import { json, logSafe } from './responses'

type Handler = (request: Request, env: Env) => Response | Promise<Response>
type Route = { GET: Handler } | { POST: Handler }

// GET handlers also answer HEAD: the runtime drops the body, and uptime
// monitors often send HEAD.
const routes: Partial<Record<string, Route>> = {
  '/api/health': {
    GET: (_request, env) => {
      const body: HealthResponse = {
        ok: true,
        env: env.APP_ENV,
        time: new Date().toISOString(),
      }
      return json(body)
    },
  },
  '/api/events': {
    GET: async (_request, env) => {
      let body
      try {
        body = await readEvents({ kv: env.EVENTS, apiKey: env.GOOGLE_CALENDAR_API_KEY }, calendars)
      } catch (error) {
        console.error('Events: reading them failed.', logSafe(error))
        return json({ ok: false, error: 'Events are unavailable' }, { status: 503 })
      }
      return json(body, {
        headers: {
          // The cron refresh runs every 15 minutes. Browsers reuse a response
          // for 5 minutes, then show it while fetching a new one for 10 more.
          // Incomplete data isn't cached, so the next visit tries again.
          'Cache-Control': body.partial
            ? 'no-store'
            : 'public, max-age=300, stale-while-revalidate=600',
        },
      })
    },
  },
  '/api/contact': { POST: sendContactMessage },
}

// Every /api/* request. Unknown paths get a JSON 404 and known paths called
// with the wrong method get a 405, so API misses never fall through to the
// HTML 404 page.
export async function handleApi(request: Request, env: Env): Promise<Response> {
  const path = new URL(request.url).pathname
  const download = /^\/api\/events\/([^/]+)\.ics$/.exec(path)
  const route: Route | undefined = download ? { GET: calendarDownload } : routes[path]
  if (!route) {
    return json({ ok: false, error: 'Not found' }, { status: 404 })
  }
  if ('GET' in route && (request.method === 'GET' || request.method === 'HEAD'))
    return route.GET(request, env)
  if ('POST' in route && request.method === 'POST') return route.POST(request, env)
  return json(
    { ok: false, error: 'Method not allowed' },
    { status: 405, headers: { Allow: 'GET' in route ? 'GET, HEAD' : 'POST' } },
  )
}

/** Calendar downloads use the cached feed only; no request to Google. */
async function calendarDownload(request: Request, env: Env): Promise<Response> {
  let key: string
  try {
    key = decodeURIComponent(new URL(request.url).pathname.slice('/api/events/'.length, -4))
  } catch {
    return json({ ok: false, error: 'Not found' }, { status: 404 })
  }
  try {
    const snapshot = await env.EVENTS.get<EventsSnapshot>(SNAPSHOT_KEY, 'json')
    const body = snapshot?.version === 1 ? toResponse(snapshot, calendars, new Date()) : null
    const event = body?.events.find((event) => eventKey(event) === key)
    if (!event || !snapshot) return json({ ok: false, error: 'Not found' }, { status: 404 })
    return new Response(eventCalendar(event, snapshot.refreshedAt), {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        // Named for the event, so a browser that saves it doesn't number repeats. The
        // key is a calendar slug and Google's id, but only safe characters are kept.
        'Content-Disposition': `inline; filename="${key.replace(/[^\w-]/g, '')}.ics"`,
        // Cached like /api/events, which the same refresh feeds.
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
      },
    })
  } catch (error) {
    console.error('Events: calendar download failed.', logSafe(error))
    return json({ ok: false, error: 'Events are unavailable' }, { status: 503 })
  }
}
