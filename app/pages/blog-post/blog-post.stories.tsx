import type { Meta, StoryObj } from '@storybook/react-vite'

import { photosPost, textPost, videoPost } from '~test/fixtures/blog'

import { BlogPostPage } from './blog-post'

const meta = {
  title: 'Pages/BlogPost',
  component: BlogPostPage,
  args: { post: videoPost },
} satisfies Meta<typeof BlogPostPage>

export default meta
type Story = StoryObj<typeof meta>

// A video above the text.
export const Video: Story = {}

// Photos below the text.
export const Photos: Story = { args: { post: photosPost } }

export const TextOnly: Story = { args: { post: textPost } }

export const Phone: Story = {
  args: { post: photosPost },
  globals: { viewport: { value: 'mobile', isRotated: false } },
}
