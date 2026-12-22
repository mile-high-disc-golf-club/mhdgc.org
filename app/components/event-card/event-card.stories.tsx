import type { Meta, StoryObj } from '@storybook/react-vite'

import calendarsJson from '~/../content/calendars.json'
import { type Calendar, nextEvents } from '~/lib'
import { eventsResponse, exampleResponse, fixtureNow } from '~test/fixtures/events'

import { EventCard } from './event-card'

// content-pipeline/schemas.ts checks the icons and colors when the site builds.
const calendars = calendarsJson as Calendar[]
const calendar = (slug: string) => calendars.find((item) => item.slug === slug) as Calendar
const [today, tournament] = nextEvents(eventsResponse.events, {
  now: fixtureNow,
  calendars: ['tags', 'tournaments'],
})
const cancelled = exampleResponse.events.find((event) => event.cancelled)
if (!cancelled) throw new Error('The fixtures changed')

const meta = {
  title: 'Components/EventCard',
  component: EventCard,
  args: {
    ...today,
    calendar: calendar(today.event.calendar),
    now: fixtureNow,
    heading: 'h2',
  },
} satisfies Meta<typeof EventCard>

export default meta
type Story = StoryObj<typeof meta>

// A tag round later today.
export const Default: Story = {}

export const Tournament: Story = {
  args: { ...tournament, calendar: calendar(tournament.event.calendar) },
}

export const Cancelled: Story = {
  args: { event: cancelled, day: '2026-11-29', calendar: calendar(cancelled.calendar) },
}

export const Phone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }
