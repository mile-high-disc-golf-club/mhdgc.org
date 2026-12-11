import type { ComponentProps } from 'react'
import { Link } from 'react-router'

import { buttonClasses, type ButtonVariant, Icon, Text } from '~/design-system'

/**
 * A link that is an action, such as "Join the club", so it looks like a Button. Its
 * label can hold an Icon beside the text. `newTab` is for an action on another site,
 * such as the club's fundraiser: it opens in a new tab and says so with an icon that
 * screen readers read as "opens in a new tab". `newTabIcon={false}` keeps that text for
 * screen readers but hides the icon, for an action that plainly leaves the site and
 * already leads with an icon, such as Directions. `stretched` makes the whole of its
 * nearest positioned ancestor clickable, such as a banner slide, while the link stays
 * one tab stop with its own name.
 */
export function ButtonLink({
  variant = 'primary',
  newTab = false,
  newTabIcon = true,
  stretched = false,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, 'className' | 'target' | 'rel'> & {
  variant?: ButtonVariant
  newTab?: boolean
  newTabIcon?: boolean
  stretched?: boolean
}) {
  return (
    <Link
      {...props}
      className={
        // A stretched link doesn't shrink when pressed: its stretched area would shrink
        // with it, out from under the pointer, and the press wouldn't click.
        stretched
          ? `${buttonClasses({ variant, shrink: false })} after:absolute after:inset-0`
          : buttonClasses({ variant })
      }
      {...(newTab && { target: '_blank', rel: 'noopener noreferrer' })}
    >
      <Text.Button>
        {children}
        {/* The space keeps the label and the icon's name apart when read as the link's
            name. Text.Button is a flex row, so its gap sets the visible spacing. */}
        {newTab && ' '}
        {newTab &&
          (newTabIcon ? (
            <Icon name="external-link" label="opens in a new tab" />
          ) : (
            <span className="sr-only">opens in a new tab</span>
          ))}
      </Text.Button>
    </Link>
  )
}
