import { data } from 'react-router'

import { contentAssetsOrigin } from '~/../shared/content-assets'
import { readPost } from '~/.server'
import { BlogPostPage } from '~/pages/blog-post'
import { NotFoundPage } from '~/pages/not-found'
import { pageMeta } from '~/seo'
import { pageTitle } from '~/site'

import type { Route } from './+types/blog-post'

// The post's video thumbnail and photos come from the image host.
export const links: Route.LinksFunction = () => [{ rel: 'preconnect', href: contentAssetsOrigin }]

// Every post is prerendered (react-router.config.ts). Any other slug reaches the
// Worker, which renders the 404 page with a 404 status, as routes/not-found.tsx does.
export function loader({ params }: Route.LoaderArgs) {
  const post = readPost(params.slug)
  return post ? { post } : data({ post: null }, { status: 404 })
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  const { post } = loaderData
  if (!post) return [{ title: pageTitle('Page not found') }, { name: 'robots', content: 'noindex' }]
  const ogImage =
    post.media?.type === 'video'
      ? post.media.thumbnail
      : post.media?.type === 'photos'
        ? post.media.photos[0].image
        : undefined
  return pageMeta(`/blog/${post.slug}`, {
    title: post.title,
    description: post.excerpt,
    ...(ogImage ? { ogImage } : {}),
  })
}

export default function BlogPostRoute({ loaderData }: Route.ComponentProps) {
  return loaderData.post ? <BlogPostPage post={loaderData.post} /> : <NotFoundPage />
}
