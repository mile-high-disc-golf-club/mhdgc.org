import { marked } from 'marked'
import { parse } from 'yaml'

import type { ContentPage } from '../app/content'

/**
 * For stories only: a content page from its Markdown source, imported with `?raw`.
 * The build reads pages with gray-matter, which needs Node's `Buffer`, so it can't run
 * in Storybook's browser. This reads the front matter as YAML instead;
 * content.config.ts still checks every page when the site builds.
 */
export function contentPage(source: string): ContentPage {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source)
  if (!match) throw new Error('Content page has no front matter')
  const fields = parse(match[1]) as Partial<ContentPage> | null
  return {
    title: fields?.title ?? '',
    description: fields?.description ?? '',
    ...(fields?.features ? { features: fields.features } : {}),
    html: marked.parse(source.slice(match[0].length), { async: false }),
  }
}
