import { Link } from 'react-router'

import { type CalendarEvent, eventKey } from '~/../shared/api'
import { Icon } from '~/design-system'
import type { Calendar } from '~/lib'

import { DateBox, EventSummary } from './event-summary'

/**
 * One event as a card, like EventList's, that links to it on the Events page: the
 * `?event=` link a shared event uses, which opens its overlay there. For a few events
 * shown elsewhere on the site, such as the next ones on the Home page. `heading` is the
 * title's level under the page's own headings.
 */
export function EventCard({
  event,
  calendar,
  day,
  now,
  heading,
}: {
  event: CalendarEvent
  calendar: Calendar
  day: string
  now: Date
  heading: 'h2' | 'h3' | 'h4'
}) {
  return (
    <Link
      to={{ pathname: '/events', search: `?${new URLSearchParams({ event: eventKey(event) })}` }}
      className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-lg border border-line bg-surface p-4 hover:bg-surface-hover active:bg-surface-hover motion-safe:transition-colors sm:gap-x-4"
    >
      <DateBox day={day} now={now} />
      <EventSummary event={event} calendar={calendar} heading={heading} />
      <Icon name="next" color="muted" />
    </Link>
  )
}
