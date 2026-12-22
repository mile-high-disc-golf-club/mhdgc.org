import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Button } from '../button'
import { Text } from '../text'
import { Overlay } from './overlay'

const meta = {
  title: 'Design system/Overlay',
  component: Overlay,
  args: {
    open: true,
    onOpenChange: () => undefined,
    title: 'Event details',
    children: <Text.Body>A short paragraph.</Text.Body>,
  },
} satisfies Meta<typeof Overlay>
export default meta
type Story = StoryObj<typeof meta>

// Overlays are modal, so their two looks are shown separately rather than in a grid.
export const Sheet: Story = { args: { variant: 'sheet' } }
export const Dialog: Story = { args: { variant: 'dialog' } }
// For something big, such as a photo.
export const WideDialog: Story = { args: { variant: 'dialog', size: 'wide' } }
export const LongContent: Story = {
  args: {
    children: Array.from({ length: 60 }, (_, i) => (
      <Text.Body key={i}>Paragraph {i + 1}.</Text.Body>
    )),
  },
}
export const WithFooter: Story = {
  args: {
    actions: (
      <>
        <Button>Save</Button>
        <Button variant="secondary">Cancel</Button>
      </>
    ),
  },
}
export const WithoutClose: Story = { args: { ...WithFooter.args, closeButton: false } }
export const HeaderActions: Story = {
  args: { headerActions: <Button variant="secondary">More</Button> },
}
function ToggledOverlay() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open overlay</Button>
      <Overlay open={open} onOpenChange={setOpen} title="Event details">
        <Text.Body>Close, press Escape or tap outside.</Text.Body>
      </Overlay>
    </>
  )
}
export const Toggled: Story = { render: () => <ToggledOverlay /> }
