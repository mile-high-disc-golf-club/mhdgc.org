import { composeStories } from '@storybook/react-vite'
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'

import * as stories from './home.stories'

const { Default, Loading, EventsError, NoBanner, NoEvents, NoPosts } = composeStories(stories)

test('leads with the wordmark as the heading, then the section headings and activity cards', () => {
  render(<Default />)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Mile High Disc Golf Club' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: 'What We Do' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: 'Get Involved' })).toBeInTheDocument()
  const activities = within(screen.getByRole('region', { name: 'What We Do' }))
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent)
  expect(activities).toEqual([
    'Weekly Tag Matches',
    'Tournaments',
    'Course Cleanups & Improvements',
    'Community Building',
    'Charity Fundraising',
  ])
})

test('ends activities with a link to the page behind them', () => {
  render(<Default />)
  const activities = within(screen.getByRole('region', { name: 'What We Do' }))
  expect(
    activities.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')]),
  ).toEqual([
    ['How tag matches work', '/membership#how-tag-matches-work'],
    ['See upcoming tournaments', '/events?cal=tournaments'],
    ['Become a member', '/membership#how-to-join'],
    ['Donate to the fundraiser', '/donate'],
  ])
})

test('links visitors to the Events page and the Facebook group', () => {
  render(<Default />)
  // The page, not the site's header and footer around it in the story.
  const page = within(screen.getByRole('main'))
  expect(page.getByRole('link', { name: 'Facebook' })).toHaveAttribute(
    'href',
    'https://www.facebook.com/groups/mhdgc/',
  )
  expect(page.getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/events')
})

test('ends with the newest posts and a link to the blog', () => {
  render(<Default />)
  const blog = within(screen.getByRole('region', { name: 'From the Blog' }))
  const posts = blog.getByRole('list', { name: 'From the Blog' })
  expect(
    within(posts)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href')),
  ).toEqual(['/blog/the-2015-high-plains-challenge', '/blog/the-2015-peak-one-mile-high-classic'])
  expect(within(posts).getAllByRole('heading', { level: 3 })).toHaveLength(2)
  expect(blog.getByRole('link', { name: 'All posts' })).toHaveAttribute('href', '/blog')
  // Videos play on their posts, not here.
  expect(screen.queryByRole('button', { name: /^Play:/ })).toBeNull()
})

test('leaves the blog section out before the first post', () => {
  render(<NoPosts />)
  expect(screen.queryByRole('region', { name: 'From the Blog' })).toBeNull()
})

test('shows the next tag round and tournament, each linking to its overlay on the Events page', () => {
  render(<Default />)
  const next = screen.getByRole('list', { name: 'Next up' })
  const links = within(next).getAllByRole('link')
  expect(links.map((link) => link.textContent)).toEqual([
    expect.stringContaining('Village Greens Tags'),
    expect.stringContaining('Winter Warriors - Fehringer'),
  ])
  for (const link of links)
    expect(link.getAttribute('href')).toMatch(/^\/events\?event=(tags|tournaments)-/)
})

test('says when events are loading, failed or none are coming up', () => {
  render(<Loading />)
  expect(screen.getByText('Loading events…')).toBeInTheDocument()
  expect(screen.queryByRole('list', { name: 'Next up' })).toBeNull()
  render(<EventsError />)
  expect(screen.getByText("Events couldn't load. Try again later.")).toBeInTheDocument()
  render(<NoEvents />)
  expect(screen.getByText('No upcoming events, check back soon.')).toBeInTheDocument()
})

test('starts with the banner, above the heading, or with the welcome when there is none', () => {
  const { unmount } = render(<Default />)
  const banner = screen.getByRole('region', { name: 'Announcements' })
  const heading = screen.getByRole('heading', { level: 1 })
  expect(banner.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  unmount()
  render(<NoBanner />)
  expect(screen.queryByRole('region', { name: 'Announcements' })).toBeNull()
})
