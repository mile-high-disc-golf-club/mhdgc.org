import { composeStories } from '@storybook/react-vite'
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import * as stories from './band.stories'

const { Default } = composeStories(stories)

it('is navy with light text, and its headings take that color', () => {
  render(<Default />)
  const band = screen.getByRole('heading', { name: 'Thursday doubles' }).parentElement
  expect(band).toHaveClass('bg-primary', 'text-on-primary')
  expect(screen.getByRole('heading')).toHaveClass('text-current')
})

it('keeps a secondary button dark on white', () => {
  render(<Default />)
  expect(screen.getByRole('link', { name: 'Sign up' })).toHaveClass('bg-surface', 'text-ink')
})
