import matter from 'gray-matter'
import type { Marked } from 'marked'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { z } from 'zod'

import type {
  BlogCategory,
  BlogPost,
  ContentBanner,
  ContentData,
  ContentImage,
  ContentPage,
  ContentSection,
  PostMedia,
} from '../app/content'
import { compileImages, type ImageMode } from './images.ts'
import { contentMarkdown, postExcerpt } from './markdown.ts'
import {
  bannersSchema,
  blogCategoriesSchema,
  boardSchema,
  calendarsSchema,
  pageSchema,
  postSchema,
  sectionPages,
  type sectionSchema,
  slug,
} from './schemas.ts'

/** The compiled image for a path inside `content/images`. Throws when there's no such photo. */
type ImageLookup = (name: string) => ContentImage

/** A Markdown file in `content/`, split into its front matter and body. */
interface ContentFile {
  /** The file's name without `.md`. */
  name: string
  /** Its path in the repository, for error messages. */
  where: string
  /** The whole file, to check its links to section anchors. */
  source: string
  frontmatter: unknown
  body: string
}

export async function compileContent(root: string, { images: mode }: { images: ImageMode }) {
  const { images, assets } = await compileImages(root, mode)
  function image(name: string) {
    if (!Object.hasOwn(images, name)) throw new Error(`Unknown content image: ${name}`)
    return images[name]
  }

  const board = boardSchema.parse(await readJson(join(root, 'board.json')))
  for (const member of board) if (member.photo) image(member.photo)
  // No file means no banner, as an empty list does.
  const banners = compileBanners(await readJson(join(root, 'banners.json'), []), image)
  const calendars = calendarsSchema.parse(await readJson(join(root, 'calendars.json')))

  const markdown = contentMarkdown()
  const pageFiles = await readMarkdownFiles(root, 'pages')
  const { pages, anchors } = await compilePages(pageFiles, markdown, image)

  const blogCategories = blogCategoriesSchema.parse(
    await readJson(join(root, 'blog-categories.json')),
  )
  const postFiles = await readMarkdownFiles(root, 'blog')
  const posts = await compilePosts(postFiles, blogCategories, markdown, image)

  checkSectionLinks([...pageFiles, ...postFiles], anchors)

  const data: ContentData = { pages, board, banners, calendars, blogCategories, posts, images }
  return { data, assets }
}

/** A JSON file's contents, or `missing`, when it's given, if there's no file. */
async function readJson(path: string, missing?: unknown): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (missing !== undefined && (error as NodeJS.ErrnoException).code === 'ENOENT') return missing
    throw error
  }
}

/** The Markdown files in a folder of `content/`, by name. */
async function readMarkdownFiles(root: string, folder: string): Promise<ContentFile[]> {
  const files = (await readdir(join(root, folder))).filter((file) => file.endsWith('.md')).sort()
  return Promise.all(
    files.map(async (file) => {
      const where = `content/${folder}/${file}`
      const source = await readFile(join(root, folder, file), 'utf8')
      const { data: frontmatter, content: body } = matter(source)
      return { name: file.slice(0, -3), where, source, frontmatter, body }
    }),
  )
}

function compileBanners(source: unknown, image: ImageLookup): ContentBanner[] {
  return bannersSchema.parse(source).map(({ image: photo, ...banner }) => ({
    ...banner,
    ...(photo ? { image: { image: image(photo.src), alt: photo.alt } } : {}),
  }))
}

/**
 * The pages by name, and each section page's anchors by its path: its sections' ids
 * and its fixed anchors.
 */
async function compilePages(files: ContentFile[], markdown: Marked, image: ImageLookup) {
  const pages: Record<string, ContentPage> = {}
  const anchors = new Map<string, Set<string>>()
  for (const { name, where, frontmatter, body } of files) {
    const meta = pageSchema.parse(frontmatter)
    const sectionPage = Object.hasOwn(sectionPages, name) ? sectionPages[name] : undefined
    if (sectionPage) {
      // Its text is in sections, which the CMS edits, so a body would go unseen there.
      if (body.trim()) throw new Error(`${where}: write the page's text in a section`)
      const ids = new Set(sectionPage.fixedAnchors)
      for (const { id } of meta.sections ?? []) {
        if (id === undefined) continue
        if (ids.has(id)) throw new Error(`${where}: the page already has the anchor ${id}`)
        ids.add(id)
      }
      anchors.set(sectionPage.path, ids)
    } else if (meta.sections) {
      throw new Error(`${where}: this page doesn't show sections`)
    }
    pages[name] = {
      title: meta.title,
      description: meta.description,
      ...(meta.ogImage ? { ogImage: image(meta.ogImage) } : {}),
      ...(meta.photo ? { photo: { image: image(meta.photo.src), alt: meta.photo.alt } } : {}),
      ...(meta.features ? { features: meta.features } : {}),
      ...(meta.sections
        ? {
            sections: await Promise.all(
              meta.sections.map((section) => compileSection(section, markdown, image)),
            ),
          }
        : {}),
      html: await markdown.parse(body),
    }
  }
  return { pages, anchors }
}

