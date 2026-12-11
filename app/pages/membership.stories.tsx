import type { Meta, StoryObj } from '@storybook/react-vite'

import { contentPage as page } from '~/../.storybook/content-page'
import tags from '~/../content/images/membership/bag-tags.jpg'
import membership from '~/../content/pages/membership.md?raw'

import { MembershipPage } from './membership'

const { title, sections = [] } = page(membership, {
  '/content/images/membership/bag-tags.jpg': { src: tags, width: 1152, height: 1152, sources: [] },
})

const meta = {
  title: 'Pages/Membership',
  component: MembershipPage,
  args: { title, sections },
} satisfies Meta<typeof MembershipPage>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Phone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }
