import type { Meta, StoryObj } from '@storybook/react-vite'

import { StoryGrid } from '~storybook/components/story-grid'

import { Input } from '../input'
import { Textarea } from '../textarea'
import { Field } from './field'

const meta = {
  title: 'Design system/Field',
  component: Field,
  args: { label: 'Email', children: <Input name="email" type="email" /> },
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

// Each control, with and without an error.
export const Overview: Story = {
  render: () => (
    <StoryGrid
      columns={['default', 'with an error']}
      rows={[
        { label: 'Input', control: <Input name="name" defaultValue="Jane Smith" /> },
        { label: 'Textarea', control: <Textarea name="comment" defaultValue="Hello" /> },
      ].map(({ label, control }) => ({
        label,
        cells: [
          <Field key="default" label="Label">
            {control}
          </Field>,
          <Field key="error" label="Label" error="What to fix">
            {control}
          </Field>,
        ],
      }))}
    />
  ),
}

export const Default: Story = {}

export const WithError: Story = { args: { error: 'Enter a valid email address' } }

export const Multiline: Story = {
  args: { label: 'Comment', children: <Textarea name="comment" /> },
}
