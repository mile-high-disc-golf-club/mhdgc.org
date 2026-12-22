import { marked } from 'marked'
import { parse } from 'yaml'

import type { ContentImage, ContentPage, ContentSection } from '../app/content'

type Photo = { src: string; alt: string }
// A section as the file stores it: Markdown, and a photo's path in the repository.
type SectionSource =
  | (Omit<Extract<ContentSection, { type: 'text' }>, 'html' | 'style'> & {
      body: string
      style?: 'plain' | 'card'
    })
  | (Omit<Extract<ContentSection, { type: 'photo-text' }>, 'html' | 'photo' | 'photoPosition'> & {
      body: string
      photo: Photo
      photoPosition?: 'left' | 'right'
    })
  | (Omit<Extract<ContentSection, { type: 'steps' }>, 'introHtml' | 'noteHtml'> & {
      intro?: string
      note?: string
    })
interface FrontMatter extends Omit<Partial<ContentPage>, 'photo' | 'sections'> {
  photo?: Photo
  sections?: SectionSource[]
}

/**
 * For stories only: a content page from its Markdown source, imported with `?raw`.
 * The build reads pages with gray-matter, which needs Node's `Buffer`, so it can't run
 * in Storybook's browser. This reads the front matter as YAML instead;
 * content-pipeline/schemas.ts still checks every page when the site builds. `images` maps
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
  function photoOf({ src, alt }: Photo) {
    if (!Object.hasOwn(images, src)) throw new Error(`Pass the image for ${src} to contentPage`)
    return { image: images[src], alt }
  }
  const html = (markdown: string) => marked.parse(markdown, { async: false })
  return {
    title: fields?.title ?? '',
    description: fields?.description ?? '',
    ...(fields?.photo ? { photo: photoOf(fields.photo) } : {}),
    ...(fields?.features ? { features: fields.features } : {}),
    ...(fields?.sections
      ? {
          sections: fields.sections.map((section): ContentSection => {
            switch (section.type) {
              case 'text': {
                const { body, style = 'plain', ...rest } = section
                return { ...rest, style, html: html(body) }
              }
              case 'photo-text': {
                const { body, photo, photoPosition = 'left', ...rest } = section
                return { ...rest, photoPosition, html: html(body), photo: photoOf(photo) }
              }
              case 'steps': {
                const { intro, note, ...rest } = section
                return {
                  ...rest,
                  ...(intro === undefined ? {} : { introHtml: html(intro) }),
                  ...(note === undefined ? {} : { noteHtml: html(note) }),
                }
              }
            }
          }),
        }
      : {}),
    html: html(source.slice(match[0].length)),
  }
}
