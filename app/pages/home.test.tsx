import { composeStories } from '@storybook/react-vite'
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'

import * as stories from './home.stories'

const { Default, Loading, EventsError, NoEvents } = composeStories(stories)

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

test('links visitors to events, membership anchors and the Facebook group', () => {
  render(<Default />)
  expect(screen.getByRole('link', { name: 'Club Tags Work' })).toHaveAttribute(
    'href',
    '/membership#how-tag-matches-work',
  )
  expect(screen.getByRole('link', { name: 'Club Member' })).toHaveAttribute(
    'href',
    '/membership#how-to-join',
  )
  expect(screen.getByRole('link', { name: 'Facebook' })).toHaveAttribute(
    'href',
    'https://www.facebook.com/groups/mhdgc/',
  )
  expect(screen.getAllByRole('link', { name: 'Events' })).toHaveLength(2)
  expect(screen.getByRole('link', { name: 'Membership' })).toHaveAttribute('href', '/membership')
  expect(screen.getByRole('link', { name: 'Donate' })).toHaveAttribute('href', '/donate')
  expect(screen.getAllByRole('button', { name: /^Play:/ })).toHaveLength(2)
  expect(document.querySelector('iframe')).toBeNull()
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
