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

it('pauses and plays from its first control, and announces slides while paused', () => {
  render(<Default />)
  const pause = screen.getByRole('button', { name: 'Pause slides' })
  // The rotation control comes before the others, as the WAI-ARIA pattern asks.
  expect(screen.getAllByRole('button')[0]).toBe(pause)
  fireEvent.click(pause)
  advance(20000)
  expect(shown()).toHaveTextContent('First slide')
  expect(shown().parentElement).toHaveAttribute('aria-live', 'polite')
  fireEvent.click(screen.getByRole('button', { name: 'Play slides' }))
  advance(6000)
  expect(shown()).toHaveTextContent('Second slide')
})

it('moves with previous, next and the picker, which marks the shown slide', () => {
  render(<Default />)
  fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }))
  expect(shown()).toHaveTextContent('Third slide')
  fireEvent.click(screen.getByRole('button', { name: 'Next slide' }))
  expect(shown()).toHaveTextContent('First slide')
  const second = screen.getByRole('button', { name: 'Slide 2: Second slide' })
  fireEvent.click(second)
  expect(shown()).toHaveTextContent('Second slide')
  expect(second).toHaveAttribute('aria-current', 'true')
  expect(screen.getByRole('button', { name: 'Slide 1: First slide' })).not.toHaveAttribute(
    'aria-current',
  )
  // Picking a slide gives it the full interval.
  advance(5999)
  expect(shown()).toHaveTextContent('Second slide')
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
  expect(screen.getByRole('button', { name: 'Play slides' })).toHaveFocus()
  await new Promise((resolve) => setTimeout(resolve, 120))
  expect(shown()).toHaveTextContent('First slide')
})

it('changes slides with a swipe, but not with a short or mostly vertical one', () => {
  render(<Default />)
  const carousel = screen.getByRole('region', { name: 'Announcements' })
  function swipe(dx: number, dy: number) {
    fireEvent.touchStart(carousel, { touches: [{ clientX: 200, clientY: 100 }] })
    fireEvent.touchEnd(carousel, { changedTouches: [{ clientX: 200 + dx, clientY: 100 + dy }] })
  }
  swipe(-80, 10)
  expect(shown()).toHaveTextContent('Second slide')
  swipe(80, 0)
  expect(shown()).toHaveTextContent('First slide')
  swipe(-20, 0)
  swipe(-60, 90)
  expect(shown()).toHaveTextContent('First slide')
})

it('starts paused for people who prefer reduced motion', () => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  render(<Default />)
  expect(screen.getByRole('button', { name: 'Play slides' })).toBeInTheDocument()
  advance(20000)
  expect(shown()).toHaveTextContent('First slide')
})

it('shows one slide alone, with no controls', () => {
  render(<OneSlide />)
  expect(screen.getByRole('region', { name: 'Announcements' })).toHaveTextContent('Only slide')
  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.queryByRole('group')).toBeNull()
})
