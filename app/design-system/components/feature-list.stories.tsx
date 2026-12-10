import type { Meta, StoryObj } from '@storybook/react-vite'

import { Band } from './band'
import { FeatureList } from './feature-list'
import { textLinkClasses } from './text'
import { Text } from './text'

const meta = {
  title: 'Design system/FeatureList',
  component: FeatureList,
  // The Home page's What We Do list, word for word from content/pages/home-activities.md.
  args: {
    features: [
      {
        icon: 'tag',
        title: 'Weekly Tag Matches',
        description:
          'Friendly competition where members battle for better bag tag numbers and bragging rights',
      },
      {
        icon: 'trophy',
        title: 'Tournaments',
        description: 'From casual leagues to sanctioned tournaments and charity events',
      },
      {
        icon: 'shovel',
        title: 'Course Cleanups & Improvements',
        description: 'Helping maintain and improve the courses we love',
      },
      {
        icon: 'users-group',
        title: 'Community Building',
        description: 'Welcoming players of all skill levels into the Colorado disc golf scene',
      },
      {
        icon: 'heart-handshake',
        title: 'Charity Fundraising',
        description:
          'Our Winter Warriors league and Ice Bowl raise thousands of dollars every year for Food Bank of the Rockies',
      },
    ],
  },
  // Under a section heading and as wide as the site's pages, as on the Home page.
  render: (args) => (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <Text.H2>What We Do</Text.H2>
      <FeatureList {...args} />
    </div>
  ),
} satisfies Meta<typeof FeatureList>

export default meta
type Story = StoryObj<typeof meta>

// Three across from `lg`, two from `sm`.
export const Default: Story = {}

// One column.
export const Phone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }

// In a Band, as on the Home page: light text and gold icons on navy.
export const InBand: Story = {
  args: { on: 'band' },
  render: (args) => (
    <div className="mx-auto max-w-5xl">
      <Band>
        <Text.H2 color="current">What We Do</Text.H2>
        <FeatureList {...args} />
      </Band>
    </div>
  ),
}

export const InBandOnPhone: Story = {
  ...InBand,
  globals: { viewport: { value: 'mobile', isRotated: false } },
}

// Each ending with a link to read more, as on the Home page. Links in a Band are light.
export const WithActions: Story = {
  ...InBand,
  args: {
    on: 'band',
    features: meta.args.features.map((feature) => ({
      ...feature,
      action: (
        <a href="#more" className={textLinkClasses({ standalone: true })}>
          <Text.Link>Read more about {feature.title}</Text.Link>
        </a>
      ),
    })),
  },
}
