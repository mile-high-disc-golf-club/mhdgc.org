import type { Meta, StoryObj } from '@storybook/react-vite'

import { contentPage as page } from '~/../.storybook/content-page'
import calendarsJson from '~/../content/calendars.json'
import course from '~/../content/images/home/course.jpg'
import classic from '~/../content/images/videos/bypfs7tfhni.jpg'
import challenge from '~/../content/images/videos/f2dkiwxatsy.jpg'
import welcome from '~/../content/pages/home.md?raw'
import activities from '~/../content/pages/home-activities.md?raw'
import involved from '~/../content/pages/home-involved.md?raw'
import { emptyResponse, eventsResponse, fixtureNow } from '~/events.fixtures'
import type { Calendar } from '~/lib'

import { HomePage, type HomePageProps } from './home'

const activitiesPage = page(activities)
const welcomePage = page(welcome, {
  '/content/images/home/course.jpg': { src: course, width: 1280, height: 891, sources: [] },
})

const meta = {
  title: 'Pages/Home',
  component: HomePage,
  args: {
    welcome: welcomePage,
    // content.config.ts checks the icons when the site builds.
    activities: {
      title: activitiesPage.title,
      features: (activitiesPage.features ?? []) as HomePageProps['activities']['features'],
    },
    involved: page(involved),
    // home.md's photo, which the route reads with readPhoto.
    photo: welcomePage.photo as HomePageProps['photo'],
    classic: { src: classic, width: 1280, height: 720, sources: [] },
    challenge: { src: challenge, width: 1280, height: 720, sources: [] },
    // content.config.ts checks the icons and colors when the site builds.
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
