import type { ComponentProps } from 'react'

import { fieldControlClass, useFieldControl } from '../field'

/** A box for several lines of text. Put it in a Field, which labels it and shows its error. */
export function Textarea({
  rows = 6,
  ...props
}: Omit<ComponentProps<'textarea'>, 'className' | 'id'>) {
  return <textarea {...props} {...useFieldControl()} rows={rows} className={fieldControlClass} />
}
