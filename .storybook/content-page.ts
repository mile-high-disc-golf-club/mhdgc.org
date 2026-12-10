import { marked } from 'marked'
import { parse } from 'yaml'

import type { ContentImage, ContentPage } from '../app/content'

interface FrontMatter extends Omit<Partial<ContentPage>, 'photo'> {
  photo?: { src: string; alt: string }
}

/**
 * For stories only: a content page from its Markdown source, imported with `?raw`.
 * The build reads pages with gray-matter, which needs Node's `Buffer`, so it can't run
 * in Storybook's browser. This reads the front matter as YAML instead;
 * content.config.ts still checks every page when the site builds. `images` maps
 * a photo's repository path, such as /content/images/home/course.jpg, to the
 * image a story imported for it.
 */
export function contentPage(
  source: string,
  images: Record<string, ContentImage> = {},
): ContentPage {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source)
  if (!match) throw new Error('Content page has no front matter')
  const fields = parse(match[1]) as FrontMatter | null
  const photo = fields?.photo
  if (photo && !Object.hasOwn(images, photo.src))
    throw new Error(`Pass the image for ${photo.src} to contentPage`)
  return {
    title: fields?.title ?? '',
    description: fields?.description ?? '',
    ...(photo ? { photo: { image: images[photo.src], alt: photo.alt } } : {}),
    ...(fields?.features ? { features: fields.features } : {}),
    html: marked.parse(source.slice(match[0].length), { async: false }),
  }
}
