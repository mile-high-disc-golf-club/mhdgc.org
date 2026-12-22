import type { ComponentProps } from 'react'

import { fieldControlClass, useFieldControl } from '../field'

/** A single-line text box. Put it in a Field, which labels it and shows its error. */
export function Input(props: Omit<ComponentProps<'input'>, 'className' | 'id'>) {
  return <input {...props} {...useFieldControl()} className={fieldControlClass} />
}
