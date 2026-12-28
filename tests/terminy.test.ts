import {expect, it} from 'vitest'
import {zaDni, zaMiesiecy} from '../src/shared/terminy.ts'

const iso = (at: number): string => new Date(at).toISOString()
const month = (from: string, n = 1): string => iso(zaMiesiecy(Date.parse(from), n))

it('miesiąc kończy się z końcem dnia o tym samym numerze', () => {
  expect(month('2027-01-28T08:00:00Z')).toBe('2027-02-28T22:59:59.999Z')
  expect(month('2027-06-05T08:00:00Z')).toBe('2027-07-05T21:59:59.999Z')
  expect(month('2026-12-31T12:00:00Z')).toBe('2027-01-31T22:59:59.999Z')
  expect(month('2026-12-28T12:00:00Z', 12)).toBe('2027-12-28T22:59:59.999Z')
})

it('krótszy miesiąc kończy się swoim ostatnim dniem, a następny wraca do starego numeru', () => {
  expect(month('2027-01-31T12:00:00Z')).toBe('2027-02-28T22:59:59.999Z')
  expect(month('2028-01-31T12:00:00Z')).toBe('2028-02-29T22:59:59.999Z')
  expect(month('2027-01-31T12:00:00Z', 2)).toBe('2027-03-31T21:59:59.999Z')
  expect(month('2027-08-31T12:00:00Z')).toBe('2027-09-30T21:59:59.999Z')
})

it('liczy się polski dzień, także tuż po północy i przy zmianie czasu', () => {
  // W Polsce jest już 1 lutego
  expect(month('2027-01-31T23:30:00Z')).toBe('2027-03-01T22:59:59.999Z')
  // 28 marca i 31 października 2027 przestawia się zegarki
  expect(month('2027-02-28T12:00:00Z')).toBe('2027-03-28T21:59:59.999Z')
  expect(month('2027-09-30T22:30:00Z')).toBe('2027-11-01T22:59:59.999Z')
  expect(month('2027-02-27T12:00:00Z')).toBe('2027-03-27T22:59:59.999Z')
})

it('dni liczą się od następnego po tym, w którym ktoś zapłacił', () => {
  expect(iso(zaDni(Date.parse('2027-04-01T10:00:00Z'), 14))).toBe('2027-04-15T21:59:59.999Z')
  expect(iso(zaDni(Date.parse('2027-12-25T10:00:00Z'), 14))).toBe('2028-01-08T22:59:59.999Z')
})
