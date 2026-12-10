import { composeStories } from '@storybook/react-vite'
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'

import * as stories from './page-sections.stories'

const {
  Membership,
  TextCard,
  TextPlain,
  TextWithoutButton,
  PhotoLeft,
  PhotoRight,
  PhotoWithHeading,
  PhotoWithAnchor,
  Steps,
  StepsWithoutIntroOrNote,
} = composeStories(stories)

test('renders each section in order, as a region named by its h2, with its id as the anchor', () => {
  const { container } = render(<Membership />)
  const headings = screen.getAllByRole('heading', { level: 2 })
  expect(headings.map((heading) => heading.textContent)).toEqual([
    'How to Join',
    'How Do Tag Matches Work?',
  ])
  expect(screen.getByRole('region', { name: 'How to Join' })).toHaveAttribute('id', 'how-to-join')
  expect(screen.getByRole('region', { name: 'How Do Tag Matches Work?' })).toHaveAttribute(
    'id',
    'how-tag-matches-work',
  )
  // The photo section has no heading, so it isn't a named region.
  expect(container.querySelectorAll('section')).toHaveLength(3)
  // The only photo is near the top of the page, so it loads first.
  const photo = screen.getByRole('img', { name: /bag tags/ })
  expect(photo).toHaveAttribute('loading', 'eager')
  expect(photo).toHaveAttribute('fetchpriority', 'high')
})

test('renders a text section as a card or plain, with its Markdown and optional button', () => {
  const card = render(<TextCard />)
  const region = screen.getByRole('region', { name: 'How to Join' })
  expect(region.firstElementChild).toHaveClass('rounded-lg', 'bg-surface')
  expect(within(region).getByRole('link', { name: 'Find a Tag Match' })).toHaveAttribute(
    'href',
    '/events',
  )
  expect(within(region).getByRole('link', { name: 'Contact Us' })).toHaveAttribute(
    'href',
    '/about#contact-us',
  )
  expect(within(region).getByText('at no cost').tagName).toBe('STRONG')
  card.unmount()

  const plain = render(<TextPlain />)
  expect(screen.getByRole('region', { name: 'How to Join' }).firstElementChild?.tagName).toBe('H2')
  expect(plain.container.querySelector('.bg-surface')).toBeNull()
  plain.unmount()

  render(<TextWithoutButton />)
  expect(screen.queryByRole('link', { name: 'Find a Tag Match' })).not.toBeInTheDocument()
})

test('puts the photo first, and on the right from md up only when asked', () => {
  const { container, unmount } = render(<PhotoLeft />)
  const grid = container.querySelector('section')
  expect(grid).toHaveClass('md:grid-cols-2')
  // First in the page's order, so it's above the text on phones either way.
  expect(grid?.firstElementChild?.querySelector('img')).toHaveAttribute(
    'alt',
    'Numbered Mile High Disc Golf Club bag tags: purple Ladies tags and green tags',
  )
  expect(grid?.firstElementChild).not.toHaveClass('md:order-last')
  expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  unmount()

  const right = render(<PhotoRight />)
  const photo = right.container.querySelector('section')?.firstElementChild
  expect(photo?.querySelector('img')).not.toBeNull()
  expect(photo).toHaveClass('md:order-last')
  right.unmount()

  render(<PhotoWithHeading />)
  expect(screen.getByRole('region', { name: 'Membership' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Membership' })).toHaveAttribute('id', 'about-tags')
})

test('gives a section without a heading its anchor', () => {
  const { container } = render(<PhotoWithAnchor />)
  expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  expect(container.querySelector('section')).toHaveAttribute('id', 'bag-tags')
  expect(container.querySelector('section')).not.toHaveAttribute('aria-labelledby')
})

test('numbers the steps, each title on its own line above its description', () => {
  render(<Steps />)
  const region = screen.getByRole('region', { name: 'How Do Tag Matches Work?' })
  const steps = within(region).getByRole('list')
  expect(steps.tagName).toBe('OL')
  const items = within(steps).getAllByRole('listitem')
  expect(items.map((item) => item.querySelector('strong')?.textContent)).toEqual([
    'Check In',
    'Tags Are Collected',
    'Play the Round',
    'Tags Are Reassigned',
  ])
  for (const item of items) expect(item.querySelector('strong')).toHaveClass('block')
  expect(items[0]).toHaveTextContent(
    'Check In Players usually sign in on UDisc and check in with one of the club’s Tag Masters.',
  )
  expect(within(region).getByText(/how a typical tag match works/)).toBeInTheDocument()
  expect(within(region).getByText(/-3 stroke adjustment/).tagName).toBe('STRONG')
})

test('leaves out a steps section’s intro and note when it has none', () => {
  render(<StepsWithoutIntroOrNote />)
  const region = screen.getByRole('region', { name: 'How Do Tag Matches Work?' })
  expect(region.querySelectorAll('p')).toHaveLength(0)
  expect(within(region).getAllByRole('listitem')).toHaveLength(4)
})
