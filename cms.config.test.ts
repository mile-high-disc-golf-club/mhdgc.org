import { readFile } from 'node:fs/promises'
import { expect, test } from 'vitest'
import { parse } from 'yaml'
import { z } from 'zod'

import { bannerArtNames } from './app/banner-art/names'
import { icons } from './app/design-system/components/icon/icons'
import { listCmsFiles } from './cms.config'
import {
  bannersSchema,
  blogCategoriesSchema,
  boardSchema,
  pageSchema,
  postSchema,
  sectionPages,
  sectionSchema,
} from './content-pipeline/schemas'

interface CmsField {
  name: string
  label?: string
  widget: string
  collection?: string
  file?: string
  value_field?: string
  multiple?: boolean
  types?: { name: string; widget: string; fields?: CmsField[] }[]
  default?: string
  required?: boolean
  min?: number
  root?: boolean
  readonly?: boolean
  media_folder?: string
  public_folder?: string
  pattern?: [string, string]
  options?: { label: string; value: string }[]
  fields?: CmsField[]
}
interface CmsConfig {
  collections: {
    name: string
    folder?: string
    media_folder?: string
    public_folder?: string
    fields?: CmsField[]
    files?: {
      name: string
      file: string
      media_folder?: string
      public_folder?: string
      fields: CmsField[]
    }[]
  }[]
}

const config = parse(await readFile('public/admin/config.yml', 'utf8')) as CmsConfig

function fieldsOf(file: string) {
  const entry = config.collections
    .flatMap((collection) => collection.files ?? [])
    .find((candidate) => candidate.file === file)
  if (!entry) throw new Error(`The CMS doesn't edit ${file}`)
  return Object.fromEntries(entry.fields.map((field) => [field.name, field]))
}

test('edits board.json with the fields its schema allows', () => {
  const [list] = config.collections
    .flatMap((collection) => collection.files ?? [])
    .filter(({ file }) => file === 'content/board.json')
    .map(({ fields }) => fields)
    .flat()
  expect(list).toMatchObject({ widget: 'list', root: true })

  const member = boardSchema.element.shape
  const fields = Object.fromEntries((list.fields ?? []).map((field) => [field.name, field]))
  expect(Object.keys(fields)).toEqual(Object.keys(member))
  // Optional in the CMS exactly where the schema allows it to be missing.
  expect(fields.photo).toMatchObject({ widget: 'image', required: false })
  expect(fields.roles).toMatchObject({ widget: 'list', required: false })
  expect(fields.tenure).toMatchObject({ widget: 'list', min: 1 })
  expect(fields.name.required).toBeUndefined()
})

test('edits the Home page files with the fields their schema allows', () => {
  const page = pageSchema.shape
  const welcome = fieldsOf('content/pages/home.md')
  const activities = fieldsOf('content/pages/home-activities.md')
  const involved = fieldsOf('content/pages/home-involved.md')
  // Each field is a page field, or the Markdown body below the front matter.
  for (const fields of [welcome, activities, involved])
    for (const name of Object.keys(fields)) expect([...Object.keys(page), 'body']).toContain(name)
  // Every page needs a title and description, so the CMS keeps them.
  for (const fields of [welcome, activities, involved])
    expect(Object.keys(fields)).toEqual(expect.arrayContaining(['title', 'description']))

  // Home needs its photo; its path must be in content/images, where the build finds it.
  expect(welcome.photo).toMatchObject({ widget: 'object' })
  expect(welcome.photo.required).toBeUndefined()
  const photo = Object.fromEntries((welcome.photo.fields ?? []).map((field) => [field.name, field]))
  expect(Object.keys(photo)).toEqual(['src', 'alt'])
  expect(photo.src).toMatchObject({
    widget: 'image',
    media_folder: '/content/images/home',
    public_folder: '/content/images/home',
  })

  const { features } = activities
  expect(features).toMatchObject({ widget: 'list', min: 1 })
  const feature = Object.fromEntries((features.fields ?? []).map((field) => [field.name, field]))
  expect(Object.keys(feature)).toEqual(['icon', 'title', 'description', 'link'])
  // Every icon offered is one the design system has. Not every icon is offered: most
  // are for the site's own UI, such as menu and close.
  const iconNames = Object.keys(icons)
  for (const { value } of feature.icon.options ?? []) expect(iconNames).toContain(value)
  expect(feature.link).toMatchObject({ widget: 'object', required: false })
  const href = feature.link.fields?.find(({ name }) => name === 'href')
  const pattern = new RegExp(href?.pattern?.[0] ?? '')
  expect(['/events', '/membership#how-to-join'].every((path) => pattern.test(path))).toBe(true)
  expect(
    ['https://example.com', '//example.com', '/\\example.com', 'events'].some((path) =>
      pattern.test(path),
    ),
  ).toBe(false)
})

