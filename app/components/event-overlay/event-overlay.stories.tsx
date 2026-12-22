import type { Meta, StoryObj } from '@storybook/react-vite'

import calendars from '~/../content/calendars.json'
import type { Calendar } from '~/lib'
import { eventsResponse, fixtureNow } from '~test/fixtures/events'

import { EventOverlay } from './event-overlay'

const event = eventsResponse.events[0]
const meta = {
  title: 'Components/EventOverlay',
  component: EventOverlay,
  args: {
    open: true,
    onOpenChange: () => undefined,
    event,
    calendar: (calendars as Calendar[]).find((calendar) => calendar.slug === event.calendar),
    now: fixtureNow,
  },
} satisfies Meta<typeof EventOverlay>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const OnPhone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }
export const Missing: Story = { args: { event: undefined, calendar: undefined } }
export const Cancelled: Story = { args: { event: { ...event, cancelled: true } } }
