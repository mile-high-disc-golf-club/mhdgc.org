import {
  type ReactNode,
  type TouchEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

import { IconButton } from './icon-button'

export interface CarouselSlide {
  /** Stable across renders, such as the slide's title. */
  id: string
  /** What the slide is about, such as an event's name, for its button in the picker. */
  label: string
  content: ReactNode
}

// How far a swipe has to travel, in pixels, to change the slide.
const swipeDistance = 40

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery)
  query.addEventListener('change', onChange)
  return () => {
    query.removeEventListener('change', onChange)
  }
}
// False in the HTML and while hydrating, so the prerendered page matches.
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false,
  )
}

/**
 * Slides shown one at a time, crossfading to the next every `interval` milliseconds.
 * It follows the WAI-ARIA carousel pattern: the pause button comes first, and the
 * slides stop turning while the pointer is over them, for good once keyboard focus
 * moves inside, and from the start for people who prefer reduced motion. The
 * controls sit over the bottom-right corner, so the slides should keep that corner
 * clear. Phones can also swipe. With one slide, it shows that slide and no controls.
 *
 * Every slide is in the HTML, stacked in one cell, so the carousel is as tall as its
 * tallest slide and doesn't shift as they turn. Hidden slides are `inert`.
 */
export function Carousel({
  label,
  slides,
  interval = 6000,
}: {
  /** The carousel's accessible name, such as "Announcements". */
  label: string
  slides: CarouselSlide[]
  interval?: number
}) {
  const [index, setIndex] = useState(0)
  // Whether the slides turn on their own: the pause button's state. Until someone
  // presses it, they turn unless the device asks for reduced motion.
  const [rotatingChoice, setRotating] = useState<boolean>()
  const reducedMotion = useReducedMotion()
  const rotating = rotatingChoice ?? !reducedMotion
  const [hovered, setHovered] = useState(false)
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  const count = slides.length
  // Slides can be removed, such as one that ends after the page loads.
  const current = index < count ? index : 0
  const turning = rotating && !hovered && count > 1

  // A new timer for each slide, so picking one gives it the full interval.
  useEffect(() => {
    if (!turning) return
    const timer = setTimeout(() => {
      setIndex((current + 1) % count)
    }, interval)
    return () => {
      clearTimeout(timer)
    }
  }, [turning, current, count, interval])

  if (count === 0) return null
  if (count === 1) return <section aria-label={label}>{slides[0].content}</section>

  function show(next: number) {
    setIndex((next + count) % count)
  }

  function onTouchEnd(event: TouchEvent) {
    const start = touchStart.current
    touchStart.current = null
    // A touch that ends always lists itself here.
    const touch = event.changedTouches[0]
    if (!start) return
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (Math.abs(dx) < swipeDistance || Math.abs(dx) < Math.abs(dy)) return
    show(dx < 0 ? current + 1 : current - 1)
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      // Keeps the controls' z-index inside, below the header's menu panel.
      className="relative isolate"
      onFocus={(event) => {
        // Keyboard focus only: a click on the pause button focuses it in some browsers,
        // and stopping here would undo the click.
        if (event.target.matches(':focus-visible')) setRotating(false)
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={() => {
        setHovered(false)
      }}
      onTouchStart={(event) => {
        const touch = event.touches[0]
        touchStart.current = { x: touch.clientX, y: touch.clientY }
      }}
      onTouchEnd={onTouchEnd}
    >
      <div className="absolute right-4 bottom-4 z-10 flex items-center gap-1 rounded-full bg-surface p-1 text-ink shadow-md">
        <IconButton
          icon={rotating ? 'pause' : 'play'}
          label={rotating ? 'Pause slides' : 'Play slides'}
          size="lg"
          shape="circle"
          onClick={() => {
            setRotating(!rotating)
          }}
        />
        <IconButton
          icon="previous"
          label="Previous slide"
          size="lg"
          shape="circle"
          onClick={() => {
            show(current - 1)
          }}
        />
        <div className="flex">
          {slides.map((slide, position) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Slide ${position + 1}: ${slide.label}`}
              aria-current={position === current || undefined}
              onClick={() => {
                show(position)
              }}
              className="group flex h-11 w-6 items-center justify-center rounded-full"
            >
              <span className="size-2.5 rounded-full bg-line-strong group-hover:bg-ink-muted group-aria-current:w-4 group-aria-current:bg-primary motion-safe:transition-[width]" />
            </button>
          ))}
        </div>
        <IconButton
          icon="next"
          label="Next slide"
          size="lg"
          shape="circle"
          onClick={() => {
            show(current + 1)
          }}
        />
      </div>
      {/* Announces the new slide when someone changes it, but not as it turns on its own. */}
      <div aria-live={turning ? 'off' : 'polite'} className="grid">
        {slides.map((slide, position) => (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${position + 1} of ${count}`}
            inert={position !== current}
            data-active={position === current || undefined}
            className="invisible col-start-1 row-start-1 opacity-0 data-active:visible data-active:opacity-100 motion-safe:transition-[opacity,visibility] motion-safe:duration-700"
          >
            {slide.content}
          </div>
        ))}
      </div>
    </section>
  )
}
