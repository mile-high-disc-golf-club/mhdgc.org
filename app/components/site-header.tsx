import { useEffect, useId, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router'

import { badgeUrl } from '~/brand'
import { IconButton, Text } from '~/design-system'
import { navLinks } from '~/site'

/**
 * The badge and club name linking home, and the main nav. Below tablet width the nav
 * is a disclosure: a menu button shows the links in a panel under the header. From
 * tablet width up the links sit in a row and the button is hidden.
 */
export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const menuButton = useRef<HTMLButtonElement>(null)
  const nav = useRef<HTMLElement>(null)

  // While the menu is open, Escape closes it and puts focus back on its button.
  // A click or tap outside the nav closes it, leaving focus where it lands. So
  // does tabbing out of it, or the panel would cover whatever gets focus next.
  // Widening the window to tablet width closes it too, so narrowing it again
  // doesn't bring back a panel that's already open.
  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      menuButton.current?.focus()
    }
    function onPointerDown(event: PointerEvent) {
      // The menu button is inside the nav, so its own click still toggles the menu.
      if (event.target instanceof Node && nav.current?.contains(event.target)) return
      setOpen(false)
    }
    // Focus moving into an iframe, such as the contact form, has no `relatedTarget`
    // and fires no `focusin` here, so check where it landed once it has moved. If
    // the whole window lost focus, the menu stays open for when it comes back.
    // Focus on the body doesn't count as leaving: Safari doesn't focus a button
    // on click, so clicking the menu button or the panel's padding drops focus
    // there, and the click itself decides. Tabbing out always lands on an element.
    let focusCheck: ReturnType<typeof setTimeout> | undefined
    function onFocusOut() {
      clearTimeout(focusCheck)
      focusCheck = setTimeout(() => {
        const landed = document.activeElement
        if (!document.hasFocus() || !landed || landed === document.body) return
        if (!nav.current?.contains(landed)) setOpen(false)
      })
    }
    // Tailwind's `md` breakpoint, where the links move into the header.
    const tablet = window.matchMedia('(min-width: 48rem)')
    function onResize() {
      if (tablet.matches) setOpen(false)
    }
    const navElement = nav.current
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    navElement?.addEventListener('focusout', onFocusOut)
    tablet.addEventListener('change', onResize)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
      navElement?.removeEventListener('focusout', onFocusOut)
      clearTimeout(focusCheck)
      tablet.removeEventListener('change', onResize)
    }
  }, [open])

  return (
    <header className="relative border-b border-line bg-surface">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2">
        <Link to="/" className="flex min-h-11 items-center gap-3 rounded-lg">
          {/* The name beside it says what the link is, so the badge is decorative here. */}
          <img src={badgeUrl} alt="" width={48} height={48} className="size-12" />
          <Text as="span" size="xl" weight="semibold" color="ink">
            Mile High Disc Golf
          </Text>
        </Link>
        <nav ref={nav} aria-label="Main">
          <div className="md:hidden">
            <IconButton
              ref={menuButton}
              icon={open ? 'close' : 'menu'}
              label="Menu"
              size="lg"
              aria-expanded={open}
              aria-controls={menuId}
              onClick={() => {
                setOpen(!open)
              }}
            />
          </div>
          {/* A panel under the header on phones, shown while the menu is open. A row in
              the header from tablet width up. It opens the way an event card does:
              growing from no height to its content's while fading in. Closed, it's
              `invisible` rather than `inert`, which can't change with the breakpoint;
              visibility switches at the start of opening and the end of closing, and
              keeps the closed links out of the tab order and the accessibility tree. */}
          <div
            id={menuId}
            data-open={open || undefined}
            className="invisible absolute inset-x-0 top-full z-10 grid grid-rows-[0fr] border-b border-line bg-surface opacity-0 shadow-md data-open:visible data-open:grid-rows-[1fr] data-open:opacity-100 motion-safe:transition-[grid-template-rows,opacity,visibility] motion-safe:duration-200 md:visible md:static md:block md:border-0 md:opacity-100 md:shadow-none md:transition-none"
          >
            <div className="min-h-0 overflow-hidden md:overflow-visible">
              <ul className="flex flex-col gap-1 px-4 pt-2 pb-4 md:flex-row md:p-0">
                {navLinks.map((link) => (
                  <li key={link.to}>
                    {/* Prerendering renders each page at its path with a trailing slash,
                        such as /events/, and `end` would leave it unmarked in the HTML.
                        Only Home needs `end`, or it would match every page. */}
                    <NavLink
                      to={link.to}
                      end={link.to === '/'}
                      onClick={() => {
                        setOpen(false)
                      }}
                      className="flex min-h-11 items-center rounded-lg px-3 hover:bg-surface-hover aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary-ink"
                    >
                      <Text as="span" weight="medium">
                        {link.label}
                      </Text>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </nav>
      </div>
    </header>
  )
}
