import { expect, test } from 'vitest'

import { parseContact } from './contact'

const fields = { name: 'Jane Smith', email: 'jane@example.com', comment: 'Hello\nthere' }

test('trims the fields and drops anything else', () => {
  expect(parseContact({ ...fields, name: '  Jane Smith ', token: 'abc' })).toEqual({
    ok: true,
    fields,
  })
})

test('reports the first problem with each field', () => {
  expect(parseContact({ name: ' ', email: '', comment: '' })).toEqual({
    ok: false,
    errors: {
      name: 'Enter your name',
      email: 'Enter your email address',
      comment: 'Enter a comment',
    },
  })
})

test.each(['jane', 'jane@example', 'a@example.com, b@example.com', 'a@example.com\nBcc: b@c.com'])(
  'rejects %j as an email address',
  (email) => {
    expect(parseContact({ ...fields, email })).toEqual({
      ok: false,
      errors: { email: 'Enter a valid email address' },
    })
  },
)

test('limits the length of each field', () => {
  const result = parseContact({
    name: 'a'.repeat(101),
    email: `${'a'.repeat(250)}@example.com`,
    comment: 'a'.repeat(5001),
  })
  expect(result.ok ? [] : Object.keys(result.errors)).toEqual(['name', 'email', 'comment'])
})

test.each([null, 'text', {}, { name: 1, email: [], comment: null }])('rejects %j', (input) => {
  expect(parseContact(input).ok).toBe(false)
})
