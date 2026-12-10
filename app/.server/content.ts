import { content } from 'virtual:repo-content'

import type { ContentFeature } from '~/content'
import type { IconName } from '~/design-system'
import type { Calendar } from '~/lib'

export function readPage(slug: string) {
  if (!Object.hasOwn(content.pages, slug)) throw new Error(`Unknown content page: ${slug}`)
  return content.pages[slug]
}

export function readBoard() {
  return content.board.map(({ photo, ...member }) => ({
    ...member,
    ...(photo ? { photo: content.images[photo] } : {}),
  }))
}

export function readImage(name: string) {
  if (!Object.hasOwn(content.images, name)) throw new Error(`Unknown content image: ${name}`)
  return content.images[name]
}

/**
 * The club's public calendars, in display order. content.config.ts has checked each
 * icon and color against the design system, so they narrow safely.
 */
export function readCalendars() {
  return content.calendars as Calendar[]
}

/** A page's main `photo`, for a page whose layout needs one, such as Home. */
export function readPhoto(slug: string) {
  const { photo } = readPage(slug)
  if (!photo) throw new Error(`Content page ${slug} has no photo`)
  return photo
}

/**
 * A page's `features`, such as the Home page's activities. content.config.ts has checked
 * each icon against the design system, so they narrow safely.
 */
export function readFeatures(slug: string) {
  const { features } = readPage(slug)
  if (!features) throw new Error(`Content page ${slug} has no features`)
  return features as (ContentFeature & { icon: IconName })[]
}
