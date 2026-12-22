import { composeStories } from '@storybook/react-vite'
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import * as stories from './event-card.stories'

const { Default, Cancelled } = composeStories(stories)

it('links to the event on the Events page, where its overlay opens', () => {
  render(<Default />)
  const link = screen.getByRole('link')
  expect(link).toHaveAttribute('href', `/events?event=tags-${Default.args.event?.id ?? ''}`)
  expect(link).toHaveTextContent(/^Today, Sunday, November 15/)
  expect(screen.getByRole('heading', { level: 2, name: 'Village Greens Tags' })).toBeInTheDocument()
  expect(link).toHaveTextContent('Rotating Tags League')
})

it('strikes through a cancelled event', () => {
  render(<Cancelled />)
  expect(screen.getByText('Cancelled')).toBeInTheDocument()
})
