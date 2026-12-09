import { type CalendarEvent, eventKey } from '../../shared/api'

// RFC 5545 TEXT escaping, including untrusted calendar content and line breaks.
function text(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

function instant(value: string): string {
  return new Date(value)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z')
}

// A content line is at most 75 UTF-8 octets, including a continuation's space.
function fold(line: string): string {
  const encoder = new TextEncoder()
  let result = ''
  let bytes = 0
  for (const character of line) {
    const size = encoder.encode(character).length
    if (bytes + size > 75) {
      result += '\r\n '
      bytes = 1
    }
    result += character
    bytes += size
  }
  return result
}

/** One standalone occurrence; all-day end dates remain exclusive. */
export function eventCalendar(event: CalendarEvent, updatedAt: string): string {
  const date = (value: string) =>
    event.allDay ? `;VALUE=DATE:${value.replace(/-/g, '')}` : `:${instant(value)}`
  const description = event.description
    .map((paragraph) =>
      paragraph
        .map((segment) =>
          typeof segment === 'string'
            ? segment
            : segment.text === segment.href
              ? segment.href
              : `${segment.text} (${segment.href})`,
        )
        .join(''),
    )
    .join('\n\n')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mile High Disc Golf Club//Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${text(eventKey(event))}@mhdgc.org`,
    `DTSTAMP:${instant(updatedAt)}`,
    `DTSTART${date(event.start)}`,
    `DTEND${date(event.end)}`,
    `SUMMARY:${text(event.title)}`,
    ...(description ? [`DESCRIPTION:${text(description)}`] : []),
    ...(event.location ? [`LOCATION:${text(event.location)}`] : []),
    ...(event.url ? [`URL:${event.url.replace(/[\r\n]/g, '')}`] : []),
    ...(event.cancelled ? ['STATUS:CANCELLED'] : []),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n')
}
