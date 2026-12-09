import { useId, useState } from 'react'

import type { CalendarEvent } from '~/../shared/api'
import { Badge, Button, IconButton, Text } from '~/design-system'
import { type Calendar, type DayGroup, dayHeading, dayParts, eventTime } from '~/lib'

import { CalendarLabel } from './calendar-label'
import { EventActions } from './event-actions'
import { EventDetails } from './event-details'

/**
 * Upcoming events in date order, each a card with its date in a box on the left. `more`
 * shows a Show more button below the last event, which calls `onShowMore`.
 */
export function EventList({
  groups,
  calendars,
  now,
  more,
  onShowMore,
}: {
  groups: DayGroup[]
  calendars: Calendar[]
  // Today, in Denver, gets its own label.
  now: Date
  more: boolean
  onShowMore: () => void
}) {
  const bySlug = new Map(calendars.map((calendar) => [calendar.slug, calendar]))
  return (
    <div className="flex flex-col gap-8">
      {/* On phones, rows with a line between them, which the page can run to the
          screen's edges. From sm, separate cards. */}
      <ul className="flex flex-col divide-y divide-line border-y border-line sm:gap-1.5 sm:divide-y-0 sm:border-y-0">
        {groups.flatMap(({ day, events }) =>
          events.map((event) => {
            const calendar = bySlug.get(event.calendar)
            return calendar ? (
              <li key={`${day}-${event.id}`}>
                <EventItem event={event} calendar={calendar} day={day} now={now} />
              </li>
            ) : null
          }),
        )}
      </ul>
      {more && (
        <div className="flex justify-center">
          <Button variant="secondary" onClick={onShowMore}>
            Show more
          </Button>
        </div>
      )}
    </div>
  )
}

function EventItem({
  event,
  calendar,
  day,
  now,
}: {
  event: CalendarEvent
  calendar: Calendar
  day: string
  now: Date
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  return (
    // The first row holds the date box, the summary and the button, centered on each
    // other. The date box's column is a fixed width, so every card's summary starts
    // at the same place whatever the date. The panel opens in a second row under the
    // summary, so the button stays beside the summary rather than moving down as the
    // card grows.
    <article
      data-cancelled={event.cancelled || undefined}
      className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-x-3 bg-surface px-4 py-3 sm:gap-x-4 sm:rounded-lg sm:border sm:border-line sm:p-4"
    >
      <DateBox day={day} now={now} />
      <div className="flex min-w-0 flex-col gap-1">
        <Text numeric color={event.cancelled ? 'muted' : 'ink'}>
          {event.cancelled ? <s>{eventTime(event)}</s> : eventTime(event)}
        </Text>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Text as="h2" size="xl" weight="semibold" color={event.cancelled ? 'muted' : 'ink'}>
            {event.cancelled ? <s>{event.title}</s> : event.title}
          </Text>
          {event.cancelled && <Badge tone="danger">Cancelled</Badge>}
        </div>
        <CalendarLabel calendar={calendar} />
      </div>
      {/* Points down while closed and up while open. */}
      <span
        data-open={open || undefined}
        className="flex data-open:rotate-180 motion-safe:transition-transform motion-safe:duration-200"
      >
        <IconButton
          icon="chevron"
          label={`More about ${event.title}`}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => {
            setOpen(!open)
          }}
        />
      </span>
      {/* Grows from no height to its content's. Closed, it is inert. */}
      <div
        id={panelId}
        data-open={open || undefined}
        inert={!open || undefined}
        className="group col-span-full grid grid-rows-[0fr] opacity-0 data-open:grid-rows-[1fr] data-open:opacity-100 motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-200 sm:col-span-2 sm:col-start-2"
      >
        {/* Reaches past the column, so focus outlines aren't clipped. Open, it stops
            clipping so the Add to calendar menu can reach over the summary, but only
            once the panel has grown, so its content doesn't spill over the next card
            on the way. Closing clips straight away. */}
        <div className="-mx-1 min-h-0 overflow-hidden px-1 group-data-open:overflow-visible motion-safe:transition-[overflow] motion-safe:transition-discrete motion-safe:duration-0 motion-safe:group-data-open:delay-200">
          <div className="flex flex-col gap-4 pt-2 pb-1">
            {/* On phones the panel spans the card, so the buttons get its full width,
                and the description is indented past the date box (4rem and the
                0.75rem gap) to line up with the title. From sm, the panel sits in the
                title's column. */}
            {event.description.length > 0 && (
              <div className="pl-19 sm:pl-0">
                <EventDetails event={event} />
              </div>
            )}
            <EventActions event={event} />
          </div>
        </div>
      </div>
    </article>
  )
}

// The event's date as a tear-off calendar page: "DEC / 8 / Tue". Screen readers get
// the full date instead, with Today or Tomorrow.
function DateBox({ day, now }: { day: string; now: Date }) {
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
