// API responses are never cached by browsers or intermediaries. A route that
// should be cached, such as events, sets its own Cache-Control.
export function json(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers)
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'no-store')
  return Response.json(body, { ...init, headers })
}

/**
 * An error's message for the logs, never the error object: a fetch error can
 * carry the request URL, which holds the API key, so any `key=` is masked too.
 */
export function logSafe(error: unknown): string {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  return message.replace(/([?&]key=)[^&\s]+/g, '$1…')
}
