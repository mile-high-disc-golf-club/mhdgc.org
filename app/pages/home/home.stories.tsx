import type { Meta, StoryObj } from '@storybook/react-vite'

import calendarsJson from '~/../content/calendars.json'
import course from '~/../content/images/home/course.jpg'
import welcome from '~/../content/pages/home.md?raw'
import activities from '~/../content/pages/home-activities.md?raw'
import involved from '~/../content/pages/home-involved.md?raw'
import { SiteLayout } from '~/components'
import type { Calendar } from '~/lib'
import { contentPage as page } from '~storybook/content-page'
import { banners } from '~test/fixtures/banners'
import { postSummaries } from '~test/fixtures/blog'
import { emptyResponse, eventsResponse, fixtureNow } from '~test/fixtures/events'

import { HomePage, type HomePageProps } from './home'

const activitiesPage = page(activities)
const welcomePage = page(welcome, {
  '/content/images/home/course.jpg': { src: course, width: 1280, height: 891, sources: [] },
})

const meta = {
  title: 'Pages/Home',
  component: HomePage,
  // In the site's shell, since the banner runs the full width of the window under the
  // header.
  parameters: { layout: 'fullscreen', path: '/' },
  decorators: [
    (Story) => (
      <SiteLayout year={2026}>
        <Story />
      </SiteLayout>
    ),
  ],
  args: {
    banners,
    welcome: welcomePage,
    // content-pipeline/schemas.ts checks the icons when the site builds.
    activities: {
      title: activitiesPage.title,
      features: (activitiesPage.features ?? []) as HomePageProps['activities']['features'],
    },
    involved: page(involved),
    // home.md's photo, which the route reads with readPhoto.
    photo: welcomePage.photo as HomePageProps['photo'],
    // The newest two, as the route reads them.
    posts: postSummaries.slice(0, 2),
    // content-pipeline/schemas.ts checks the icons and colors when the site builds.
    calendars: calendarsJson as Calendar[],
    events: { status: 'ready', response: eventsResponse, now: fixtureNow },
  },
} satisfies Meta<typeof HomePage>
export default meta
type Story = StoryObj<typeof meta>

// The next tag round and tournament on 2026-11-15.
export const Default: Story = {}

export const Phone: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } }

// Before the events load, as the prerendered page starts out.
export const Loading: Story = { args: { events: { status: 'loading' } } }

export const EventsError: Story = { args: { events: { status: 'error' } } }

// Neither calendar has an upcoming event.
export const NoEvents: Story = {
  args: { events: { status: 'ready', response: emptyResponse, now: fixtureNow } },
}

// With no banner slides, or once they've all ended, the page starts with the welcome.
export const NoBanner: Story = { args: { banners: [] } }

// Before the first post is published, the section is left out.
export const NoPosts: Story = { args: { posts: [] } }
