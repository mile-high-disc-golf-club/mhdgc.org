import { z } from 'zod'

import { bannerArtNames } from '../app/banner-art/names.ts'
import { icons } from '../app/design-system/components/icon/icons.ts'
import { eventColors } from '../app/design-system/theme/colors.ts'

const text = z.string().trim().min(1)
// A photo's path in the repository, as the CMS stores it (public/admin/config.yml),
// such as /content/images/board/jane-doe.jpg. Parsed to its path inside
// content/images, such as board/jane-doe.jpg, the key in `images`.
const imagesFolder = '/content/images/'
const repositoryImage = z
  .string()
  .startsWith(
    imagesFolder,
    `Use a path in ${imagesFolder}, such as ${imagesFolder}board/jane-doe.jpg`,
  )
  .transform((path) => path.slice(imagesFolder.length))
// A path on the site, such as /events. Browsers read a backslash as a slash, so
// neither may follow the first slash: //host and /\host both leave the site.
const sitePath = /^\/(?![/\\])/
const siteLink = z.strictObject({
  text,
  href: z.string().regex(sitePath, 'Use a path on the site, such as /events'),
})
export const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, digits and hyphens')
// A section's anchor, such as how-to-join in /membership#how-to-join.
const sectionId = slug.optional()
// One of the blocks the CMS adds, edits, reorders and removes on a page with
// sections. The CMS edits these too, so the types and their fields in
// public/admin/config.yml must match.
export const sectionSchema = z.discriminatedUnion(
  'type',
  [
    z.strictObject({
      type: z.literal('text'),
      id: sectionId,
      heading: text,
      // Markdown, rendered with the same rules as a page's body, as are intro and note.
      body: text,
      // A call to action after the text, to a page on the site.
      button: siteLink.optional(),
      style: z.enum(['plain', 'card']).default('plain'),
    }),
    z.strictObject({
      type: z.literal('photo-text'),
      id: sectionId,
      heading: text.optional(),
      body: text,
      photo: z.strictObject({ src: repositoryImage, alt: text }),
      // The photo's side from md up. On phones it's above the text either way.
      photoPosition: z.enum(['left', 'right']).default('left'),
    }),
    z.strictObject({
      type: z.literal('steps'),
      id: sectionId,
      heading: text,
      intro: text.optional(),
      steps: z.array(z.strictObject({ title: text, description: text })).min(1),
      note: text.optional(),
    }),
  ],
  { error: 'Use a section type of text, photo-text or steps' },
)
export const pageSchema = z.strictObject({
  title: text,
  description: text,
  ogImage: text.optional(),
  // A page's main photo and its alt text, such as the Home page's course photo.
  photo: z.strictObject({ src: repositoryImage, alt: text }).optional(),
  // A page that lists a few things with an icon each, such as the Home page's What We Do.
  features: z
    .array(
      z.strictObject({
        icon: z.enum(Object.keys(icons) as (keyof typeof icons)[], {
          error: 'Use an icon name from app/design-system/components/icon/icons.ts',
        }),
        title: text,
        description: text,
        // A call to action after the description, to a page on the site.
        link: siteLink.optional(),
      }),
    )
    .min(1)
    .optional(),
  // The blocks of a page in `sectionPages`, in order.
  sections: z
    .array(sectionSchema)
    .optional()
    .superRefine((sections = [], context) => {
      const seen = new Set<string>()
      sections.forEach(({ id }, index) => {
        if (id === undefined) return
        if (seen.has(id))
          context.addIssue({
            code: 'custom',
            path: [index, 'id'],
            message: `Duplicate section id: ${id}`,
          })
        seen.add(id)
      })
    }),
})

/**
 * The pages built from `sections`, by file in content/pages: the path each is served
 * at, for checking links to its anchors, and the anchors its own code adds after the
 * sections, which a section's `id` can't take.
 */
export const sectionPages: Record<string, { path: string; fixedAnchors: string[] }> = {
  membership: { path: '/membership', fixedAnchors: [] },
  about: { path: '/about', fixedAnchors: ['meet-the-board', 'contact-us'] },
}
// The fields #13 needs: roles may be empty; tenure is one or more lines. The CMS
// edits this file too, so its fields in public/admin/config.yml must match. It
// leaves out an empty roles list, so a missing one means no roles.
export const boardSchema = z.array(
  z.strictObject({
    name: text,
    roles: z.array(text).default([]),
    tenure: z.array(text).min(1),
    photo: repositoryImage.optional(),
  }),
)

