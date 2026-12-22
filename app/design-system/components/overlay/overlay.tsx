import { type ReactNode, useEffect, useId, useRef } from 'react'

import { IconButton } from '../icon-button'
import { Text } from '../text'

const dialogPanel = 'max-h-[85dvh] max-w-none rounded-2xl'
// `wide` is for a dialog that shows something big, such as a photo. The responsive
// variant repeats these widths with `lg:` in full below, so Tailwind finds the classes.
const dialogWidths = {
  default: 'w-[min(32rem,calc(100vw-2rem))]',
  wide: 'w-[min(64rem,calc(100vw-2rem))]',
}
const sheetPanel = 'max-h-[90dvh] w-full max-w-md rounded-t-2xl'
// The dialog fades in and out. Inside it, a sheet slides up from the bottom and back
// down, and a dialog grows from 95%. `starting:` is the panel's style as it opens, and
// `group-not-open:` its style as it closes.
const dialogMotion = 'starting:scale-95 group-not-open:scale-95'
const sheetMotion = 'starting:translate-y-full group-not-open:translate-y-full'
const responsiveMotion =
  'lg:starting:translate-y-0 lg:group-not-open:translate-y-0 lg:starting:scale-95 lg:group-not-open:scale-95'

/** Native modal: a bottom sheet on phones and a centered dialog on desktop. */
export function Overlay({
  open,
  onOpenChange,
  title,
  contentKey,
  headerActions,
  actions,
  closeButton = true,
  variant,
  size = 'default',
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  contentKey?: string
  headerActions?: ReactNode
  actions?: ReactNode
  closeButton?: boolean
  variant?: 'sheet' | 'dialog'
  /** The dialog's width. A sheet is always the phone's width. */
  size?: keyof typeof dialogWidths
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const pressedBackdrop = useRef(false)
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])
  useEffect(() => {
    if (!open) return
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [open])
  useEffect(() => {
    if (!open) return
    if (content.current) content.current.scrollTop = 0
    // Replacement content gets a fresh focus and scroll position.
    dialog.current?.querySelector<HTMLElement>('[data-overlay-panel]')?.focus()
  }, [contentKey, open])
  const desktop = variant === 'dialog'
  const responsive = variant === undefined
  return (
    // The full-screen dialog is the backdrop's click target; its panel stops there. A
    // click closes it only when the press also started on the backdrop, so dragging a
    // text selection out of the panel doesn't.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onOpenChange(false)
      }}
      onClose={() => {
        if (open) onOpenChange(false)
      }}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (pressedBackdrop.current && event.target === event.currentTarget) onOpenChange(false)
        pressedBackdrop.current = false
      }}
      className={`group fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none justify-center overflow-hidden border-0 bg-transparent p-0 text-ink opacity-0 backdrop:bg-scrim open:flex open:opacity-100 motion-safe:transition-[opacity,overlay,display] motion-safe:transition-discrete motion-safe:duration-200 starting:open:opacity-0 ${desktop ? 'items-center' : `items-end ${responsive ? 'lg:items-center' : ''}`}`}
    >
      <div
        data-overlay-panel
        tabIndex={-1}
        // Focused on opening only so screen readers and Tab start inside it. It isn't
        // a control, so it has no focus outline, which would otherwise ring the whole
        // panel when it opens from a link.
        className={`flex flex-col bg-surface shadow-lg outline-none motion-safe:transition-transform motion-safe:duration-200 ${desktop ? `${dialogPanel} ${dialogWidths[size]} ${dialogMotion}` : `${sheetPanel} ${sheetMotion} ${responsive ? `lg:max-h-[85dvh] ${size === 'wide' ? 'lg:w-[min(64rem,calc(100vw-2rem))]' : 'lg:w-[min(32rem,calc(100vw-2rem))]'} lg:max-w-none lg:rounded-2xl ${responsiveMotion}` : ''}`}`}
      >
        <header className="flex shrink-0 items-center justify-between gap-4 py-2 pr-2 pl-4">
          <Text as="h2" weight="semibold" id={titleId}>
            {title}
          </Text>
          <div className="flex shrink-0 items-center gap-2">
            {headerActions}
            {closeButton && (
              <IconButton
                icon="close"
                label="Close"
                size="lg"
                onClick={() => onOpenChange(false)}
              />
            )}
          </div>
        </header>
        <div
          ref={content}
          key={contentKey}
          className={`flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-4 pt-4 ${actions ? 'pb-4' : 'pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]'}`}
        >
          {children}
        </div>
        {actions && (
          <footer className="flex shrink-0 gap-2 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] *:min-w-0 *:flex-1">
            {actions}
          </footer>
        )}
      </div>
    </dialog>
  )
}
