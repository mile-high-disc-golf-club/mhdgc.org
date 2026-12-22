import { useId } from 'react'

import { bannerArt } from '~/banner-art'
import { Carousel, Text } from '~/design-system'
import { type Banner, currentBanners, denverDay, useHydrated } from '~/lib'

import { ButtonLink } from '../button-link'
import { ResponsiveImage } from '../responsive-image'

// The art's size as drawn (app/banner-art), so the browser saves its space before it
// loads. Both versions are 3:1.
const wide = { width: 900, height: 300 }
const narrow = { width: 750, height: 250 }

/**
 * The Home page's banner: a carousel of announcements, such as the next tournaments,
 * edited in content/banners.json. It runs the full width of the window, so the page
 * places it. The build leaves out slides that have ended, and once the page loads it
 * hides any that have ended since. With none left, it renders nothing.
 */
export function HomeBanner({ banners }: { banners: Banner[] }) {
  // The prerendered page has the build's slides. Today's date is read once hydrated,
  // so the HTML matches.
  const hydrated = useHydrated()
  const shown = hydrated ? currentBanners(banners, denverDay(new Date())) : banners
  return (
    <Carousel
      label="Announcements"
      slides={shown.map((banner, position) => ({
        id: `${banner.title} ${banner.link.href}`,
        content: <BannerSlide banner={banner} first={position === 0} />,
      }))}
    />
  )
}

/**
 * One slide. On phones and tablets its picture fills the slide behind the text and
 * button, which are centered, under navy so they read. From desktop width the text sits on the left, lined up with the page below, and the
 * picture fills the right half. The whole slide is its link. The text keeps clear of
 * the carousel's chevrons at each side, until the window is wide enough that the page's
 * width leaves room for them.
 */
function BannerSlide({ banner, first }: { banner: Banner; first: boolean }) {
  const titleId = useId()
  const { text, href } = banner.link
  return (
    // `isolate` lets the art sit behind the text with a negative z-index, so the
    // link's stretched area covers the whole slide. The focus outline is white on the
    // navy, as in FeatureList's navy cards.
    <div className="relative isolate flex h-full flex-col bg-primary text-on-primary [--c-focus:var(--c-on-primary)] lg:min-h-72">
      <SlidePicture banner={banner} first={first} />
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-4 px-14 py-8 text-center lg:items-start lg:py-10 lg:text-left min-[72rem]:px-4">
        <div className="flex flex-col gap-1 lg:w-1/2 lg:pr-8">
          {banner.details && (
            <div className="text-accent">
              <Text size="sm" weight="semibold">
                {banner.details}
              </Text>
            </div>
          )}
          <Text id={titleId} size="3xl" weight="bold">
            {banner.title}
          </Text>
          {banner.tagline && (
            <div className="text-on-primary-muted">
              <Text.Body>{banner.tagline}</Text.Body>
            </div>
          )}
        </div>
        <ButtonLink
          to={href}
          variant="secondary"
          newTab={opensNewTab(href)}
          stretched
          aria-describedby={titleId}
        >
          {text}
        </ButtonLink>
      </div>
    </div>
  )
}

/**
 * The slide's picture, behind its text and decorative. Drawn art and a wide uploaded
 * image fill the picture's area, cropped to fit, so what matters should sit in the
 * middle. On phones and tablets that's the whole slide, under translucent navy; from
 * desktop width it's the right half, its left edge fading into the navy. A square
 * uploaded image, such as a round badge on a transparent background, sits whole on the
 * navy instead, above the text and then on the right. Only the first slide's picture
 * loads at once.
 */
function SlidePicture({ banner, first }: { banner: Banner; first: boolean }) {
  const loading = first ? 'eager' : 'lazy'
  if (banner.image) {
    const { image, alt } = banner.image
    if (image.width < image.height * wideRatio)
      return (
        <div className="-z-10 flex justify-center pt-6 lg:absolute lg:inset-y-0 lg:right-0 lg:left-1/2 lg:items-center lg:py-4">
          <ResponsiveImage
            image={image}
            alt={alt}
            sizes="(min-width: 64rem) 256px, 144px"
            loading={loading}
            className="aspect-square w-36 object-contain lg:w-64"
          />
        </div>
      )
    return (
      <>
        <div className={pictureArea}>
          <ResponsiveImage
            image={image}
            alt={alt}
            sizes="(min-width: 64rem) 50vw, 100vw"
            loading={loading}
            // ResponsiveImage's `h-auto` wins over `size-full`, so the min and max hold
            // it to the slide's height, which is otherwise its own at that width.
            className="absolute inset-0 size-full max-h-full min-h-full object-cover"
          />
        </div>
        <Scrim />
      </>
    )
  }
  if (!banner.art) return null
  const art = bannerArt[banner.art]
  return (
    <>
      <picture className={pictureArea}>
        <source media="(min-width: 64rem)" srcSet={art.wide} {...wide} />
        <img
          src={art.narrow}
          {...narrow}
          alt=""
          loading={loading}
          decoding="async"
          className="size-full object-cover"
        />
      </picture>
      <Scrim />
    </>
  )
}

// A link to another site opens in a new tab. A path on this site, or a full link to
// it such as https://www.mhdgc.org/events, opens in the same tab.
const siteLink = /^https:\/\/(?:www\.)?mhdgc\.org(?:[/?#]|$)/i
function opensNewTab(href: string) {
  return href.startsWith('https://') && !siteLink.test(href)
}

// An uploaded image at least this many times as wide as it is tall fills the
// picture's area. A narrower one, such as a square badge, shows whole.
const wideRatio = 1.25

// Where a picture that fills its area sits: the whole slide, then the right half.
const pictureArea = 'absolute inset-0 -z-10 lg:left-1/2'

// Keeps the text readable over a filled picture: translucent navy over all of it on
// phones and tablets, then a fade from the navy into its left edge. At 85%, even over
// white the gold details keep 4.8:1 contrast and the white title 9:1.
function Scrim() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 -z-10 bg-primary/85 lg:left-1/2 lg:w-24 lg:bg-transparent lg:bg-linear-to-r lg:from-primary"
    />
  )
}
