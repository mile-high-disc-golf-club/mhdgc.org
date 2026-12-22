import { composeStories } from '@storybook/react-vite'
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'

import * as stories from './post-card.stories'

const { Video, TextOnly } = composeStories(stories)

test('links to the post with its title, categories, date, author and excerpt', () => {
  render(<Video />)
  const link = screen.getByRole('link')
  expect(link).toHaveAttribute('href', '/blog/the-2015-high-plains-challenge')
  expect(
    within(link).getByRole('heading', { level: 2, name: 'The 2015 High Plains Challenge' }),
  ).toBeInTheDocument()
  expect(link).toHaveTextContent('VideosTournaments')
  expect(within(link).getByText('December 10, 2026').tagName).toBe('TIME')
  expect(link).toHaveTextContent('December 10, 2026 · Harriette Shakeri · Video')
  expect(link).toHaveTextContent(
    'Vintage tournament from 2015 featuring Colorado legends: Eagle McMahon, Joe Rovere, Nate Metzler, Pat Blazek, and J.C. Kester.',
  )
  // The thumbnail is decorative: the title names the link.
  expect(link.querySelector('img')).toHaveAttribute('alt', '')
})

test('leaves out the thumbnail for a post without media', () => {
  render(<TextOnly />)
  expect(screen.getByRole('link').querySelector('img')).toBeNull()
  expect(screen.getByRole('link')).not.toHaveTextContent('· Video')
})
