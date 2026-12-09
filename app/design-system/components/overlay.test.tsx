import { composeStories } from '@storybook/react-vite'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'

import * as stories from './overlay.stories'

const { Toggled, Sheet, Dialog, WithFooter, WithoutClose } = composeStories(stories)
it.each([Sheet, Dialog])('labels the native dialog', (Story) => {
  render(<Story />)
  expect(screen.getByRole('dialog', { name: 'Event details' })).toHaveAttribute('open')
})
it.each(['Close', 'Escape', 'backdrop'])('closes with %s and restores scrolling', (method) => {
  render(<Toggled />)
  fireEvent.click(screen.getByRole('button', { name: 'Open overlay' }))
  const dialog = screen.getByRole('dialog')
  expect(document.body.style.overflow).toBe('hidden')
  if (method === 'Close') fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
  if (method === 'Escape') fireEvent(dialog, new Event('cancel', { cancelable: true }))
  if (method === 'backdrop') {
    fireEvent.pointerDown(dialog)
    fireEvent.click(dialog)
  }
  expect(dialog).not.toHaveAttribute('open')
  expect(document.body.style.overflow).toBe('')
})
it('keeps content clicks open', () => {
  render(<Toggled />)
  fireEvent.click(screen.getByRole('button', { name: 'Open overlay' }))
  fireEvent.click(screen.getByText('Close, press Escape or tap outside.'))
  expect(screen.getByRole('dialog')).toHaveAttribute('open')
})
it('puts actions together in the footer', () => {
  render(<WithFooter />)
  expect(screen.getByRole('button', { name: 'Save' }).closest('footer')).toContainElement(
    screen.getByRole('button', { name: 'Cancel' }),
  )
})
it('supports replacing Close with a footer action', () => {
  render(<WithoutClose />)
  expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()
})
it('stays open when a drag from inside the panel ends on the backdrop', () => {
  render(<Toggled />)
  fireEvent.click(screen.getByRole('button', { name: 'Open overlay' }))
  const dialog = screen.getByRole('dialog')
  fireEvent.pointerDown(screen.getByText('Close, press Escape or tap outside.'))
  fireEvent.click(dialog)
  expect(dialog).toHaveAttribute('open')
})
