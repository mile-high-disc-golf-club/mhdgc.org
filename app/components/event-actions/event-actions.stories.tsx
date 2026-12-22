import type { Meta, StoryObj } from '@storybook/react-vite'

import { eventsResponse, exampleResponse } from '~test/fixtures/events'

import { EventActions } from './event-actions'

const event = eventsResponse.events.find((event) => Boolean(event.location))
const cancelled = exampleResponse.events.find((event) => event.cancelled)
if (!event || !cancelled) throw new Error('Missing action fixtures')

const meta = {
  title: 'Components/EventActions',
  component: EventActions,
  args: { event: event },
} satisfies Meta<typeof EventActions>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const WithoutLocation: Story = { args: { event: { ...meta.args.event, location: null } } }
export const Cancelled: Story = {
  args: { event: cancelled },
}
