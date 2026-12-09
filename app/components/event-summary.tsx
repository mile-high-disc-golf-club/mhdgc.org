import type { CalendarEvent } from '~/../shared/api'
import { Badge, Text } from '~/design-system'
import { type Calendar, dayHeading, dayParts, eventTime } from '~/lib'

import { CalendarLabel } from './calendar-label'

// What EventList's items and EventCard share: the date box, then the time, title and
// calendar. Lay them out in a grid whose first column is 4rem, so every card's summary
// starts at the same place whatever the date.

/**
 * An event's time, title and calendar. `heading` is the title's level, under the
 * page's own headings. A cancelled event is struck through, with a badge.
 */
export function EventSummary({
  event,
  calendar,
  heading,
}: {
  event: CalendarEvent
  calendar: Calendar
  heading: 'h2' | 'h3' | 'h4'
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Text numeric color={event.cancelled ? 'muted' : 'ink'}>
        {event.cancelled ? <s>{eventTime(event)}</s> : eventTime(event)}
      </Text>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Text as={heading} size="xl" weight="semibold" color={event.cancelled ? 'muted' : 'ink'}>
          {event.cancelled ? <s>{event.title}</s> : event.title}
        </Text>
        {event.cancelled && <Badge tone="danger">Cancelled</Badge>}
      </div>
      <CalendarLabel calendar={calendar} />
    </div>
  )
}

// The event's date as a tear-off calendar page: "DEC / 8 / Tue". Screen readers get
// the full date instead, with Today or Tomorrow.
export function DateBox({ day, now }: { day: string; now: Date }) {
  const { weekday, month, date } = dayParts(day)
  const { label, relative } = dayHeading(day, now)
  return (
    // A fixed size, centered in the row however tall the summary grows. Its three
    // lines take 4rem, leaving 0.25rem above and below.
    <div className="flex h-18 w-16 flex-col items-center justify-center rounded-md bg-primary-soft px-1 text-center text-primary-ink">
      <span className="sr-only">{relative ? `${relative}, ${label}` : label}</span>
      <div aria-hidden className="flex flex-col items-center">
        {/* Flex, so the span takes the month's line height rather than the page's. */}
        <span className="flex uppercase">
          <Text as="span" size="xs" weight="semibold">
            {month}
          </Text>
        </span>
        <Text as="span" size="2xl" weight="bold" numeric>
          {date}
        </Text>
        <Text as="span" size="xs">
          {weekday}
        </Text>
      </div>
    </div>
  )
}
