import { useRef, useState } from 'react'

import { type CalendarEvent, eventKey } from '~/../shared/api'
import { Button, buttonClasses, Icon, Text } from '~/design-system'
import { eventDays, eventTime, mapsUrl } from '~/lib'

import { ButtonLink } from './button-link'
import { TextLink } from './text-link'

// "Sunday, November 1, 2026", for a Denver day at noon UTC.
const shareDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

/** The same actions in an inline panel and in the overlay's fixed footer. */
export function EventActions({ event }: { event: CalendarEvent }) {
  const [message, setMessage] = useState('')
  const menu = useRef<HTMLDetailsElement>(null)
  async function share() {
    const url = new URL('/events', window.location.origin)
    url.searchParams.set('event', eventKey(event))
    // A multi-day event's time already names its dates.
    const { first, last } = eventDays(event)
    const when =
      first === last
        ? `${shareDate.format(new Date(`${first}T12:00:00Z`))}, ${eventTime(event)}`
        : eventTime(event)
    const text = `${event.title} — ${when}`
    const data = { title: event.title, text, url: url.href }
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
      // The same title and date as the share sheet, for pasting into a group chat.
      await navigator.clipboard.writeText(`${text}\n${url.href}`)
      setMessage('Link copied')
    } catch {
      setMessage('Unable to share. Try again.')
    }
  }
  return (
    <div className="@container flex min-w-0 flex-col gap-2">
      {/* Side by side once all three fit, about 30rem with their icons, and stacked
          when narrower, as on phones or in the sheet. A container query, since the row
          sits in a list card or the overlay's footer. Each button starts at its label's
          width and they share what's left, so Share takes less room than the others. */}
      <div className="flex flex-col gap-2 @min-[30rem]:flex-row @min-[30rem]:*:flex-auto">
        {!event.cancelled && event.location && (
          <ButtonLink to={mapsUrl(event.location)} variant="secondary" newTab newTabIcon={false}>
            <Icon name="location" />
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
              <Text.Button>
                <Icon name="calendar" />
                Add to calendar
              </Text.Button>
            </summary>
            {/* Opens upward from the button: as wide as it when stacked, and from its left
                edge in a row, since Share always leaves room to its right. */}
            <div className="absolute inset-x-0 bottom-full z-10 mb-2 flex flex-col gap-1 rounded-lg border border-line bg-surface p-3 shadow-lg @min-[30rem]:right-auto @min-[30rem]:w-max @min-[30rem]:min-w-full">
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
          <Icon name="share" />
          Share
        </Button>
      </div>
      <div role="status">{message && <Text.Small>{message}</Text.Small>}</div>
    </div>
  )
}
