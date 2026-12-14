import { composeStories } from '@storybook/react-vite'
import { render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'

import { firstTags, iceBowl } from '~/banners.fixtures'

import * as stories from './home-banner.stories'

const {
  ClubArt,
  Default,
  Ended,
  Minimal,
  OneSlide,
  Phone,
  SquareImage,
  UploadedImage,
  WithTagline,
} = composeStories(stories)

afterEach(() => {
  vi.useRealTimers()
})

it('shows each slide as a carousel slide, with its details and title', () => {
  render(<Default />)
  expect(screen.getByRole('region', { name: 'Announcements' })).toBeInTheDocument()
  const [first, second] = screen.getAllByRole('group', { hidden: true })
  expect(first).toHaveTextContent(
    "Friday, January 1, 2027 · Bird's Nest Disc Park2027 MHDGC First TagsRegister",
  )
  expect(second).toHaveTextContent('24th Annual MHDGC Ice Bowl')
  expect(screen.getByRole('button', { name: 'Next slide' })).toBeVisible()
})

it('shows an optional tagline below the title', () => {
  render(<WithTagline />)
  expect(screen.getByRole('region', { name: 'Announcements' })).toHaveTextContent(
    '2027 MHDGC First TagsTags are Fun, Always Encouraged, Never Required!Register',
  )
})

it('links the whole slide to another site in a new tab, described by its title', () => {
  render(<OneSlide />)
  const link = screen.getByRole('link', { name: 'Register opens in a new tab' })
  expect(link).toHaveAttribute('href', iceBowl.link.href)
  expect(link).toHaveAttribute('target', '_blank')
  expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  expect(link).toHaveAccessibleDescription('24th Annual MHDGC Ice Bowl')
  // The link's stretched area covers the slide, so a tap anywhere follows it. It
  // doesn't shrink when pressed, which would move that area out from under the
  // pointer, so a press away from the button would never click.
  expect(link).toHaveClass('after:absolute', 'after:inset-0')
  expect(link.className).not.toMatch(/scale/)
})

it('opens a link to a page on the site in the same tab', () => {
  render(<Minimal />)
  const link = screen.getByRole('link', { name: 'See the events' })
  expect(link).toHaveAttribute('href', '/events')
  expect(link).not.toHaveAttribute('target')
})

it.each([
  ['https://www.mhdgc.org/events', false],
  ['https://mhdgc.org', false],
  ['https://mhdgc.org.example.com/events', true],
])('opens %s in a new tab: %s', (href, newTab) => {
  render(<Minimal banners={[{ title: 'Events', art: 'club', link: { text: 'Go', href } }]} />)
  const link = screen.getByRole('link', { name: /^Go/ })
  if (newTab) expect(link).toHaveAttribute('target', '_blank')
  else expect(link).not.toHaveAttribute('target')
})

it('shows its illustration, decorative, wide from desktop width and narrow below', () => {
  const { container } = render(<ClubArt />)
  const source = container.querySelector('picture source')
  const img = container.querySelector('picture img')
  expect(source).toHaveAttribute('media', '(min-width: 64rem)')
  expect(source?.getAttribute('srcset')).toMatch(/club-wide/)
  expect(img?.getAttribute('src')).toMatch(/club-narrow/)
  expect(img).toHaveAttribute('alt', '')
  // Only the first slide's art loads at once.
  expect(img).toHaveAttribute('loading', 'eager')
})

it('fills the picture area with a wide uploaded image, with its alt text', () => {
  const { container } = render(<UploadedImage />)
  const artwork = screen.getByRole('img', { name: /^The 2027 Ice Bowl artwork/ })
  expect(artwork).toHaveClass('size-full', 'object-cover')
  expect(container.querySelector('picture source[media]')).toBeNull()
})

it('shows a square uploaded image whole', () => {
  render(<SquareImage />)
  const badge = screen.getByRole('img', { name: 'The Mile High Disc Golf Club badge' })
  expect(badge).toHaveClass('aspect-square', 'object-contain')
})

it('renders the same slides on a phone', () => {
  render(<Phone />)
  expect(screen.getAllByRole('group', { hidden: true })).toHaveLength(2)
})

it('keeps the build’s slides in the HTML, then hides those that have ended', () => {
  // The prerendered HTML can't know today's date, so it has every slide it was given.
  expect(renderToString(<Ended />)).toContain(firstTags.title)
  render(<Ended />)
  expect(screen.queryByRole('region', { name: 'Announcements' })).toBeNull()
})

it('keeps a slide through its last day in Denver, and drops it the next', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  // 11:30 PM on January 1 in Denver is already January 2 in UTC.
  vi.setSystemTime(new Date('2027-01-02T06:30:00Z'))
  const { unmount } = render(<Default banners={[{ ...firstTags, ends: '2027-01-01' }, iceBowl]} />)
  expect(screen.getAllByRole('group', { hidden: true })).toHaveLength(2)
  unmount()
  vi.setSystemTime(new Date('2027-01-02T07:30:00Z'))
  render(<Default banners={[{ ...firstTags, ends: '2027-01-01' }, iceBowl]} />)
  expect(screen.getByRole('region', { name: 'Announcements' })).toHaveTextContent(iceBowl.title)
  expect(screen.queryByText(firstTags.title)).toBeNull()
})
