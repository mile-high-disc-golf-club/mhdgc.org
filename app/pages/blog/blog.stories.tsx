import type { Meta, StoryObj } from '@storybook/react-vite'

import { blogCategories, postSummaries } from '~test/fixtures/blog'

import { BlogPage } from './blog'

const meta = {
  title: 'Pages/Blog',
  component: BlogPage,
  args: { title: 'Blog', html: '', categories: blogCategories, posts: postSummaries },
  parameters: { path: '/blog' },
} satisfies Meta<typeof BlogPage>

export default meta
type Story = StoryObj<typeof meta>

// Every post, as the prerendered page shows it.
export const AllPosts: Story = {}

export const Phone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }

// A link to one category, such as a post's category badge.
export const Filtered: Story = { parameters: { path: '/blog?category=videos' } }

// Two categories picked: posts in either show.
export const TwoCategories: Story = { parameters: { path: '/blog?category=videos,samples' } }

// No posts yet.
export const Empty: Story = { args: { posts: [] } }
