import type { ReactNode } from 'react'

/**
 * A block of the page in the logo's navy, with light text, to set a section apart from
 * the ones around it. Its children stack with a gap. Text inside takes the light color
 * when its `color` is `current`, so give headings `color="current"`. Buttons keep their
 * own colors; use `secondary` ones, since a `primary` button is the same navy. Links and
 * the focus outline turn light, so they show on the fill. From `sm` it has rounded corners; on
 * phones the page can run it to the screen's edges.
 */
export function Band({
  as: Element = 'div',
  'aria-labelledby': labelledBy,
  children,
}: {
  as?: 'div' | 'section'
  'aria-labelledby'?: string
  children: ReactNode
}) {
  return (
    <Element
      aria-labelledby={labelledBy}
      className="flex flex-col gap-6 bg-primary px-4 py-10 text-on-primary [--c-focus:var(--c-on-primary)] [--c-link:var(--c-on-primary)] sm:rounded-2xl sm:p-10"
    >
      {children}
    </Element>
  )
}
