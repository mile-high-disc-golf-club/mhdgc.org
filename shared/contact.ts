import * as z from 'zod/mini'

// The Content Security Policy blocks the code zod compiles to speed itself up.
// Without this it still works, but reports a violation in the console.
z.config({ jitless: true })

/** The contact form's fields, checked the same way in the browser and the Worker. */
const contactFields = z.object({
  name: z.string().check(
    z.trim(),
    z.minLength(1, 'Enter your name'),
    // The name goes in the email's From header and subject.
    z.maxLength(100, 'Enter a name of 100 characters or fewer'),
  ),
  email: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, 'Enter your email address'),
      z.maxLength(254, 'Enter a valid email address'),
      z.regex(z.regexes.email, 'Enter a valid email address'),
    ),
  comment: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, 'Enter a comment'),
      z.maxLength(5000, 'Enter a comment of 5,000 characters or fewer'),
    ),
})

export type ContactFields = z.infer<typeof contactFields>
/** The first problem with each field that has one. */
export type ContactErrors = Partial<Record<keyof ContactFields, string>>

export function parseContact(
  input: unknown,
): { ok: true; fields: ContactFields } | { ok: false; errors: ContactErrors } {
  const result = contactFields.safeParse(input)
  if (result.success) return { ok: true, fields: result.data }
  const { fieldErrors } = z.flattenError(result.error)
  const errors: ContactErrors = {}
  for (const name of ['name', 'email', 'comment'] as const) {
    const message = fieldErrors[name]?.[0]
    if (message) errors[name] = message
  }
  return { ok: false, errors }
}

/** The JSON body of `POST /api/contact`. */
export type ContactRequest = ContactFields & {
  /** The Turnstile token. */
  token: string
  /** The honeypot: hidden from people, so only a bot fills it in. */
  website: string
}

/**
 * `POST /api/contact`. A 400 with `errors` is a problem with the fields, a 403 a failed
 * Turnstile check, a 429 too many messages and anything else a failure on our side.
 */
export type ContactResponse = { ok: true } | { ok: false; error: string; errors?: ContactErrors }
