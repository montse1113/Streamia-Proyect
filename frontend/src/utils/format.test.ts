import { describe, expect, it } from 'vitest'
import { formatDate, formatMoney } from './format'

describe('format helpers', () => {
  it('formats a date in english', () => {
    expect(formatDate('2027-01-15T12:00:00.000Z')).toBe('January 15, 2027')
  })

  it('shows a dash when there is no date', () => {
    expect(formatDate(null)).toBe('—')
  })

  it('formats the money with two decimals and the currency', () => {
    expect(formatMoney(199, 'mxn')).toBe('$199.00 MXN')
  })
})