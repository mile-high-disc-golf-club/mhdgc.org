import { createContext, type ReactNode, useContext, useId } from 'react'

import { Text } from '../text'

const FieldContext = createContext<{ id: string; errorId?: string } | null>(null)

/**
 * Names the Input or Textarea inside it, and describes it with `error` while there is
 * one. The error isn't a live region: on a failed submit, move focus to the first
 * invalid control, and screen readers read its error with it.
 */
export function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: ReactNode
}) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-1">
      <Text.Label as="label" htmlFor={id}>
        {label}
      </Text.Label>
      <FieldContext value={{ id, ...(error && { errorId }) }}>{children}</FieldContext>
      {error && (
        <Text.Small id={errorId} color="danger">
          {error}
        </Text.Small>
      )}
    </div>
  )
}

/** The props that connect a control to the Field around it. */
export function useFieldControl() {
  const field = useContext(FieldContext)
  return {
    id: field?.id,
    ...(field?.errorId && {
      'aria-invalid': true,
      'aria-describedby': field.errorId,
      'data-invalid': '',
    }),
  }
}

/**
 * Shared by the controls that go inside a Field. Focus pulls the focus outline in over
 * the border and colors the border to match, so the border itself reads as focused
 * instead of an outline floating beside it.
 */
export const fieldControlClass =
  'min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-base data-invalid:border-danger focus-visible:border-focus focus-visible:-outline-offset-1'
