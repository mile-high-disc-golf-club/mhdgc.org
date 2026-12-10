import { composeStories } from '@storybook/react-vite'
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'

import * as stories from './blog-post.stories'

const { Video, Photos, TextOnly } = composeStories(stories)

test('shows the title, date, author and categories, each linking to the filtered blog', () => {
  render(<Video />)
  expect(
    screen.getByRole('heading', { level: 1, name: 'The 2015 High Plains Challenge' }),
  ).toBeInTheDocument()
  expect(screen.getByText('December 10, 2026')).toHaveAttribute('dateTime', '2026-12-10')
  expect(screen.getByText(/Harriette Shakeri/)).toBeInTheDocument()
  const categories = within(screen.getByRole('list', { name: 'Categories' })).getAllByRole('link')
  expect(
    categories.map((link) => [link.getAttribute('aria-label'), link.getAttribute('href')]),
  ).toEqual([
    ['More Videos posts', '/blog?category=videos'],
    ['More Tournaments posts', '/blog?category=tournaments'],
  ])
  expect(screen.getByRole('link', { name: 'All posts' })).toHaveAttribute('href', '/blog')
  expect(
    screen.getByText(
      'Vintage tournament from 2015 featuring Colorado legends: Eagle McMahon, Joe Rovere, Nate Metzler, Pat Blazek, and J.C. Kester.',
    ),
  ).toBeInTheDocument()
})

test('loads the video only when played, titled with the post', () => {
  render(<Video />)
  expect(
    screen.getByRole('button', { name: 'Play: The 2015 High Plains Challenge' }),
  ).toBeInTheDocument()
  expect(document.querySelector('iframe')).toBeNull()
})

test('shows photos after the text', () => {
  render(<Photos />)
  const heading = screen.getByRole('heading', { level: 2, name: 'A heading' })
  const [first] = screen.getAllByRole('button', { name: /^Enlarge photo/ })
  expect(heading.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})

test('shows no media for a post without any', () => {
  render(<TextOnly />)
  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.queryByRole('img')).toBeNull()
})
