import { useState } from 'react'

import { type CalendarEvent, eventKey } from '~/../shared/api'
import { Badge, Overlay, Text } from '~/design-system'
import { type Calendar, dayHeading, eventDays, eventTime } from '~/lib'

import { CalendarLabel } from '../calendar-label'
import { EventActions } from '../event-actions'
import { EventDetails } from '../event-details'

/**
 * One event's details and actions over the page. A selected event can be outside the
 * current view, filter or list window. Open with no `event`, it says the event is no
 * longer on the calendar. Closing clears the selection, so it keeps showing the last
 * event while it fades out, rather than switching to that message.
 */
export function EventOverlay({
  event: selected,
  calendar: selectedCalendar,
  open,
  onOpenChange,
  now,
}: {
  event?: CalendarEvent
  calendar?: Calendar
  open: boolean
  onOpenChange: (open: boolean) => void
  now: Date
}) {
  const [shown, setShown] = useState({ event: selected, calendar: selectedCalendar })
  // Updated while rendering, so a new event shows in the same render it's selected.
  if (open && shown.event !== selected) {
    setShown({ event: selected, calendar: selectedCalendar })
  }
  const { event, calendar } = shown
  const days = event && eventDays(event)
  return (
    <Overlay
      open={open}
      onOpenChange={onOpenChange}
      title={event?.title ?? 'Event unavailable'}
      contentKey={event ? eventKey(event) : 'missing'}
      actions={event && <EventActions key={eventKey(event)} event={event} />}
    >
      {event ? (
        <>
          <div className="flex flex-col gap-2">
            <Text numeric>{event.cancelled ? <s>{eventTime(event)}</s> : eventTime(event)}</Text>
            {event.cancelled && (
              <div>
                <Badge tone="danger">Cancelled</Badge>
              </div>
            )}
            {days && days.first === days.last && (
              <Text.Small>{dayHeading(days.first, now).label}</Text.Small>
            )}
            {calendar && <CalendarLabel calendar={calendar} />}
          </div>
          <EventDetails event={event} />
        </>
      ) : (
        <Text.Body>This event is no longer on the calendar.</Text.Body>
      )}
    </Overlay>
  )
}
