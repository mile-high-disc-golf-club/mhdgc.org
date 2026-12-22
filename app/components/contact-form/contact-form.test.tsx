import { composeStories } from '@storybook/react-vite'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import type { ContactOutcome } from '~/lib'
import { mockTurnstile } from '~test/mocks/turnstile'

import * as stories from './contact-form.stories'

const { Default } = composeStories(stories)

const sendMessage = vi.fn<() => Promise<ContactOutcome>>()
beforeEach(() => {
  sendMessage.mockResolvedValue({ status: 'sent' })
  window.turnstile = mockTurnstile()
})
afterEach(() => {
  vi.resetAllMocks()
  delete window.turnstile
})

const box = (name: string) => screen.getByRole('textbox', { name })
const send = () => userEvent.click(screen.getByRole('button', { name: 'Send message' }))
async function fill() {
  await userEvent.type(box('Name'), ' Jane Smith ')
  await userEvent.type(box('Email'), 'jane@example.com')
  await userEvent.type(box('Comment'), 'Hello')
}

test('sends the message and moves focus to the confirmation in place of the form', async () => {
  render(<Default sendMessage={sendMessage} />)
  await fill()
  await send()
  expect(await screen.findByText('Message sent')).toBeInTheDocument()
  expect(sendMessage).toHaveBeenCalledExactlyOnceWith({
    name: 'Jane Smith',
    email: 'jane@example.com',
    comment: 'Hello',
    token: 'test-token',
    website: '',
  })
  expect(document.activeElement).toHaveTextContent('jane@example.com')
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
})

test('focuses the first field with an error, and clears an error once edited', async () => {
  render(<Default sendMessage={sendMessage} />)
  await userEvent.type(box('Name'), 'Jane')
  await send()
  await waitFor(() => {
    expect(box('Email')).toHaveFocus()
  })
  expect(box('Email')).toHaveAccessibleDescription('Enter your email address')
  expect(box('Comment')).toHaveAccessibleDescription('Enter a comment')
  expect(box('Name')).not.toHaveAccessibleDescription()

  await userEvent.type(box('Email'), 'j')
  expect(box('Email')).not.toHaveAccessibleDescription()
  expect(box('Email')).toHaveFocus()
  expect(sendMessage).not.toHaveBeenCalled()
})

test("shows the Worker's field errors the same way", async () => {
  sendMessage.mockResolvedValue({ status: 'invalid', errors: { comment: 'Too long' } })
  render(<Default sendMessage={sendMessage} />)
  await fill()
  await send()
  await waitFor(() => {
    expect(box('Comment')).toHaveFocus()
  })
  expect(box('Comment')).toHaveAccessibleDescription('Too long')
})

test.each([
  ['unverified', "The security check didn't pass"],
  ['limited', 'Wait a minute'],
  ['failed', 'Try again later'],
] as const)('keeps the message and gets a new token when it is %s', async (status, text) => {
  sendMessage.mockResolvedValue({ status })
  const turnstile = mockTurnstile()
  const renderWidget = vi.spyOn(turnstile, 'render')
  const remove = vi.spyOn(turnstile, 'remove')
  window.turnstile = turnstile
  render(<Default sendMessage={sendMessage} />)
  await fill()
  await send()
  expect(await screen.findByRole('alert')).toHaveTextContent(text)
  expect(box('Comment')).toHaveValue('Hello')
  expect(remove).toHaveBeenCalledOnce()
  await waitFor(() => {
    expect(renderWidget).toHaveBeenCalledTimes(2)
  })

  sendMessage.mockResolvedValue({ status: 'sent' })
  await send()
  expect(await screen.findByText('Message sent')).toBeInTheDocument()
})

test('ignores another press while sending', async () => {
  sendMessage.mockReturnValue(new Promise(() => undefined))
  render(<Default sendMessage={sendMessage} />)
  await fill()
  await send()
  const button = screen.getByRole('button', { name: /Sending…/ })
  expect(button).toHaveFocus()
  await waitFor(() => {
    expect(sendMessage).toHaveBeenCalledOnce()
  })
  await userEvent.click(button)
  expect(sendMessage).toHaveBeenCalledOnce()
})

test('sends by itself once a slow security check passes', async () => {
  let pass: (token: string) => void = () => undefined
  window.turnstile = {
    render: (_container, options) => {
      pass = options.callback
      return 'widget'
    },
    remove: () => undefined,
  }
  render(<Default sendMessage={sendMessage} />)
  await fill()
  await send()
  expect(await screen.findByRole('status')).toHaveTextContent('Waiting for the security check')
  expect(sendMessage).not.toHaveBeenCalled()
  pass('late-token')
  expect(await screen.findByText('Message sent')).toBeInTheDocument()
  expect(sendMessage).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ token: 'late-token' }),
  )
})

test("says when the security check can't run", async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  window.turnstile = mockTurnstile('errors')
  render(<Default sendMessage={sendMessage} />)
  expect(await screen.findByRole('alert')).toHaveTextContent("The security check couldn't load")
})

test('hides the honeypot from people and screen readers', () => {
  const { container } = render(<Default sendMessage={sendMessage} />)
  const honeypot = container.querySelector('input[name="website"]')
  expect(honeypot).toHaveAttribute('tabindex', '-1')
  expect(honeypot?.closest('[aria-hidden="true"]')).not.toBeNull()
  expect(screen.getAllByRole('textbox')).toHaveLength(3)
})
