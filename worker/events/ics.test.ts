import { expect, it } from 'vitest'

import type { CalendarEvent } from '../../shared/api'
import { eventCalendar } from './ics'

const event: CalendarEvent = {
  id: 'instance_20261210T010000Z',
  calendar: 'ladies-tags',
  title: 'Round',
  start: '2026-12-10T01:00:00.000Z',
  end: '2026-12-10T03:00:00.000Z',
  allDay: false,
  cancelled: false,
  location: 'Course, Denver',
  description: [['Bring discs; have fun. ', { text: 'Details', href: 'https://example.com' }]],
  url: 'https://calendar.google.com/event?eid=example',
}
const updated = '2026-12-09T12:00:00Z'
it('exports a single occurrence with UTC times and stable identity', () => {
  const body = eventCalendar(event, updated)
  expect(body).toContain('UID:ladies-tags-instance_20261210T010000Z@mhdgc.org\r\n')
  expect(body).toContain('DTSTAMP:20261209T120000Z\r\n')
  expect(body).toContain('DTSTART:20261210T010000Z\r\nDTEND:20261210T030000Z\r\n')
  expect(body).toContain('LOCATION:Course\\, Denver\r\n')
  expect(body).toContain('DESCRIPTION:Bring discs\\; have fun. Details (https://example.com)')
  expect(body).not.toContain('RRULE:')
  expect(body.endsWith('END:VCALENDAR\r\n')).toBe(true)
})
it('keeps exclusive dates for a multi-day all-day event', () => {
  const body = eventCalendar(
    { ...event, allDay: true, start: '2027-06-25', end: '2027-06-28' },
    updated,
  )
  expect(body).toContain('DTSTART;VALUE=DATE:20270625\r\nDTEND;VALUE=DATE:20270628\r\n')
})
it('escapes content injection and folds Unicode without splitting characters', () => {
  const title = 'Disc \\; ,\r\nBEGIN:VEVENT ' + '🥏é'.repeat(40)
  const body = eventCalendar({ ...event, title }, updated)
  expect(body.split('\r\n').filter((line) => line === 'BEGIN:VEVENT')).toHaveLength(1)
  for (const line of body.split('\r\n'))
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  expect(body.replace(/\r\n /g, '')).toContain(
    'SUMMARY:Disc \\\\\\; \\,\\nBEGIN:VEVENT ' + '🥏é'.repeat(40),
  )
})
it('leaves out optional fields and records cancellations', () => {
  const body = eventCalendar(
    { ...event, cancelled: true, location: null, url: null, description: [] },
    updated,
  )
  expect(body).toContain('STATUS:CANCELLED')
  expect(body).not.toMatch(/LOCATION:|URL:|DESCRIPTION:/)
})
