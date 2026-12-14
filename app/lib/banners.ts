import type { BannerArtName } from '~/banner-art'
import type { ContentBanner } from '~/content'

/** A Home page banner slide, with its illustration's name narrowed. */
export type Banner = Omit<ContentBanner, 'art'> & { art?: BannerArtName }

/**
 * The banners still showing on `today`, a Denver day such as 2027-01-01: those with
 * no end date, and those that end today or later.
 */
export function currentBanners<T extends { ends?: string }>(banners: T[], today: string): T[] {
  return banners.filter(({ ends }) => ends === undefined || ends >= today)
}
