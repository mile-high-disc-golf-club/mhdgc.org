import { useRef, useState } from 'react'

import { type CalendarEvent, eventKey } from '~/../shared/api'
import { Button, buttonClasses, Text } from '~/design-system'
import { eventDays, eventTime, mapsUrl } from '~/lib'

import { ButtonLink } from './button-link'
import { TextLink } from './text-link'

/** The same actions in an inline panel and in the overlay's fixed footer. */
export function EventActions({ event }: { event: CalendarEvent }) {
  const [message, setMessage] = useState('')
  const menu = useRef<HTMLDetailsElement>(null)
  async function share() {
    const url = new URL('/events', window.location.origin)
    url.searchParams.set('event', eventKey(event))
    const date = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(`${eventDays(event).first}T12:00:00Z`))
    const data = {
      title: event.title,
      text: `${event.title} — ${date}, ${eventTime(event)}`,
      url: url.href,
    }
    setMessage('')
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(data)
        return
      } catch (error) {
        if (
          (error instanceof DOMException || error instanceof Error) &&
          error.name === 'AbortError'
        )
          return
      }
    }
    try {
      await navigator.clipboard.writeText(url.href)
      setMessage('Link copied')
    } catch {
      setMessage('Unable to share. Try again.')
    }
  }
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap gap-2 *:min-w-0 *:flex-1">
        {!event.cancelled && event.location && (
          <ButtonLink to={mapsUrl(event.location)} variant="secondary" newTab>
            Directions
          </ButtonLink>
        )}
        {!event.cancelled && (
          // Escape closes the native disclosure before the containing dialog.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
          <details
            ref={menu}
            className="relative"
            onKeyDown={(key) => {
              if (key.key === 'Escape' && menu.current?.open) {
                key.preventDefault()
                key.stopPropagation()
                menu.current.open = false
                menu.current.querySelector('summary')?.focus()
              }
            }}
            onBlur={(blur) => {
              if (!blur.currentTarget.contains(blur.relatedTarget)) blur.currentTarget.open = false
            }}
          >
            <summary
              className={`${buttonClasses({ variant: 'secondary' })} w-full list-none [&::-webkit-details-marker]:hidden`}
            >
              <Text.Button>Add to calendar</Text.Button>
            </summary>
            <div className="absolute right-0 bottom-full z-10 mb-2 flex w-56 flex-col gap-1 rounded-lg border border-line bg-surface p-3 shadow-lg">
              {event.url && (
                <TextLink to={event.url} standalone newTab>
                  Google Calendar
                </TextLink>
              )}
              <TextLink
                to={`/api/events/${encodeURIComponent(eventKey(event))}.ics`}
                standalone
                reloadDocument
              >
                Apple or Outlook (.ics)
              </TextLink>
            </div>
          </details>
        )}
        <Button
          variant="secondary"
          onClick={() => {
            void share()
          }}
        >
          Share
        </Button>
      </div>
      <div role="status">{message && <Text.Small>{message}</Text.Small>}</div>
    </div>
  )
}