test('edits banners.json with the fields its schema allows', () => {
  const [list] = Object.values(fieldsOf('content/banners.json'))
  expect(list).toMatchObject({ widget: 'list', root: true })
  const banner = bannersSchema.element.shape
  const fields = byName(list.fields)
  expect(Object.keys(fields)).toEqual(Object.keys(banner))
  // Optional in the CMS exactly where the schema allows it to be missing.
  for (const [name, field] of Object.entries(fields))
    expect([name, field.required === false]).toEqual([
      name,
      (banner as Record<string, z.ZodType>)[name] instanceof z.ZodOptional,
    ])

  // Every illustration is offered, and only those.
  expect(fields.art.options?.map(({ value }) => value)).toEqual([...bannerArtNames])
  // An uploaded image lands where the build finds it.
  expect(Object.keys(byName(fields.image.fields))).toEqual(['src', 'alt'])
  expect(byName(fields.image.fields).src).toMatchObject({
    widget: 'image',
    media_folder: '/content/images/banners',
    public_folder: '/content/images/banners',
  })
  expect(Object.keys(byName(fields.link.fields))).toEqual(['text', 'href'])
  expect(fields.ends).toMatchObject({
    widget: 'datetime',
    format: 'YYYY-MM-DD',
    time_format: false,
  })

  // The link pattern takes what the schema takes.
  const pattern = new RegExp(byName(fields.link.fields).href.pattern?.[0] ?? '')
  const href = banner.link.shape.href
  for (const value of [
    '/events',
    '/membership#how-to-join',
    'https://www.discgolfscene.com/tournament/2027_MHDGC_First_Tags',
    'https://pdga.com',
    'http://example.com',
    'https://',
    '//example.com',
    '/\\example.com',
    'events',
    'javascript:alert(1)',
  ])
    expect([value, pattern.test(value)]).toEqual([value, href.safeParse(value).success])
})

function byName(fields: CmsField[] = []) {
  return Object.fromEntries(fields.map((field) => [field.name, field]))
}

test('edits blog posts with the fields their schema allows', () => {
  const blog = config.collections.find(({ folder }) => folder === 'content/blog')
  if (!blog) throw new Error("The CMS doesn't edit content/blog")
  // Uploads land where the build finds them.
  expect(blog).toMatchObject({
    media_folder: '/content/images/blog',
    public_folder: '/content/images/blog',
  })
  const fields = byName(blog.fields)
  expect(Object.keys(fields)).toEqual([...Object.keys(postSchema.shape), 'body'])
  expect(fields.media.required).toBe(false)
  for (const name of ['title', 'date', 'author', 'categories', 'body'])
    expect(fields[name].required).toBeUndefined()

  // Authors are board members, and categories come from the categories file, by slug.
  const board = config.collections.find(({ name }) => name === fields.author.collection)
  const members = board?.files?.find(({ name }) => name === fields.author.file)
  expect(members?.file).toBe('content/board.json')
  expect(fields.author).toMatchObject({ widget: 'relation', value_field: 'members.*.name' })
  expect(members?.fields[0].name).toBe('members')
  const categories = config.collections.find(({ name }) => name === fields.categories.collection)
  const list = categories?.files?.find(({ name }) => name === fields.categories.file)
  expect(list?.file).toBe('content/blog-categories.json')
  expect(fields.categories).toMatchObject({
    widget: 'relation',
    value_field: 'categories.*.slug',
    multiple: true,
    min: 1,
  })

  // Media is one of the schema's types, with the same fields.
  const media = postSchema.shape.media.unwrap().options
  expect(fields.media.types?.map(({ name }) => name)).toEqual(
    media.map((option) => option.shape.type.value),
  )
  for (const option of media) {
    const type = fields.media.types?.find(({ name }) => name === option.shape.type.value)
    expect(['type', ...Object.keys(byName(type?.fields))]).toEqual(Object.keys(option.shape))
  }
  const video = byName(fields.media.types?.find(({ name }) => name === 'video')?.fields)
  const pattern = new RegExp(video.url.pattern?.[0] ?? '')
  for (const url of [
    'https://www.youtube.com/watch?v=BYpfS7tfhNI',
    'https://youtu.be/BYpfS7tfhNI?si=abc',
    'youtube.com/shorts/BYpfS7tfhNI',
  ])
    expect(pattern.test(url)).toBe(true)
  for (const url of ['https://vimeo.com/123', 'BYpfS7tfhNI', 'https://youtu.be/short'])
    expect(pattern.test(url)).toBe(false)
  const photos = byName(fields.media.types?.find(({ name }) => name === 'photos')?.fields)
  expect(photos.photos).toMatchObject({ widget: 'list', min: 1 })
  expect(Object.keys(byName(photos.photos.fields))).toEqual(['src', 'alt'])
})