// The club's public Google Calendars, in display order, for /api/events (#18)
// and the Events page (#19).
export const calendarsSchema = z
  .array(
    z.strictObject({
      // The full calendar ID, from Google Calendar's settings: Integrate calendar.
      id: z
        .string()
        .regex(/^[\w.-]+@group\.calendar\.google\.com$/, 'Use the full Google Calendar ID'),
      name: text,
      // In the Events page's ?cal= filter, so changing one breaks shared links.
      slug,
      // An icon and an event-* color token that exist in the design system.
      icon: z.enum(Object.keys(icons) as (keyof typeof icons)[], {
        error: 'Use an icon name from app/design-system/components/icon/icons.ts',
      }),
      color: z.enum(eventColors, {
        error: 'Use an event-* color token from app/design-system/theme/colors.ts',
      }),
    }),
  )
  .min(1)
  .superRefine((calendars, context) => {
    for (const key of ['id', 'slug'] as const) {
      const seen = new Set<string>()
      calendars.forEach((calendar, index) => {
        if (seen.has(calendar[key]))
          context.addIssue({
            code: 'custom',
            path: [index, key],
            message: `Duplicate calendar ${key}: ${calendar[key]}`,
          })
        seen.add(calendar[key])
      })
    }
  })

// The blog's categories, in the order the filter shows them. Posts name them by slug,
// which is also in /blog?category= links, so changing one breaks shared links.
export const blogCategoriesSchema = z
  .array(z.strictObject({ name: text, slug }))
  .superRefine((categories, context) => {
    const seen = new Set<string>()
    categories.forEach((category, index) => {
      if (seen.has(category.slug))
        context.addIssue({
          code: 'custom',
          path: [index, 'slug'],
          message: `Duplicate category slug: ${category.slug}`,
        })
      seen.add(category.slug)
    })
  })

// A YouTube video's ID, from its watch, share, Shorts or embed link, or the ID alone.
const youtubeId = z
  .string()
  .trim()
  .transform((value, context) => {
    const id =
      /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})(?:[?&#/].*)?$/.exec(
        value,
      )?.[1] ?? (/^[\w-]{11}$/.test(value) ? value : undefined)
    if (id) return id
    context.addIssue({ code: 'custom', message: 'Use a YouTube link, such as https://youtu.be/…' })
    return z.NEVER
  })
// A post's date, as the CMS saves it: YYYY-MM-DD, which YAML reads as a Date.
const postDate = z
  .union([z.date(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date such as 2026-12-10')])
  .transform((value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value))
  // Some engines roll 2026-02-31 over to March, so the date must survive a round trip.
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  }, 'Use a real date')
// One blog post's front matter (content/blog/<slug>.md). Its body is the post. The CMS
// edits these files too, so its fields in public/admin/config.yml must match.
export const postSchema = z.strictObject({
  title: text,
  date: postDate,
  // A board member's name. The CMS offers only board members, but the build doesn't
  // check, so a post stays up after its author leaves the board.
  author: text,
  categories: z.array(slug).min(1),
  // Optional: one YouTube video, or one or more photos.
  media: z
    .discriminatedUnion('type', [
      z.strictObject({
        type: z.literal('video'),
        url: youtubeId,
        // Shown until someone presses play, so nothing loads from YouTube before then.
        thumbnail: repositoryImage,
      }),
      z.strictObject({
        type: z.literal('photos'),
        photos: z.array(z.strictObject({ src: repositoryImage, alt: text })).min(1),
      }),
    ])
    .optional(),
})

// The Home page banner's slides (content/banners.json), in order. The CMS edits this
// file too, so its fields in public/admin/config.yml must match.
export const bannersSchema = z.array(
  z
    .strictObject({
      title: text,
      // A line above the title, such as the event's date and course.
      details: text.optional(),
      // A short line below the title.
      tagline: text.optional(),
      // Each slide shows one picture: an illustration drawn for the site, or an
      // uploaded image, such as a tournament's badge.
      art: z
        .enum(bannerArtNames, { error: 'Use an illustration name from app/banner-art/names.ts' })
        .optional(),
      image: z.strictObject({ src: repositoryImage, alt: text }).optional(),
      // A page on the site, or another site over https, which opens in a new tab.
      link: z.strictObject({
        text,
        href: z
          .string()
          .regex(
            /^(?:https:\/\/[\w-]+(?:\.[\w-]+)+(?:[/?#]\S*)?|\/(?![/\\])\S*)$/,
            'Use a path on the site, such as /events, or a full https:// link',
          ),
      }),
      // The last Denver day the slide shows. Leave it out to show it until it's removed.
      ends: postDate.optional(),
    })
    .refine(({ art, image }) => (art === undefined) !== (image === undefined), {
      error: 'Give the slide an illustration or an image, not both',
    }),
)
