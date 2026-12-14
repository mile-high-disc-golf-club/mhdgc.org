// Home page banners for stories and tests, not shipped with the site. They match the
// first slides in content/banners.json, without end dates so they keep showing.
import iceBowlBadge from '~/../content/images/banners/ice-bowl-2027.png'
import iceBowlWide from '~/../content/images/banners/ice-bowl-2027-wide.jpg'
import type { Banner } from '~/lib'

export const firstTags: Banner = {
  title: '2027 MHDGC First Tags',
  details: "Friday, January 1, 2027 · Bird's Nest Disc Park",
  art: 'first-tags',
  link: {
    text: 'Register',
    href: 'https://www.discgolfscene.com/tournament/2027_MHDGC_First_Tags',
  },
}

export const iceBowl: Banner = {
  title: '24th Annual MHDGC Ice Bowl',
  details: "Saturday, February 20, 2027 · Bird's Nest Disc Park",
  image: {
    image: { src: iceBowlWide, width: 2172, height: 724, sources: [] },
    alt: 'The 2027 Ice Bowl artwork: a penguin in a beanie carrying a disc golf bag through the snowy hills of a disc golf course, beside the words Ice Bowl, No Wimps, No Whiners',
  },
  link: {
    text: 'Register',
    href: 'https://www.discgolfscene.com/tournament/23rd_Annual_MHDGC_Ice_Bowl_2026_2027',
  },
}

export const banners: Banner[] = [firstTags, iceBowl]

// The Ice Bowl's round badge, for a slide with a square uploaded image.
export const iceBowlBadgeImage: NonNullable<Banner['image']> = {
  image: { src: iceBowlBadge, width: 826, height: 826, sources: [] },
  alt: 'The 2027 Ice Bowl badge: a penguin in a beanie carrying a disc golf bag through the snow, beside the words Ice Bowl, No Wimps, No Whiners',
}
