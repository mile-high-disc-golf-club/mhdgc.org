import { composeStories } from '@storybook/react-vite'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import * as stories from './carousel.stories'

const { Default, OneSlide } = composeStories(stories)

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

// The slide that's showing: the only one that isn't inert.
function shown() {
  const slides = screen.getAllByRole('group', { hidden: true })
  const active = slides.filter((slide) => !slide.hasAttribute('inert'))
  expect(active).toHaveLength(1)
  return active[0]
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

it('is a labeled carousel of slides, numbered, with only the shown one reachable', () => {
  render(<Default />)
  const carousel = screen.getByRole('region', { name: 'Announcements' })
  expect(carousel).toHaveAttribute('aria-roledescription', 'carousel')
  const slides = within(carousel).getAllByRole('group', { hidden: true })
  expect(slides.map((slide) => slide.getAttribute('aria-label'))).toEqual([
    '1 of 3',
    '2 of 3',
    '3 of 3',
  ])
  for (const slide of slides) expect(slide).toHaveAttribute('aria-roledescription', 'slide')
  expect(shown()).toHaveTextContent('First slide')
  expect(slides[1]).toHaveAttribute('inert')
})

it('turns every six seconds, back to the first after the last, without announcing it', () => {
  render(<Default />)
  expect(shown().parentElement).toHaveAttribute('aria-live', 'off')
  advance(5999)
  expect(shown()).toHaveTextContent('First slide')
  advance(1)
  expect(shown()).toHaveTextContent('Second slide')
  // Each slide sets its own timer once it shows.
  advance(6000)
  expect(shown()).toHaveTextContent('Third slide')
  advance(6000)
  expect(shown()).toHaveTextContent('First slide')
})

it('has only a chevron at each side for controls', () => {
  render(<Default />)
  expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
    'Previous slide',
    'Next slide',
  ])
})

it('moves with the chevrons, wrapping around, then stays put and announces slides', () => {
  render(<Default />)
  fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }))
  expect(shown()).toHaveTextContent('Third slide')
  fireEvent.click(screen.getByRole('button', { name: 'Next slide' }))
  expect(shown()).toHaveTextContent('First slide')
  fireEvent.click(screen.getByRole('button', { name: 'Next slide' }))
  expect(shown()).toHaveTextContent('Second slide')
  // Using a chevron stops the turning, which is how someone stops it (WCAG 2.2.2).
  advance(20000)
  expect(shown()).toHaveTextContent('Second slide')
  expect(shown().parentElement).toHaveAttribute('aria-live', 'polite')
})

it('waits while a mouse is over it', () => {
  render(<Default />)
  const carousel = screen.getByRole('region', { name: 'Announcements' })
  fireEvent.pointerEnter(carousel, { pointerType: 'mouse' })
  advance(20000)
  expect(shown()).toHaveTextContent('First slide')
  fireEvent.pointerLeave(carousel, { pointerType: 'mouse' })
  advance(6000)
  expect(shown()).toHaveTextContent('Second slide')
})

it('stops for good once keyboard focus moves inside', async () => {
  vi.useRealTimers()
  render(<Default interval={50} />)
  await userEvent.tab()
  expect(screen.getByRole('button', { name: 'Previous slide' })).toHaveFocus()
  await new Promise((resolve) => setTimeout(resolve, 120))
  expect(shown()).toHaveTextContent('First slide')
})

it('changes slides with a swipe, then stays put, but not with a short or vertical one', () => {
  render(<Default />)
  const carousel = screen.getByRole('region', { name: 'Announcements' })
  function swipe(dx: number, dy: number) {
    fireEvent.touchStart(carousel, { touches: [{ clientX: 200, clientY: 100 }] })
    fireEvent.touchEnd(carousel, { changedTouches: [{ clientX: 200 + dx, clientY: 100 + dy }] })
  }
  swipe(-20, 0)
  swipe(-60, 90)
  expect(shown()).toHaveTextContent('First slide')
  swipe(-80, 10)
  expect(shown()).toHaveTextContent('Second slide')
  swipe(80, 0)
  expect(shown()).toHaveTextContent('First slide')
  advance(20000)
  expect(shown()).toHaveTextContent('First slide')
})

it('ignores a touch the browser cancels', () => {
  render(<Default />)
  const carousel = screen.getByRole('region', { name: 'Announcements' })
  fireEvent.touchStart(carousel, { touches: [{ clientX: 200, clientY: 100 }] })
  fireEvent.touchCancel(carousel)
  fireEvent.touchEnd(carousel, { changedTouches: [{ clientX: 100, clientY: 100 }] })
  expect(shown()).toHaveTextContent('First slide')
})

it('never turns on its own for people who prefer reduced motion', () => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  render(<Default />)
  advance(20000)
  expect(shown()).toHaveTextContent('First slide')
  fireEvent.click(screen.getByRole('button', { name: 'Next slide' }))
  expect(shown()).toHaveTextContent('Second slide')
})

it('shows one slide alone, with no controls', () => {
  render(<OneSlide />)
  expect(screen.getByRole('region', { name: 'Announcements' })).toHaveTextContent('Only slide')
  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.queryByRole('group')).toBeNull()
})
