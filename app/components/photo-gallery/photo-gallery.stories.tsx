import type { Meta, StoryObj } from '@storybook/react-vite'

import { photosPost } from '~test/fixtures/blog'

import { PhotoGallery } from './photo-gallery'

const photos = photosPost.media?.type === 'photos' ? photosPost.media.photos : []

const meta = {
  title: 'Components/PhotoGallery',
  component: PhotoGallery,
  args: { photos },
} satisfies Meta<typeof PhotoGallery>

export default meta
type Story = StoryObj<typeof meta>

// Square thumbnails; press one to enlarge it.
export const Several: Story = {}

// One photo shows at full width, without a dialog.
export const One: Story = { args: { photos: photos.slice(0, 1) } }

export const Phone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }
