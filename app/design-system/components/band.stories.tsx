import type { Meta, StoryObj } from '@storybook/react-vite'

import { Band } from './band'
import { buttonClasses } from './button'
import { Text } from './text'

const meta = {
  title: 'Design system/Band',
  component: Band,
  args: {
    children: (
      <>
        <Text.H2 color="current">Thursday doubles</Text.H2>
        <Text.Body>Random partners, two rounds, all skill levels.</Text.Body>
        <div>
          <a href="#doubles" className={buttonClasses({ variant: 'secondary' })}>
            <Text.Button>Sign up</Text.Button>
          </a>
        </div>
      </>
    ),
  },
} satisfies Meta<typeof Band>

export default meta
type Story = StoryObj<typeof meta>

// Light text on navy, with a secondary button. Tab to the button to see the light
// focus outline.
export const Default: Story = {}

export const Phone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }
