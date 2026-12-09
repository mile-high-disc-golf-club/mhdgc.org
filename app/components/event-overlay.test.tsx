import { composeStories } from '@storybook/react-vite'
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import * as stories from './event-overlay.stories'

const { Default, Missing } = composeStories(stories)

it('shows the selected event', () => {
  render(<Default />)
  expect(screen.getByRole('dialog', { name: stories.default.args.event.title })).toBeVisible()
})

it('says when the event is no longer on the calendar', () => {
  render(<Missing />)
  expect(screen.getByRole('dialog', { name: 'Event unavailable' })).toHaveTextContent(
    'This event is no longer on the calendar.',
  )
})

// Closing clears the selection while the overlay is still fading out.
it('keeps showing the last event while it closes', () => {
  const { rerender } = render(<Default />)
  rerender(<Default open={false} event={undefined} calendar={undefined} />)
  const dialog = screen.getByRole('dialog', { hidden: true })
  expect(screen.getByRole('heading', { hidden: true })).toHaveTextContent(
    stories.default.args.event.title,
  )
  expect(dialog).not.toHaveTextContent('no longer on the calendar')
})
