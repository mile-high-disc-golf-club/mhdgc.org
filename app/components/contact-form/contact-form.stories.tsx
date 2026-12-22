import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import type { ContactOutcome } from '~/lib'
import { mockTurnstile } from '~test/mocks/turnstile'

import { ContactForm } from './contact-form'

function withTurnstile(result?: Parameters<typeof mockTurnstile>[0]) {
  return () => {
    window.turnstile = mockTurnstile(result)
    return () => {
      delete window.turnstile
    }
  }
}

const sendMessage = (): Promise<ContactOutcome> => Promise.resolve({ status: 'sent' })

const meta = {
  title: 'Components/ContactForm',
  component: ContactForm,
  args: { sendMessage },
  beforeEach: withTurnstile(),
} satisfies Meta<typeof ContactForm>

export default meta
type Story = StoryObj<typeof meta>

async function send(canvasElement: HTMLElement) {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Send message' }))
}
const fillAndSend: Story['play'] = async ({ canvasElement }) => {
  const canvas = within(canvasElement)
  await userEvent.type(canvas.getByLabelText('Name'), 'Jane Smith')
  await userEvent.type(canvas.getByLabelText('Email'), 'jane@example.com')
  await userEvent.type(canvas.getByLabelText('Comment'), 'When is the next tag round?')
  await send(canvasElement)
}

export const Default: Story = {}

export const Phone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }

// Sent with every field empty: each shows its error and the first has focus.
export const Invalid: Story = {
  play: async ({ canvasElement }) => {
    await send(canvasElement)
    await waitFor(() => expect(within(canvasElement).getByLabelText('Name')).toHaveFocus())
  },
}

export const Sending: Story = {
  args: { sendMessage: () => new Promise(() => undefined) },
  play: fillAndSend,
}

export const Sent: Story = { play: fillAndSend }

// The Worker turned down the Turnstile token.
export const Unverified: Story = {
  args: { sendMessage: () => Promise.resolve({ status: 'unverified' }) },
  play: fillAndSend,
}

export const Limited: Story = {
  args: { sendMessage: () => Promise.resolve({ status: 'limited' }) },
  play: fillAndSend,
}

export const Failed: Story = {
  args: { sendMessage: () => Promise.resolve({ status: 'failed' }) },
  play: fillAndSend,
}

// Submitted before Turnstile gave a token, so it waits for one.
export const CheckPending: Story = {
  beforeEach: withTurnstile('stays pending'),
  play: fillAndSend,
}

// Turnstile couldn't run, for example because an extension blocks it.
export const CheckBlocked: Story = { beforeEach: withTurnstile('errors') }
