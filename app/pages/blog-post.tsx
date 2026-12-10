import { Link } from 'react-router'

import { PhotoGallery, TextLink, YouTubeEmbed } from '~/components'
import type { BlogPost } from '~/content'
import { Badge, Prose, Text } from '~/design-system'
import { categoryLink, postDate } from '~/lib'

export interface BlogPostPageProps {
  post: BlogPost
}

/**
 * One post: its categories, title, date and author, then its video, its text and its
 * photos. Each category links to the blog filtered to it.
 */
export function BlogPostPage({ post }: BlogPostPageProps) {
  const { media } = post
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <header className="flex flex-col gap-3">
        <TextLink to="/blog" standalone>
          All posts
        </TextLink>
        <ul aria-label="Categories" className="flex flex-wrap gap-2">
          {post.categories.map((category) => (
            <li key={category.slug}>
              {/* The badge is the visible link; the tap target around it is 44px tall. */}
              <Link
                to={categoryLink(category.slug)}
                aria-label={`More ${category.name} posts`}
                className="-my-2.5 inline-flex min-h-11 items-center rounded-full hover:*:underline"
              >
                <Badge tone="primary" icon="tag">
                  {category.name}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
        <Text.H1>{post.title}</Text.H1>
        <Text.Body color="muted">
          <time dateTime={post.date}>{postDate(post.date)}</time> · {post.author}
        </Text.Body>
      </header>
      {media?.type === 'video' && (
        <YouTubeEmbed
          id={media.id}
          title={post.title}
          thumbnail={media.thumbnail}
          sizes="(min-width: 768px) 768px, 100vw"
        />
      )}
      <Prose html={post.html} />
      {media?.type === 'photos' && <PhotoGallery photos={media.photos} />}
    </article>
  )
}
