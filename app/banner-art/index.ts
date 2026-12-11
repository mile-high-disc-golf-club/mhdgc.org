// The Home page banners' illustrations, drawn for the site in the logo's colors.
// Each is decorative: the banner's own text says what it's for. Vite gives each
// a hashed URL. `wide` sits to the right of the text from desktop width up, and
// is drawn at 3:1. `narrow` sits above the text on phones and tablets, at 3:1
// too but with everything closer together. Both are cropped to fit, so keep
// what matters in the middle and away from the left edge, which fades into the
// banner's navy on desktop.
import clubNarrow from './club-narrow.svg'
import clubWide from './club-wide.svg'
import firstTagsNarrow from './first-tags-narrow.svg'
import firstTagsWide from './first-tags-wide.svg'
import iceBowlNarrow from './ice-bowl-narrow.svg'
import iceBowlWide from './ice-bowl-wide.svg'
import type { BannerArtName } from './names'

export interface BannerArt {
  wide: string
  narrow: string
}

export const bannerArt: Record<BannerArtName, BannerArt> = {
  // Bag tags and New Year's fireworks over the Front Range.
  'first-tags': { wide: firstTagsWide, narrow: firstTagsNarrow },
  // A snowy basket and falling snow.
  'ice-bowl': { wide: iceBowlWide, narrow: iceBowlNarrow },
  // A disc's flight to a basket below the mountains, for any other announcement.
  club: { wide: clubWide, narrow: clubNarrow },
}

export { type BannerArtName, bannerArtNames } from './names'
