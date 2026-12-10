import type { ShouldRevalidateFunctionArgs } from 'react-router'

import { contentAssetsOrigin } from '~/../shared/content-assets'
import { readBlogCategories, readPage, readPosts } from '~/.server'
import { BlogPage } from '~/pages/blog'
import { pageMeta } from '~/seo'

import type { Route } from './+types/blog'

// The cards' thumbnails come from the image host.
export const links: Route.LinksFunction = () => [{ rel: 'preconnect', href: contentAssetsOrigin }]

export function loader() {
  return { ...readPage('blog'), categories: readBlogCategories(), posts: readPosts() }
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta('/blog', loaderData)
}

// The filter lives in the query. Changing it needs nothing new from the loader, whose
// data was prerendered.
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname === nextUrl.pathname ? false : defaultShouldRevalidate
}

export default function BlogRoute({ loaderData }: Route.ComponentProps) {
  return <BlogPage {...loaderData} />
}
