import { composeStories } from '@storybook/react-vite'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { eventKey } from '~/../shared/api'

import * as stories from './event-actions.stories'

const { Default, Cancelled, WithoutLocation } = composeStories(stories)
afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'share')
  Reflect.deleteProperty(navigator, 'clipboard')
})
it('shares the title and date with a clean event link', async () => {
  const share = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'share', { configurable: true, get: () => share })
  render(<Default />)
  fireEvent.click(screen.getByRole('button', { name: 'Share' }))
  await waitFor(() => expect(share).toHaveBeenCalledOnce())
  const data = share.mock.calls[0][0] as ShareData
  expect(data.title).toBe(stories.default.args.event.title)
  expect(data.text).toContain('Sunday, November 1')
  const url = new URL(data.url ?? '')
  expect(url.pathname).toBe('/events')
  expect([...url.searchParams]).toEqual([['event', eventKey(stories.default.args.event)]])
})
it('copies a link when native sharing is unavailable and confirms it', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'share', { configurable: true, get: () => undefined })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => ({ writeText }) })
  render(<Default />)
  fireEvent.click(screen.getByRole('button', { name: 'Share' }))
  expect(await screen.findByText('Link copied')).toBeInTheDocument()
  const [text, link] = (writeText.mock.calls[0][0] as string).split('\n')
  expect(text).toContain(stories.default.args.event.title)
  expect(text).toContain('Sunday, November 1')
  expect(new URL(link).searchParams.get('event')).toBe(eventKey(stories.default.args.event))
})
it('offers only Share on a cancellation', () => {
  render(<Cancelled />)
  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(screen.queryByText('Add to calendar')).not.toBeInTheDocument()
})
it('omits Directions when location is missing and links the calendar download', () => {
  render(<WithoutLocation />)
  expect(screen.queryByRole('link', { name: /Directions/ })).not.toBeInTheDocument()
  fireEvent.click(screen.getByText('Add to calendar'))
  expect(screen.getByRole('link', { name: /Apple or Outlook/ })).toHaveAttribute(
    'href',
    `/api/events/${encodeURIComponent(eventKey(stories.default.args.event))}.ics`,
  )
})

it('falls back to copying if native sharing fails', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'share', {
    configurable: true,
    get: () => vi.fn().mockRejectedValue(new Error('Unsupported')),
  })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => ({ writeText }) })
  render(<Default />)
  fireEvent.click(screen.getByRole('button', { name: 'Share' }))
  expect(await screen.findByText('Link copied')).toBeInTheDocument()
})
it('leaves a dismissed native share sheet alone', async () => {
  const share = vi.fn().mockRejectedValue(new DOMException('Dismissed', 'AbortError'))
  const writeText = vi.fn()
  Object.defineProperty(navigator, 'share', { configurable: true, get: () => share })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => ({ writeText }) })
  render(<Default />)
  fireEvent.click(screen.getByRole('button', { name: 'Share' }))
  await waitFor(() => expect(share).toHaveBeenCalledOnce())
  expect(writeText).not.toHaveBeenCalled()
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})

describe('Add to calendar menu', () => {
  function openMenu() {
    render(<Default />)
    const details = screen.getByText('Add to calendar').closest('details')
    if (!details) throw new Error('No menu')
    details.open = true
    fireEvent(details, new Event('toggle'))
    return details
  }

  it('closes on a press outside it', () => {
    const details = openMenu()
    fireEvent.pointerDown(document.body)
    expect(details.open).toBe(false)
  })

  it('stays open for a press inside it and a blur with nothing focused, as Safari clicks', () => {
    const details = openMenu()
    const link = screen.getByRole('link', { name: /Apple or Outlook/ })
    fireEvent.pointerDown(link)
    fireEvent.blur(link, { relatedTarget: null })
    expect(details.open).toBe(true)
  })

  it('closes once an item is chosen, or when Tab leaves it', () => {
    const details = openMenu()
    fireEvent.click(screen.getByRole('link', { name: /Google Calendar/ }))
    expect(details.open).toBe(false)
    details.open = true
    fireEvent(details, new Event('toggle'))
    fireEvent.blur(screen.getByRole('link', { name: /Google Calendar/ }), {
      relatedTarget: screen.getByRole('button', { name: 'Share' }),
    })
    expect(details.open).toBe(false)
  })
})
