import { expect, test } from 'vitest'

import { bannersSchema } from './schemas.ts'

test('reads banners, with optional details, tagline and end date; rejects bad banners', () => {
  const banner = {
    title: '2027 MHDGC First Tags',
    art: 'first-tags',
    link: {
      text: 'Register',
      href: 'https://www.discgolfscene.com/tournament/2027_MHDGC_First_Tags',
    },
  }
  expect(bannersSchema.parse([banner])).toEqual([banner])
  const full = { ...banner, details: 'Friday', tagline: 'Tags are fun', ends: '2027-01-01' }
  expect(bannersSchema.parse([full])).toEqual([full])
  // An uploaded image works in place of an illustration.
  const image = { src: '/content/images/banners/badge.png', alt: 'A badge' }
  expect(bannersSchema.parse([{ ...banner, art: undefined, image }])[0].image).toEqual({
    src: 'banners/badge.png',
    alt: 'A badge',
  })
  // A site path works as well as another site.
  expect(
    bannersSchema.parse([{ ...banner, link: { text: 'Events', href: '/events' } }]),
  ).toHaveLength(1)
  for (const invalid of [
    { ...banner, title: ' ' },
    { ...banner, details: '' },
    { ...banner, art: 'ice bowl' },
    // One picture: an illustration or an image, not both or neither.
    { ...banner, image },
    { ...banner, art: undefined },
    { ...banner, art: undefined, image: { src: 'banners/badge.png', alt: 'A badge' } },
    { ...banner, art: undefined, image: { src: image.src, alt: '' } },
    { ...banner, link: { text: 'Register', href: 'http://example.com' } },
    { ...banner, link: { text: 'Register', href: '//example.com' } },
    { ...banner, link: { text: 'Register', href: 'events' } },
    { ...banner, link: { text: '', href: '/events' } },
    { ...banner, ends: '2027-02-31' },
    { ...banner, ends: 'January 1' },
    { ...banner, starts: '2026-12-01' },
  ])
    expect(bannersSchema.safeParse([invalid]).success).toBe(false)
})
