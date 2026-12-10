import { useSearchParams } from 'react-router'

import { PostCard } from '~/components'
import type { BlogCategory, PostSummary } from '~/content'
import { Prose, Text, ToggleChip } from '~/design-system'
import { filterPosts, parseCategories, toggleCategory, useHydrated } from '~/lib'

export interface BlogPageProps {
  title: string
  html: string
  categories: BlogCategory[]
  /** Newest first. */
  posts: PostSummary[]
}

/**
 * Every post as a card, newest first, with a chip per category to filter them. Picked
 * categories are in `?category=`, so a filtered view can be shared. None picked shows
 * every post, as the prerendered page does. The HTML has no query, so a link to a
 * filtered view shows every post until hydration, then filters.
 */
export function BlogPage({ title, html, categories, posts }: BlogPageProps) {
  const [params, setParams] = useSearchParams()
  const hydrated = useHydrated()
  const available = categories.map(({ slug }) => slug)
  const picked = hydrated ? parseCategories(params, available) : []
  const shown = filterPosts(posts, picked)
  // Only categories with posts get a chip.
  const used = categories.filter((category) =>
    posts.some((post) => post.categories.some(({ slug }) => slug === category.slug)),
  )
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Text.H1>{title}</Text.H1>
        {html && <Prose html={html} />}
      </div>
      {used.length > 1 && (
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          {used.map((category) => (
            <ToggleChip
              key={category.slug}
              pressed={picked.includes(category.slug)}
              color="primary"
              icon="tag"
              onClick={() => {
                setParams(toggleCategory(params, available, category.slug), {
                  replace: true,
                  preventScrollReset: true,
                })
              }}
            >
              {category.name}
            </ToggleChip>
          ))}
        </div>
      )}
      {shown.length > 0 ? (
        <ul aria-label="Posts" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((post) => (
            <li key={post.slug}>
              <PostCard post={post} heading="h2" />
            </li>
          ))}
        </ul>
      ) : (
        <Text.Body color="muted">
          {posts.length > 0
            ? 'No posts in these categories yet.'
            : 'No posts yet, check back soon.'}
        </Text.Body>
      )}
    </div>
  )
}
