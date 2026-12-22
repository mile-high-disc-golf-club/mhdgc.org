import { Link } from 'react-router'

import type { PostSummary } from '~/content'
import { Badge, Icon, Text } from '~/design-system'
import { postDate } from '~/lib'

import { ResponsiveImage } from '../responsive-image'

/**
 * A blog post as a card that links to it: its thumbnail, categories, title, date,
 * author and excerpt. `heading` is the title's level under the page's own headings.
 * Lay cards out in a list; each fills its grid cell's height.
 */
export function PostCard({ post, heading }: { post: PostSummary; heading: 'h2' | 'h3' }) {
  const { thumbnail } = post
  return (
    <Link
      to={`/blog/${post.slug}`}
      className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface hover:bg-surface-hover active:bg-surface-hover motion-safe:transition-colors"
    >
      {thumbnail && (
        <div className="relative">
          {/* Decorative: the title names the link. */}
          <ResponsiveImage
            image={thumbnail.image}
            alt=""
            sizes="(min-width: 1024px) 320px, (min-width: 768px) 480px, 100vw"
            className="aspect-video w-full object-cover"
          />
          {thumbnail.video && (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-primary text-on-primary">
                <Icon name="play" filled size="lg" />
              </span>
            </span>
          )}
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap gap-2">
          {post.categories.map((category) => (
            <Badge key={category.slug} tone="primary">
              {category.name}
            </Badge>
          ))}
        </div>
        <Text as={heading} size="xl" weight="semibold" color="ink">
          {post.title}
        </Text>
        <Text.Small color="muted">
          <time dateTime={post.date}>{postDate(post.date)}</time> · {post.author}
          {thumbnail?.video && ' · Video'}
        </Text.Small>
        <Text.Body lines={2}>{post.excerpt}</Text.Body>
      </div>
    </Link>
  )
}
