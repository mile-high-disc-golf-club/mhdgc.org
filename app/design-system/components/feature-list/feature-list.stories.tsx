import type { Meta, StoryObj } from '@storybook/react-vite'

import { Text, textLinkClasses } from '../text'
import { FeatureList } from './feature-list'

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

// Navy cards, two across from `md`, each ending with a link, as on the Home page.
export const Cards: Story = {
  args: {
    variant: 'cards',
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

export const CardsOnPhone: Story = {
  ...Cards,
  globals: { viewport: { value: 'mobile', isRotated: false } },
}
