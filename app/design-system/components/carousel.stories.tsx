import type { Meta, StoryObj } from '@storybook/react-vite'

import { Carousel, type CarouselSlide } from './carousel'
import { Text } from './text'

// Plain panels, so the stories show the carousel rather than any one use of it.
function panel(id: string, title: string, tone: string): CarouselSlide {
  return {
    id,
    label: title,
    content: (
      <div className={`flex h-48 flex-col justify-center gap-2 px-6 ${tone}`}>
        <Text.H2 as="p">{title}</Text.H2>
        <Text.Body>Keep the bottom-right corner clear for the controls.</Text.Body>
      </div>
    ),
  }
}

const meta = {
  title: 'Design system/Carousel',
  component: Carousel,
  args: {
    label: 'Announcements',
    slides: [
      panel('one', 'First slide', 'bg-primary-soft text-ink'),
      panel('two', 'Second slide', 'bg-accent-soft text-ink'),
      panel('three', 'Third slide', 'bg-info-soft text-ink'),
    ],
  },
} satisfies Meta<typeof Carousel>

export default meta
type Story = StoryObj<typeof meta>

// Turns every six seconds until the pointer or keyboard focus is over it.
export const Default: Story = {}

// One slide: no controls, and nothing turns.
export const OneSlide: Story = {
  args: { slides: [panel('one', 'Only slide', 'bg-primary-soft text-ink')] },
}

// A short interval, to watch it turn.
export const Fast: Story = { args: { interval: 1500 } }
