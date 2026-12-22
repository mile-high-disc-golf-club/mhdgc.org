import { type ContactFields, type ContactResponse, parseContact } from '../shared/contact'
import { json, logSafe } from './responses'

// The domain is set up to send as tech@, and info@ is a Google Group, so the club
// changes who gets the messages there. wrangler.jsonc limits the binding to both.
const sender = 'tech@mhdgc.org'
const recipient = 'info@mhdgc.org'

const siteverifyUrl = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
// Room for the longest comment in any script, escaped as JSON, and a 2,048-character token.
const maxBodyLength = 64 * 1024

export type ContactEnv = Pick<Env, 'CONTACT_EMAIL' | 'CONTACT_RATE_LIMIT' | 'TURNSTILE_SECRET_KEY'>

/** `POST /api/contact`: checks a contact form message and emails it to the club. */
export async function sendContactMessage(request: Request, env: ContactEnv): Promise<Response> {
  // Cloudflare always sets the header. Only a local request can lack it.
  const ip = request.headers.get('CF-Connecting-IP') ?? ''
  const { success: allowed } = await env.CONTACT_RATE_LIMIT.limit({ key: ip })
  if (!allowed) return fail(429, 'Too many messages')

  // A form on another site can't send JSON here without a CORS preflight, which fails.
  if (!request.headers.get('Content-Type')?.startsWith('application/json'))
    return fail(415, 'Send JSON')
  const body = await readBody(request)
  if (!body) return fail(400, 'Invalid request')

  const parsed = parseContact(body)
  if (!parsed.ok)
    return respond({ ok: false, error: 'Invalid fields', errors: parsed.errors }, { status: 400 })

  // Answered like a failed check rather than as sent, so a person whose browser
  // filled the hidden field finds out that the message didn't go.
  if (body.website) {
    console.warn('Contact: the honeypot was filled in.')
    return fail(403, 'Verification failed')
  }

  try {
    if (!(await verifyToken(body.token, ip, env.TURNSTILE_SECRET_KEY)))
      return fail(403, 'Verification failed')
    await env.CONTACT_EMAIL.send(contactEmail(parsed.fields))
  } catch (error) {
    // Email Sending's errors have a code, such as E_RECIPIENT_NOT_ALLOWED.
    const code = error instanceof Error && 'code' in error ? String(error.code) : ''
    console.error('Contact: sending a message failed.', code, logSafe(error))
    return fail(503, 'Messages are unavailable')
  }
  return respond({ ok: true })
}

/**
 * The visitor's address goes only in Reply-To. As the From address it would spoof
 * their domain and fail DMARC.
 */
export function contactEmail({ name, email, comment }: ContactFields) {
  const safeName = headerText(name)
  return {
    from: { name: `${safeName} via MHDGC`.trim(), email: sender },
    to: recipient,
    replyTo: email,
    subject: `Contact form message from ${safeName || email}`,
    text: `Name: ${safeName}\nEmail: ${email}\n\n${comment}\n`,
  }
}

/** Untrusted text made safe for a header: one line, with no invisible control characters. */
function headerText(text: string): string {
  return (
    text
      // Control characters and line separators, then the marks that reorder text.
      .replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ')
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  )
}

async function readBody(request: Request): Promise<Record<string, unknown> | undefined> {
  if (Number(request.headers.get('Content-Length')) > maxBodyLength) return undefined
  try {
    const text = await request.text()
    // A chunked request has no Content-Length.
    if (text.length > maxBodyLength) return undefined
    const body: unknown = JSON.parse(text)
    return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : undefined
  } catch {
    return undefined
  }
}

// What's wrong with the visitor's token, rather than with our setup or Cloudflare.
const tokenErrors = ['missing-input-response', 'invalid-input-response', 'timeout-or-duplicate']

/** Throws when Turnstile couldn't check the token, so that isn't blamed on the visitor. */
async function verifyToken(token: unknown, ip: string, secret: string): Promise<boolean> {
  if (!secret) throw new Error('TURNSTILE_SECRET_KEY is not set. See the README.')
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  const response = await fetch(siteverifyUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, response: token, ...(ip && { remoteip: ip }) }),
    signal: AbortSignal.timeout(10_000),
  })
  const result = await response.json<{ success: boolean; 'error-codes'?: string[] }>()
  if (result.success) return true
  const codes = result['error-codes'] ?? []
  if (codes.length && codes.every((code) => tokenErrors.includes(code))) return false
  throw new Error(`Turnstile: ${codes.join(', ') || String(response.status)}`)
}

function respond(body: ContactResponse, init?: ResponseInit): Response {
  return json(body, init)
}

function fail(status: number, error: string): Response {
  return respond({ ok: false, error }, { status })
}