test('edits blog-categories.json with the fields its schema allows', () => {
  const [list] = Object.values(fieldsOf('content/blog-categories.json'))
  expect(list).toMatchObject({ widget: 'list', root: true })
  const fields = byName(list.fields)
  expect(Object.keys(fields)).toEqual(Object.keys(blogCategoriesSchema.element.shape))
  const pattern = new RegExp(fields.slug.pattern?.[0] ?? '')
  expect(pattern.test('tournament-news')).toBe(true)
  expect(['Videos', 'tournament news', '-videos'].some((slug) => pattern.test(slug))).toBe(false)
})

test('edits each section page with the section types and fields their schema allows', () => {
  const files = config.collections.flatMap((collection) => collection.files ?? [])
  for (const slug of Object.keys(sectionPages)) {
    const file = `content/pages/${slug}.md`
    const entry = files.find((candidate) => candidate.file === file)
    if (!entry) throw new Error(`The CMS doesn't edit ${file}`)
    // Photo uploads land in content/images/<page>/, where the build finds them.
    expect(entry).toMatchObject({
      media_folder: `/content/images/${slug}`,
      public_folder: `/content/images/${slug}`,
    })
    // The text is in sections, so the page's Markdown body isn't offered.
    const fields = byName(entry.fields)
    expect(Object.keys(fields)).toEqual(['title', 'description', 'sections'])
    for (const name of Object.keys(fields)) expect(Object.keys(pageSchema.shape)).toContain(name)
    expect(fields.sections.widget).toBe('list')

    // Each type is one of the schema's, with the same fields, optional in the CMS
    // exactly where the schema allows them to be missing.
    const { types = [] } = fields.sections
    expect(types.map(({ name }) => name)).toEqual(
      sectionSchema.options.map((option) => option.shape.type.value),
    )
    for (const option of sectionSchema.options) {
      const type = types.find(({ name }) => name === option.shape.type.value)
      expect(type?.widget).toBe('object')
      const typeFields = byName(type?.fields)
      expect(['type', ...Object.keys(typeFields)]).toEqual(Object.keys(option.shape))
      for (const [name, field] of Object.entries(typeFields)) {
        const schema = (option.shape as Record<string, z.ZodType>)[name]
        expect([name, field.required === false]).toEqual([name, schema instanceof z.ZodOptional])
        // A field with a default in the schema is a select that starts on it.
        if (schema instanceof z.ZodDefault) {
          const values = (schema.unwrap() as z.ZodEnum).options
          expect(field.widget).toBe('select')
          expect(field.options?.map(({ value }) => value)).toEqual(values)
          expect(field.default).toBe(schema.def.defaultValue)
        }
      }
      // An anchor is a slug, the same as the schema's.
      const id = new RegExp(typeFields.id.pattern?.[0] ?? '')
      expect(['how-to-join', 'tags2'].every((value) => id.test(value))).toBe(true)
      expect(['How to Join', 'how_to_join', '-join', '#join'].some((value) => id.test(value))).toBe(
        false,
      )
    }
    const text = byName(types.find(({ name }) => name === 'text')?.fields)
    const href = new RegExp(byName(text.button.fields).href.pattern?.[0] ?? '')
    expect(['/events', '/about#contact-us'].every((value) => href.test(value))).toBe(true)
    expect(
      ['https://example.com', '//example.com', 'events'].some((value) => href.test(value)),
    ).toBe(false)
    const photoText = byName(types.find(({ name }) => name === 'photo-text')?.fields)
    expect(photoText.photoPosition.options).toEqual([
      { label: 'Left', value: 'left' },
      { label: 'Right', value: 'right' },
    ])
    expect(Object.keys(byName(photoText.photo.fields))).toEqual(['src', 'alt'])
    const steps = byName(types.find(({ name }) => name === 'steps')?.fields)
    expect(steps.steps).toMatchObject({ widget: 'list', min: 1 })
    expect(Object.keys(byName(steps.steps.fields))).toEqual(['title', 'description'])
  }
})

test('serves the CMS script and the chunks it loads, without source maps', async () => {
  const files = await listCmsFiles('node_modules/@sveltia/cms/dist')
  expect(files[0]).toBe('sveltia-cms.js')
  expect(files.some((file) => file.startsWith('chunks/'))).toBe(true)
  expect(files.some((file) => file.endsWith('.map'))).toBe(false)
})
