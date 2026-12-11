import type { Meta, StoryObj } from '@storybook/react-vite'

import { contentPage as page } from '~/../.storybook/content-page'
import tags from '~/../content/images/membership/bag-tags.jpg'
import membership from '~/../content/pages/membership.md?raw'
import type { ContentSection } from '~/content'

import { PageSections } from './page-sections'

// The Membership page's sections, one of each type, so the copy is the club's own.
const { title, sections } = page(membership, {
  '/content/images/membership/bag-tags.jpg': { src: tags, width: 1152, height: 1152, sources: [] },
})
function section<Type extends ContentSection['type']>(type: Type) {
  const found = sections?.find((candidate) => candidate.type === type)
  if (!found) throw new Error(`content/pages/membership.md has no ${type} section`)
  return found as Extract<ContentSection, { type: Type }>
}
const text = section('text')
const photoText = section('photo-text')
const steps = section('steps')

const meta = {
  title: 'Components/PageSections',
  component: PageSections,
  // The page's own gap spaces the sections, as on Membership.
  decorators: [
    (Story) => (
      <div className="flex flex-col gap-10">
        <Story />
      </div>
    ),
  ],
  args: { sections: sections ?? [] },
} satisfies Meta<typeof PageSections>

export default meta
type Story = StoryObj<typeof meta>

// Every section on the Membership page, in order.
export const Membership: Story = {}

export const TextCard: Story = { args: { sections: [text] } }

export const TextPlain: Story = { args: { sections: [{ ...text, style: 'plain' }] } }

export const TextWithoutButton: Story = {
  args: { sections: [{ ...text, style: 'plain', button: undefined }] },
}

export const PhotoLeft: Story = { args: { sections: [photoText] } }

export const PhotoRight: Story = {
  args: { sections: [{ ...photoText, photoPosition: 'right' }] },
}

export const PhotoWithHeading: Story = {
  args: { sections: [{ ...photoText, heading: title, id: 'about-tags' }] },
}

// An anchor without a heading, for linking to the photo.
export const PhotoWithAnchor: Story = { args: { sections: [{ ...photoText, id: 'bag-tags' }] } }

export const Steps: Story = { args: { sections: [steps] } }

export const StepsWithoutIntroOrNote: Story = {
  args: { sections: [{ ...steps, introHtml: undefined, noteHtml: undefined }] },
}

export const Phone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }
