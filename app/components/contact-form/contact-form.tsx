import { type SubmitEvent, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import type { ContactErrors, ContactFields, ContactRequest } from '~/../shared/contact'
import { Button, Field, Input, Notice, Spinner, Text, Textarea } from '~/design-system'
import { type ContactOutcome, useHydrated } from '~/lib'
import { socialLinks } from '~/site'

import { TextLink } from '../text-link'
import { Turnstile } from './turnstile'

// `waiting` is a submit before the security check finished, which sends once it does, and
// `blocked` a check that can't load or run. The rest are the Worker's answers.
type Failure = 'waiting' | 'blocked' | 'unverified' | 'limited' | 'failed'

/** Emails the club through `sendMessage`. Once sent, a confirmation takes the form's place. */
export function ContactForm({
  sendMessage,
}: {
  sendMessage: (message: ContactRequest) => Promise<ContactOutcome>
}) {
  const hydrated = useHydrated()
  const [errors, setErrors] = useState<ContactErrors>({})
  const [failure, setFailure] = useState<Failure>()
  const [sending, setSending] = useState(false)
  const [sentTo, setSentTo] = useState<string>()
  const form = useRef<HTMLFormElement>(null)
  const token = useRef<string | null>(null)
  const sendOnToken = useRef(false)
  // `sending` is for the button. This one is current even before React renders again, so a
  // token that arrives right after a submit isn't ignored.
  const busy = useRef(false)
  const [attempt, setAttempt] = useState(0)

  if (sentTo !== undefined) return <Sent email={sentTo} />

  // The errors are on the page before focus moves, so screen readers read the field's.
  function showErrors(form: HTMLFormElement, errors: ContactErrors) {
    flushSync(() => {
      setErrors(errors)
    })
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }

  async function submit(form: HTMLFormElement) {
    if (busy.current) return
    busy.current = true
    setSending(true)
    setFailure(undefined)
    sendOnToken.current = false
    try {
      await checkAndSend(form)
    } catch (error) {
      // The schema didn't load. `sendMessage` never throws.
      console.error(error)
      setFailure('failed')
    }
    busy.current = false
    setSending(false)
  }

  async function checkAndSend(form: HTMLFormElement) {
    const data = new FormData(form)
    // Loaded on submit, since this file is in the script that every page loads, and the
    // schema brings zod with it.
    const { parseContact } = await import('~/../shared/contact')
    const result = parseContact(Object.fromEntries(data))
    if (!result.ok) {
      showErrors(form, result.errors)
      return
    }
    setErrors({})
    if (!token.current) {
      sendOnToken.current = true
      setFailure('waiting')
      return
    }
    const website = data.get('website')
    const outcome = await sendMessage({
      ...result.fields,
      token: token.current,
      website: typeof website === 'string' ? website : '',
    })
    if (outcome.status === 'sent') {
      setSentTo(result.fields.email)
      return
    }
    // The token may be used up, so start a new check.
    token.current = null
    setAttempt((attempt) => attempt + 1)
    if (outcome.status === 'invalid') showErrors(form, outcome.errors)
    else setFailure(outcome.status)
  }

  // Editing a field clears its error until the next submit.
  function field(name: keyof ContactFields) {
    return {
      name,
      required: true,
      onChange: () => {
        if (errors[name]) setErrors((errors) => ({ ...errors, [name]: undefined }))
      },
    }
  }

  return (
    <form
      ref={form}
      // Never used, since submitting needs JavaScript, but a stray submit can't put the
      // message in the URL.
      method="post"
      noValidate
      onSubmit={(event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        void submit(event.currentTarget)
      }}
      className="flex max-w-xl flex-col gap-4"
    >
      <noscript>
        <Notice tone="warning" title="The contact form needs JavaScript">
          <Text.Body>
            Turn it on and reload the page, or ask in the club&apos;s <FacebookLink />.
          </Text.Body>
        </Notice>
      </noscript>
      <Text.Small>All fields are required.</Text.Small>
      <Field label="Name" error={errors.name}>
        <Input {...field('name')} autoComplete="name" />
      </Field>
      <Field label="Email" error={errors.email}>
        <Input {...field('email')} type="email" autoComplete="email" />
      </Field>
      <Field label="Comment" error={errors.comment}>
        <Textarea {...field('comment')} />
      </Field>
      {/* The honeypot. People never see it or tab to it, but a bot that fills in every
          field does. */}
      <div aria-hidden="true" className="sr-only">
        <Field label="Leave this empty">
          <Input name="website" tabIndex={-1} autoComplete="off" />
        </Field>
      </div>
      <Turnstile
        key={attempt}
        onToken={(newToken) => {
          token.current = newToken
          if (!newToken) return
          if (sendOnToken.current) form.current?.requestSubmit()
          else setFailure((failure) => (failure === 'blocked' ? undefined : failure))
        }}
        onError={() => {
          setFailure('blocked')
        }}
      />
      {failure && <FailureNotice failure={failure} />}
      <div>
        {/* Not disabled while sending, which would drop keyboard focus. `submit` ignores
            another press. */}
        <Button type="submit" disabled={!hydrated}>
          {sending && <Spinner />}
          {sending ? 'Sending…' : 'Send message'}
        </Button>
      </div>
    </form>
  )
}

function FailureNotice({ failure }: { failure: Failure }) {
  if (failure === 'waiting')
    return (
      <Notice title="Waiting for the security check" role="status">
        <Text.Body>Your message will send once the check above finishes.</Text.Body>
      </Notice>
    )
  if (failure === 'blocked')
    return (
      <Notice tone="danger" title="The security check couldn't load" role="alert">
        <Text.Body>
          Your browser or an extension may be blocking it. Reload the page to try again, or ask in
          the club&apos;s <FacebookLink />.
        </Text.Body>
      </Notice>
    )
  return (
    <Notice tone="danger" title="Your message wasn't sent" role="alert">
      <Text.Body>
        {failure === 'unverified' && "The security check didn't pass. Try sending it again."}
        {failure === 'limited' &&
          "You've sent several messages in a short time. Wait a minute, then try again."}
        {failure === 'failed' && (
          <>
            Try again later, or ask in the club&apos;s <FacebookLink />.
          </>
        )}
      </Text.Body>
    </Notice>
  )
}

// Takes focus, since the button that had it is gone, so screen readers read it.
function Sent({ email }: { email: string }) {
  const notice = useRef<HTMLDivElement>(null)
  useEffect(() => {
    notice.current?.focus()
  }, [])
  return (
    <div ref={notice} tabIndex={-1} className="max-w-xl">
      <Notice tone="success" title="Message sent">
        <Text.Body>Thanks for contacting the club. Any reply will go to {email}.</Text.Body>
      </Notice>
    </div>
  )
}

const facebook = socialLinks.find((link) => link.label === 'Facebook')

function FacebookLink() {
  return (
    facebook && (
      <TextLink to={facebook.href} newTab>
        Facebook group
      </TextLink>
    )
  )
}
