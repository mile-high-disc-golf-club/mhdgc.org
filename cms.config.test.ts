import { readFile } from 'node:fs/promises'
import { expect, test } from 'vitest'
import { parse } from 'yaml'

import { icons } from './app/design-system/components/icons'
import { listCmsFiles } from './cms.config'
import { boardSchema, pageSchema } from './content.config'

interface CmsField {
  name: string
  widget: string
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
  collections: { name: string; files: { file: string; fields: CmsField[] }[] }[]
}

const config = parse(await readFile('public/admin/config.yml', 'utf8')) as CmsConfig

function fieldsOf(file: string) {
  const entry = config.collections
    .flatMap((collection) => collection.files)
    .find((candidate) => candidate.file === file)
  if (!entry) throw new Error(`The CMS doesn't edit ${file}`)
  return Object.fromEntries(entry.fields.map((field) => [field.name, field]))
}

test('edits board.json with the fields its schema allows', () => {
  const [list] = config.collections
    .flatMap((collection) => collection.files)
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

test('serves the CMS script and the chunks it loads, without source maps', async () => {
  const files = await listCmsFiles('node_modules/@sveltia/cms/dist')
  expect(files[0]).toBe('sveltia-cms.js')
  expect(files.some((file) => file.startsWith('chunks/'))).toBe(true)
  expect(files.some((file) => file.endsWith('.map'))).toBe(false)
})
