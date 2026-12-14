// The Home page banners' illustrations, drawn for the site in the logo's colors by
// scripts/draw-banner-art.py. Edit that and rerun it rather than these files.
// Each is decorative: the banner's own text says what it's for. Vite gives each
// a hashed URL. `wide` sits to the right of the text from desktop width up, and
// is drawn at 3:1. `narrow` fills the slide behind the text on phones and
// tablets, under translucent navy, at 3:1 too but with everything closer
// together. Both are cropped to fit, so keep what matters in the middle and away
// from the left edge, which fades into the banner's navy on desktop.
import firstTagsNarrow from './first-tags-narrow.svg'
import firstTagsWide from './first-tags-wide.svg'
import type { BannerArtName } from './names'

export interface BannerArt {
  wide: string
  narrow: string
}

export const bannerArt: Record<BannerArtName, BannerArt> = {
  // Bag tags and New Year's fireworks over the Front Range.
  'first-tags': { wide: firstTagsWide, narrow: firstTagsNarrow },
}

export { type BannerArtName, bannerArtNames } from './names'
