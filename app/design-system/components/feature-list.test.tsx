import { composeStories } from '@storybook/react-vite'
import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'

import * as stories from './feature-list.stories'

const { Cards, Default } = composeStories(stories)

it('lists each feature with its title as a heading and its description', () => {
  render(<Default />)
  const items = within(screen.getByRole('list')).getAllByRole('listitem')
  expect(items).toHaveLength(5)
  expect(
    within(items[0]).getByRole('heading', { level: 3, name: 'Weekly Tag Matches' }),
  ).toBeInTheDocument()
  expect(items[0]).toHaveTextContent('bag tag numbers and bragging rights')
})

it('hides the icons from screen readers', () => {
  render(<Default />)
  for (const svg of document.querySelectorAll('li svg'))
    expect(svg).toHaveAttribute('aria-hidden', 'true')
})

it('makes each feature a navy card with light text and gold icons', () => {
  render(<Cards />)
  const item = within(screen.getByRole('list')).getAllByRole('listitem')[0]
  expect(item).toHaveClass('bg-primary', 'text-on-primary')
  expect(within(item).getByRole('heading')).toHaveClass('text-current')
  expect(item.querySelector('span')).toHaveClass('bg-primary-hover', 'text-accent')
  expect(within(item).getByText(/bag tag numbers/).parentElement).toHaveClass(
    'text-on-primary-muted',
  )
})

it('ends each feature with its action', () => {
  render(<Cards />)
  const items = within(screen.getByRole('list')).getAllByRole('listitem')
  expect(within(items[1]).getByRole('link')).toHaveTextContent('Read more about Tournaments')
})
