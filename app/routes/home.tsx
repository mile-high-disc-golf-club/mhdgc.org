import { contentAssetsOrigin } from '~/../shared/content-assets'
import { readCalendars, readFeatures, readPage, readPhoto, readPosts } from '~/.server'
import { useEvents } from '~/lib'
import { HomePage } from '~/pages/home'
import { pageMeta } from '~/seo'

import type { Route } from './+types/home'

// The page's photos come from the image host, so connect to it before the HTML
// reaches them.
export const links: Route.LinksFunction = () => [{ rel: 'preconnect', href: contentAssetsOrigin }]

export function loader() {
  return {
    welcome: readPage('home'),
    activities: {
      title: readPage('home-activities').title,
      features: readFeatures('home-activities'),
    },
    involved: readPage('home-involved'),
    photo: readPhoto('home'),
    posts: readPosts(2),
    calendars: readCalendars(),
  }
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  const { description, ogImage } = loaderData.welcome
  return pageMeta('/', { description, ogImage })
}

export default function HomeRoute({ loaderData }: Route.ComponentProps) {
  return <HomePage {...loaderData} events={useEvents()} />
}
