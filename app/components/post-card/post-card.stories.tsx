import type { Meta, StoryObj } from '@storybook/react-vite'

import { postSummaries } from '~test/fixtures/blog'

import { PostCard } from './post-card'

const [video, , photos, text] = postSummaries

const meta = {
  title: 'Components/PostCard',
  component: PostCard,
  args: { post: video, heading: 'h2' },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PostCard>

export default meta
type Story = StoryObj<typeof meta>

// Led by the video's thumbnail, with a play mark.
export const Video: Story = {}

// Led by the first photo.
export const Photos: Story = { args: { post: photos } }

// No media: text only, with a title that wraps.
export const TextOnly: Story = { args: { post: text } }
