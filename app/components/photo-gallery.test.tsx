import { composeStories } from '@storybook/react-vite'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import * as stories from './photo-gallery.stories'

const { Several, One } = composeStories(stories)

test('enlarges a photo and moves through them, wrapping at either end', () => {
  render(<Several />)
  const thumbnails = screen.getAllByRole('button', { name: /^Enlarge photo/ })
  expect(thumbnails).toHaveLength(3)
  expect(thumbnails[0]).toHaveAccessibleName(
    'Enlarge photo 1 of 3: Disc golf basket among evergreen trees, with gondolas and mountains beyond',
  )
  fireEvent.click(thumbnails[1])
  const dialog = screen.getByRole('dialog', { name: 'Photo 2 of 3' })
  expect(dialog.querySelector('img')).toHaveAttribute('alt', 'Sample photo of bag tags')

  fireEvent.click(screen.getByRole('button', { name: 'Next photo' }))
  expect(screen.getByRole('dialog', { name: 'Photo 3 of 3' })).toBeInTheDocument()
  fireEvent.keyDown(document, { key: 'ArrowRight' })
  expect(screen.getByRole('dialog', { name: 'Photo 1 of 3' })).toBeInTheDocument()
  fireEvent.keyDown(document, { key: 'ArrowLeft' })
  expect(screen.getByRole('dialog', { name: 'Photo 3 of 3' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Previous photo' }))
  expect(screen.getByRole('dialog', { name: 'Photo 2 of 3' })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  // Closed, the arrow keys do nothing.
  fireEvent.keyDown(document, { key: 'ArrowRight' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('shows one photo at full width, with its alt text and no dialog', () => {
  render(<One />)
  expect(screen.queryByRole('button')).toBeNull()
  expect(
    screen.getByRole('img', {
      name: 'Disc golf basket among evergreen trees, with gondolas and mountains beyond',
    }),
  ).toBeInTheDocument()
})
