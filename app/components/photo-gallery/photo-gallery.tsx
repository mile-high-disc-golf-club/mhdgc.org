import { useEffect, useState } from 'react'

import type { ContentPhoto } from '~/content'
import { IconButton, Overlay } from '~/design-system'

import { ResponsiveImage } from '../responsive-image'

/**
 * A post's photos. One photo shows at full width. Several show as a grid of square
 * thumbnails; pressing one enlarges it in a dialog, with previous and next buttons and
 * the arrow keys to move through them.
 */
export function PhotoGallery({ photos }: { photos: ContentPhoto[] }) {
  const [open, setOpen] = useState<number | null>(null)
  const count = photos.length
  const isOpen = open !== null
  const step = (by: number) => {
    setOpen((index) => move(index, by, count))
  }

  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(event: KeyboardEvent) {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
      if (by) setOpen((index) => move(index, by, count))
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, count])

  if (count === 1)
    return (
      <ResponsiveImage
        image={photos[0].image}
        alt={photos[0].alt}
        sizes="(min-width: 768px) 768px, 100vw"
        className="w-full rounded-lg"
      />
    )

  const shown = open === null ? undefined : photos[open]
  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {photos.map((photo, index) => (
          <li key={`${photo.image.src}-${index}`}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Enlarge photo ${index + 1} of ${count}: ${photo.alt}`}
              className="block w-full overflow-hidden rounded-lg"
              onClick={() => {
                setOpen(index)
              }}
            >
              <ResponsiveImage
                image={photo.image}
                alt=""
                sizes="(min-width: 640px) 256px, 50vw"
                className="aspect-square w-full object-cover motion-safe:transition-transform motion-safe:hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>
      <Overlay
        open={isOpen}
        onOpenChange={(next) => {
          if (!next) setOpen(null)
        }}
        title={open === null ? 'Photo' : `Photo ${open + 1} of ${count}`}
        contentKey={String(open)}
        variant="dialog"
        size="wide"
        headerActions={
          <>
            <IconButton
              icon="previous"
              label="Previous photo"
              size="lg"
              onClick={() => {
                step(-1)
              }}
            />
            <IconButton
              icon="next"
              label="Next photo"
              size="lg"
              onClick={() => {
                step(1)
              }}
            />
          </>
        }
      >
        {shown && (
          <ResponsiveImage
            image={shown.image}
            alt={shown.alt}
            loading="eager"
            sizes="(min-width: 1024px) 1024px, 100vw"
            className="mx-auto max-h-[70dvh] w-auto object-contain"
          />
        )}
      </Overlay>
    </>
  )
}

// The photo `by` places from `index`, wrapping around at either end.
function move(index: number | null, by: number, count: number) {
  return index === null ? null : (index + by + count) % count
}