/** A section as the page renders it: Markdown as HTML, and its photo as an image. */
async function compileSection(
  section: z.output<typeof sectionSchema>,
  markdown: Marked,
  image: ImageLookup,
): Promise<ContentSection> {
  const id = section.id === undefined ? {} : { id: section.id }
  switch (section.type) {
    case 'text':
      return {
        type: 'text',
        ...id,
        heading: section.heading,
        html: await markdown.parse(section.body),
        ...(section.button ? { button: section.button } : {}),
        style: section.style,
      }
    case 'photo-text':
      return {
        type: 'photo-text',
        ...id,
        ...(section.heading === undefined ? {} : { heading: section.heading }),
        html: await markdown.parse(section.body),
        photo: { image: image(section.photo.src), alt: section.photo.alt },
        photoPosition: section.photoPosition,
      }
    case 'steps':
      return {
        type: 'steps',
        ...id,
        heading: section.heading,
        ...(section.intro === undefined ? {} : { introHtml: await markdown.parse(section.intro) }),
        steps: section.steps,
        ...(section.note === undefined ? {} : { noteHtml: await markdown.parse(section.note) }),
      }
  }
}

/** The blog's posts, newest first; posts from the same day by title. */
async function compilePosts(
  files: ContentFile[],
  blogCategories: BlogCategory[],
  markdown: Marked,
  image: ImageLookup,
): Promise<BlogPost[]> {
  const categories = new Map(blogCategories.map((category) => [category.slug, category]))
  const posts: BlogPost[] = []
  for (const { name, where, frontmatter, body } of files) {
    if (!slug.safeParse(name).success)
      throw new Error(`${where}: name it with lowercase letters, digits and hyphens`)
    const meta = postSchema.parse(frontmatter)
    const html = await markdown.parse(body)
    const excerpt = postExcerpt(markdown, body)
    if (!excerpt) throw new Error(`${where}: write the post's text`)
    posts.push({
      slug: name,
      title: meta.title,
      date: meta.date,
      author: meta.author,
      categories: meta.categories.map((categorySlug) => {
        const category = categories.get(categorySlug)
        if (!category) throw new Error(`${where}: unknown category ${categorySlug}`)
        return category
      }),
      ...(meta.media ? { media: compileMedia(meta.media, image) } : {}),
      excerpt,
      html,
    })
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
}

function compileMedia(
  media: NonNullable<z.output<typeof postSchema>['media']>,
  image: ImageLookup,
): PostMedia {
  if (media.type === 'video')
    return { type: 'video', id: media.url, thumbnail: image(media.thumbnail) }
  return {
    type: 'photos',
    photos: media.photos.map(({ src, alt }) => ({ image: image(src), alt })),
  }
}

// A link to a section page's anchor, such as Home's /membership#how-to-join, must
// name one the page has, so renaming a section's id can't silently break it. Only
// content is checked: links in the site's code, such as the 404 page's
// /about#contact-us, go to fixed anchors. A link is a site path or a full
// mhdgc.org URL, with or without a trailing slash, after a space, quote or bracket.
// Anchors are slugs, so punctuation after one, as in "see /membership#how-to-join.",
// isn't part of it.
const sectionLink = /(?<=^|[\s("'[])(?:https?:\/\/(?:www\.)?mhdgc\.org)?(\/[\w/-]*?)\/?#([\w-]+)/g

function checkSectionLinks(files: ContentFile[], anchors: Map<string, Set<string>>) {
  for (const { where, source } of files)
    for (const [, path, anchor] of source.matchAll(sectionLink)) {
      const ids = anchors.get(path)
      if (ids && !ids.has(anchor))
        throw new Error(`${where}: ${path} has no section with the id ${anchor}`)
    }
}
