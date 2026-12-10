// The blog's `?category=` filter and post dates. Pure functions, so the page and its
// tests share them.
import type { BlogPost, ContentImage, PostMedia, PostSummary } from '~/content'

/**
 * The categories picked in `?category=videos,tournaments`, in `available`'s order.
 * Slugs that aren't in `available` are ignored. None picked shows every post.
 */
export function parseCategories(params: URLSearchParams, available: string[]): string[] {
  const asked = new Set((params.get('category') ?? '').split(','))
  return available.filter((slug) => asked.has(slug))
}

// Picks or unpicks one category, keeping the other parameters. Unpicking the last one
// drops `?category=`.
export function toggleCategory(
  params: URLSearchParams,
  available: string[],
  slug: string,
): URLSearchParams {
  const picked = parseCategories(params, available)
  const next = picked.includes(slug)
    ? picked.filter((item) => item !== slug)
    : available.filter((item) => item === slug || picked.includes(item))
  const result = new URLSearchParams(params)
  if (next.length === 0) result.delete('category')
  else result.set('category', next.join(','))
  return result
}

// The posts in any of the picked categories, or every post when none is picked.
export function filterPosts<Post extends Pick<BlogPost, 'categories'>>(
  posts: Post[],
  picked: string[],
): Post[] {
  if (picked.length === 0) return posts
  const set = new Set(picked)
  return posts.filter((post) => post.categories.some((category) => set.has(category.slug)))
}

// The /blog link that shows one category's posts.
export function categoryLink(slug: string): string {
  return `/blog?${new URLSearchParams({ category: slug })}`
}

const postDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})

// A post's `YYYY-MM-DD` date as "December 10, 2026". A calendar date, not a moment, so
// it's read and shown in UTC and never shifts a day.
export function postDate(date: string): string {
  return postDateFormat.format(new Date(`${date}T00:00:00Z`))
}

// The image that stands for a post, on its card and in link previews: the video's
// thumbnail or the first photo.
export function postImage(media: PostMedia | undefined): ContentImage | undefined {
  if (media?.type === 'video') return media.thumbnail
  if (media?.type === 'photos') return media.photos[0].image
  return undefined
}

// A post as a card shows it, without its body.
export function postSummary(post: BlogPost): PostSummary {
  const { slug, title, date, author, categories, excerpt, media } = post
  const summary = { slug, title, date, author, categories, excerpt }
  const image = postImage(media)
  return image ? { ...summary, thumbnail: { image, video: media?.type === 'video' } } : summary
}
