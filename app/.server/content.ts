import { content } from 'virtual:repo-content'

import type { ContentFeature, PostSummary } from '~/content'
import type { IconName } from '~/design-system'
import { type Banner, type Calendar, currentBanners, postSummary } from '~/lib'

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
 * The Home page banner's slides still showing on `today`, a Denver day, in order. A
 * build leaves out the ones that have ended, and the page hides any that end before
 * the next one. content-pipeline/schemas.ts has checked each illustration's name, so they
 * narrow safely.
 */
export function readBanners(today: string) {
  return currentBanners(content.banners, today) as Banner[]
}

/**
 * The club's public calendars, in display order. content-pipeline/schemas.ts has checked each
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
 * A page's `features`, such as the Home page's activities. content-pipeline/schemas.ts has checked
 * each icon against the design system, so they narrow safely.
 */
export function readFeatures(slug: string) {
  const { features } = readPage(slug)
  if (!features) throw new Error(`Content page ${slug} has no features`)
  return features as (ContentFeature & { icon: IconName })[]
}

/** A page's `sections`, in order, or none when it has none yet, such as About. */
export function readSections(slug: string) {
  return readPage(slug).sections ?? []
}

/** The blog's categories, in the order the filter shows them. */
export function readBlogCategories() {
  return content.blogCategories
}

/** Every blog post as a card shows it, newest first, or the newest `limit`. */
export function readPosts(limit?: number): PostSummary[] {
  const posts = limit === undefined ? content.posts : content.posts.slice(0, limit)
  return posts.map(postSummary)
}

/** One blog post by its slug, or undefined when there's none. */
export function readPost(slug: string) {
  return content.posts.find((post) => post.slug === slug)
}
