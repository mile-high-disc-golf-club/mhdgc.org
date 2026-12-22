import {
  type ReactNode,
  type TouchEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

import { Icon } from '../icon'

export interface CarouselSlide {
  /** Stable across renders, such as the slide's title. */
  id: string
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
 * Slides shown one at a time, crossfading to the next every `interval` milliseconds,
 * with a chevron at each side's middle to go back or on. Phones can also swipe. The
 * chevrons sit over the slides, so keep about 3.5rem clear at each side.
 *
 * It follows the WAI-ARIA carousel pattern, with the chevrons as the way to stop it
 * turning, which WCAG 2.2.2 asks for: the slides stop for good once someone uses a
 * chevron, swipes or moves keyboard focus inside. They wait while a mouse is over
 * them, and never turn on their own for people who prefer reduced motion. With one
 * slide, it shows that slide and no controls.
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
  // The slides turn on their own until someone changes or focuses one, unless the
  // device asks for reduced motion.
  const [stopped, setStopped] = useState(false)
  const reducedMotion = useReducedMotion()
  const rotating = !stopped && !reducedMotion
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

  // Someone picked a slide, so it stays until they pick another.
  function show(next: number) {
    setIndex((next + count) % count)
    setStopped(true)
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
        // Keyboard focus only: a click on a slide's link shouldn't stop it first.
        if (event.target.matches(':focus-visible')) setStopped(true)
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
      onTouchCancel={() => {
        touchStart.current = null
      }}
    >
      <Chevron
        direction="previous"
        onClick={() => {
          show(current - 1)
        }}
      />
      <Chevron
        direction="next"
        onClick={() => {
          show(current + 1)
        }}
      />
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

/**
 * A chevron button at the middle of one side, on a translucent dark circle, so it reads
 * over a fill or a picture. Its focus outline is white and inside the circle for the
 * same reason.
 */
function Chevron({ direction, onClick }: { direction: 'previous' | 'next'; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={direction === 'previous' ? 'Previous slide' : 'Next slide'}
      onClick={onClick}
      data-direction={direction}
      className="absolute top-1/2 left-2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-scrim text-on-primary opacity-75 -outline-offset-4 [--c-focus:var(--c-on-primary)] hover:opacity-100 focus-visible:opacity-100 data-[direction=next]:right-2 data-[direction=next]:left-auto motion-safe:transition-opacity"
    >
      <Icon name={direction} size="lg" />
    </button>
  )
}
