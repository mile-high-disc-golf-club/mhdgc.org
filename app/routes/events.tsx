import type { ShouldRevalidateFunctionArgs } from 'react-router'

import { readCalendars, readPage } from '~/.server'
import { useEvents } from '~/lib'
import { EventsPage } from '~/pages/events'
import { pageMeta } from '~/seo'

import type { Route } from './+types/events'

export function loader() {
  return { ...readPage('events'), calendars: readCalendars() }
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta('/events', loaderData)
}

// The filter and view live in the query. Changing them needs nothing new from
// the loader, whose data was prerendered.
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname === nextUrl.pathname ? false : defaultShouldRevalidate
}

export default function EventsRoute({ loaderData }: Route.ComponentProps) {
  return <EventsPage {...loaderData} state={useEvents()} />
}
