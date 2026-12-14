import type { Meta, StoryObj } from '@storybook/react-vite'

import { banners, firstTags, iceBowl, iceBowlBadgeImage } from '~/banners.fixtures'

import { HomeBanner } from './home-banner'

const meta = {
  title: 'Components/HomeBanner',
  component: HomeBanner,
  args: { banners },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof HomeBanner>

export default meta
type Story = StoryObj<typeof meta>

// First Tags, then the Ice Bowl with its badge, turning every six seconds.
export const Default: Story = {}

// The narrow art behind the text and button, dimmed with navy, which are centered,
// with a chevron at each side.
export const Phone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }

// One slide shows alone, with no controls.
export const OneSlide: Story = { args: { banners: [iceBowl] } }

// A short line below the title, here from First Tags' Disc Golf Scene page.
export const WithTagline: Story = {
  args: {
    banners: [{ ...firstTags, tagline: 'Tags are Fun, Always Encouraged, Never Required!' }],
  },
}

// The illustration for any other announcement.
export const ClubArt: Story = { args: { banners: [{ ...firstTags, art: 'club' }] } }

// The Ice Bowl's drawn illustration, for a slide without the tournament's badge.
export const IceBowlArt: Story = {
  args: { banners: [{ ...iceBowl, image: undefined, art: 'ice-bowl' }] },
}

// A wide uploaded image in place of an illustration: the tournament's artwork,
// filling the picture's area like the drawn art.
export const UploadedImage: Story = { args: { banners: [iceBowl] } }

// A square uploaded image, the tournament's round badge, shown whole on the navy.
export const SquareImage: Story = {
  args: { banners: [{ ...iceBowl, image: iceBowlBadgeImage }] },
}

// A slide with only a title and a button, linking to a page on the site.
export const Minimal: Story = {
  args: {
    banners: [
      { title: firstTags.title, art: 'club', link: { text: 'See the events', href: '/events' } },
    ],
  },
}

// Every slide has ended since the build: once the page loads, the banner is gone.
export const Ended: Story = {
  args: { banners: [{ ...firstTags, ends: '2000-01-01' }] },
}
