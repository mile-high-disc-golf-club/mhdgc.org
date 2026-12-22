import matter from 'gray-matter'
import { Marked } from 'marked'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { z } from 'zod'

import type { ContentData, ContentImage, ContentSection } from '../app/content'
import { type ImageMode, listContentImages, planImage, remoteImage } from './images.ts'
import { postExcerpt } from './markdown.ts'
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

/** A JSON file's contents, or `missing` when there's no file. */
async function readJson(path: string, missing: unknown): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return missing
    throw error
  }
}

export async function compileContent(root: string, { images }: { images: ImageMode }) {
  const data: ContentData = {
    pages: {},
    board: [],
    banners: [],
    calendars: [],
    blogCategories: [],
    posts: [],
    images: {},
  }
  // Only `local` mode serves files from the site itself: path to bytes.
  const assets = new Map<string, Buffer>()
  for (const file of await listContentImages(root)) {
    const original = await readFile(join(root, 'images', file))
    const plan = await planImage(original)
    if (images === 'remote') {
      data.images[file] = remoteImage(plan)
    } else {
      const extension = file
        .slice(file.lastIndexOf('.') + 1)
        .toLowerCase()
        .replace('jpeg', 'jpg')
      const path = `/content-assets/${plan.hash}.${extension}`
      assets.set(path, original)
      data.images[file] = { src: path, width: plan.width, height: plan.height, sources: [] }
    }
  }
  function image(name: string) {
    const result = data.images[name]
    if (!Object.hasOwn(data.images, name)) throw new Error(`Unknown content image: ${name}`)
    return result
  }
  data.board = boardSchema.parse(JSON.parse(await readFile(join(root, 'board.json'), 'utf8')))
  for (const member of data.board) if (member.photo) image(member.photo)
  // No file means no banner, as an empty list does.
  data.banners = bannersSchema
    .parse(await readJson(join(root, 'banners.json'), []))
    .map(({ image: photo, ...banner }) => ({
      ...banner,
      ...(photo ? { image: { image: image(photo.src), alt: photo.alt } } : {}),
    }))
  data.calendars = calendarsSchema.parse(
    JSON.parse(await readFile(join(root, 'calendars.json'), 'utf8')),
  )
  // Raw HTML is rejected: prose stays in the design system, and photos must use
  // ResponsiveImage instead of bypassing the image pipeline through Markdown.
  const markdown = new Marked({
    renderer: {
      html() {
        throw new Error('Raw HTML is not supported in content Markdown')
      },
      image() {
        throw new Error('Use ResponsiveImage for photos, not Markdown image syntax')
      },
      heading({ depth, tokens }) {
        if (depth !== 2 && depth !== 3) throw new Error('Markdown headings must be ## or ###')
        return `<h${depth}>${this.parser.parseInline(tokens)}</h${depth}>\n`
      },
      link({ href, tokens }) {
        if (!/^(https?:\/\/|mailto:|\/(?![/\\])|#)/i.test(href))
          throw new Error(`Unsupported link: ${href}`)
        const escaped = href
          .replaceAll('&', '&amp;')
          .replaceAll('"', '&quot;')
          .replaceAll('<', '&lt;')
        return `<a href="${escaped}">${this.parser.parseInline(tokens)}</a>`
      },
    },
  })
  // Every content file's source, to check its links to section anchors at the end.
  const sources: { where: string; source: string }[] = []
  // Each section page's anchors, by its path: its sections' ids and its fixed anchors.
  const anchors = new Map<string, Set<string>>()
  for (const file of (await readdir(join(root, 'pages'))).sort()) {
    if (!file.endsWith('.md')) continue
    const pageSlug = file.slice(0, -3)
    const where = `content/pages/${file}`
    const source = await readFile(join(root, 'pages', file), 'utf8')
    sources.push({ where, source })
    const { data: frontmatter, content } = matter(source)
    const meta = pageSchema.parse(frontmatter)
    const sectionPage = Object.hasOwn(sectionPages, pageSlug) ? sectionPages[pageSlug] : undefined
    if (sectionPage) {
      // Its text is in sections, which the CMS edits, so a body would go unseen there.
      if (content.trim()) throw new Error(`${where}: write the page's text in a section`)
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
    data.pages[pageSlug] = {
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
      html: await markdown.parse(content),
    }
  }
  // The blog: its categories, then a post per Markdown file, newest first.
  data.blogCategories = blogCategoriesSchema.parse(
    JSON.parse(await readFile(join(root, 'blog-categories.json'), 'utf8')),
  )
  const categories = new Map(data.blogCategories.map((category) => [category.slug, category]))
  for (const file of (await readdir(join(root, 'blog'))).sort()) {
    if (!file.endsWith('.md')) continue
    const postSlug = file.slice(0, -3)
    const where = `content/blog/${file}`
    if (!slug.safeParse(postSlug).success)
      throw new Error(`${where}: name it with lowercase letters, digits and hyphens`)
    const source = await readFile(join(root, 'blog', file), 'utf8')
    sources.push({ where, source })
    const { data: frontmatter, content } = matter(source)
    const meta = postSchema.parse(frontmatter)
    const html = await markdown.parse(content)
    const excerpt = postExcerpt(markdown, content)
    if (!excerpt) throw new Error(`${where}: write the post's text`)
    data.posts.push({
      slug: postSlug,
      title: meta.title,
      date: meta.date,
      author: meta.author,
      categories: meta.categories.map((name) => {
        const category = categories.get(name)
        if (!category) throw new Error(`${where}: unknown category ${name}`)
        return category
      }),
      ...(meta.media?.type === 'video'
        ? { media: { type: 'video', id: meta.media.url, thumbnail: image(meta.media.thumbnail) } }
        : meta.media?.type === 'photos'
          ? {
              media: {
                type: 'photos',
                photos: meta.media.photos.map(({ src, alt }) => ({ image: image(src), alt })),
              },
            }
          : {}),
      excerpt,
      html,
    })
  }
  // Newest first; posts from the same day by title.
  data.posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
  // A link to a section page's anchor, such as Home's /membership#how-to-join, must
  // name one the page has, so renaming a section's id can't silently break it. Only
  // content is checked: links in the site's code, such as the 404 page's
  // /about#contact-us, go to fixed anchors. A link is a site path or a full
  // mhdgc.org URL, with or without a trailing slash, after a space, quote or bracket.
  // Anchors are slugs, so punctuation after one, as in "see /membership#how-to-join.",
  // isn't part of it.
  const sectionLink = /(?<=^|[\s("'[])(?:https?:\/\/(?:www\.)?mhdgc\.org)?(\/[\w/-]*?)\/?#([\w-]+)/g
  for (const { where, source } of sources)
    for (const [, path, anchor] of source.matchAll(sectionLink)) {
      const ids = anchors.get(path)
      if (ids && !ids.has(anchor))
        throw new Error(`${where}: ${path} has no section with the id ${anchor}`)
    }
  return { data, assets }
}

/** A section as the page renders it: Markdown as HTML, and its photo as an image. */
async function compileSection(
  section: z.output<typeof sectionSchema>,
  markdown: Marked,
  image: (name: string) => ContentImage,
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
