import { composeStories } from '@storybook/react-vite'
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import * as stories from './field.stories'

const { Default, Multiline, WithError } = composeStories(stories)

it('labels the control inside it', () => {
  render(<Default />)
  const input = screen.getByRole('textbox', { name: 'Email' })
  expect(input).toHaveAttribute('name', 'email')
  expect(input).toBeValid()
  expect(input).not.toHaveAccessibleDescription()
})

it('labels a textarea the same way', () => {
  render(<Multiline />)
  expect(screen.getByRole('textbox', { name: 'Comment' }).tagName).toBe('TEXTAREA')
})

it('marks the control invalid and describes it with the error', () => {
  render(<WithError />)
  const input = screen.getByRole('textbox', { name: 'Email' })
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(input).toHaveAccessibleDescription('Enter a valid email address')
})
