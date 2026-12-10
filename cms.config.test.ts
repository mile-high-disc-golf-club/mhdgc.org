import { readFile } from 'node:fs/promises'
import { expect, test } from 'vitest'
import { parse } from 'yaml'

import { icons } from './app/design-system/components/icons'
import { listCmsFiles } from './cms.config'
import { blogCategoriesSchema, boardSchema, pageSchema, postSchema } from './content.config'

interface CmsField {
  name: string
  label?: string
  widget: string
  collection?: string
  file?: string
  value_field?: string
  multiple?: boolean
  types?: { name: string; fields?: CmsField[] }[]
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
    files?: { name: string; file: string; fields: CmsField[] }[]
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

test('serves the CMS script and the chunks it loads, without source maps', async () => {
  const files = await listCmsFiles('node_modules/@sveltia/cms/dist')
  expect(files[0]).toBe('sveltia-cms.js')
  expect(files.some((file) => file.startsWith('chunks/'))).toBe(true)
  expect(files.some((file) => file.endsWith('.map'))).toBe(false)
})
