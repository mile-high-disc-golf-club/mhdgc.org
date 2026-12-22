import type { ContactErrors, ContactRequest, ContactResponse } from '~/../shared/contact'

export type ContactOutcome =
  | { status: 'sent' }
  /** The Worker found a problem with the fields. */
  | { status: 'invalid'; errors: ContactErrors }
  /** The Turnstile check failed, or its token expired. */
  | { status: 'unverified' }
  | { status: 'limited' }
  | { status: 'failed' }

/** Sends a contact form message through the Worker. Never throws. */
export async function sendContactMessage(message: ContactRequest): Promise<ContactOutcome> {
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    })
    if (response.status === 403) return { status: 'unverified' }
    if (response.status === 429) return { status: 'limited' }
    const body = (await response.json()) as ContactResponse
    if (body.ok) return { status: 'sent' }
    if (body.errors) return { status: 'invalid', errors: body.errors }
    throw new Error(`/api/contact: ${String(response.status)}`)
  } catch (error) {
    console.error(error)
    return { status: 'failed' }
  }
}
