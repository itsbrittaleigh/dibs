import { describe, expect, it } from 'vitest'
import {
  centsToInputValue,
  formatCents,
  parseAmountToCents,
  parseNonNegativeAmountToCents,
} from './currency'

describe('currency utilities', () => {
  it('formats cents as USD', () => {
    expect(formatCents(1250)).toBe('$12.50')
    expect(formatCents(5)).toBe('$0.05')
    expect(formatCents(100000)).toBe('$1,000.00')
  })

  it('converts cents to editable decimal string', () => {
    expect(centsToInputValue(1250)).toBe('12.50')
    expect(centsToInputValue(5)).toBe('0.05')
  })

  it('parses valid positive decimal inputs into integer cents', () => {
    expect(parseAmountToCents('12.50')).toBe(1250)
    expect(parseAmountToCents('$12.5')).toBe(1250)
    expect(parseAmountToCents('1,200')).toBe(120000)
    expect(parseAmountToCents('0.01')).toBe(1)
  })

  it('rejects zero, negative, non-numeric, or >2 decimal places', () => {
    expect(parseAmountToCents('')).toBeNull()
    expect(parseAmountToCents('0')).toBeNull()
    expect(parseAmountToCents('0.00')).toBeNull()
    expect(parseAmountToCents('-5.00')).toBeNull()
    expect(parseAmountToCents('abc')).toBeNull()
    expect(parseAmountToCents('12.345')).toBeNull()
  })

  it('parses zero and positive amounts in parseNonNegativeAmountToCents while rejecting negatives/invalid', () => {
    expect(parseNonNegativeAmountToCents('0')).toBe(0)
    expect(parseNonNegativeAmountToCents('$0.00')).toBe(0)
    expect(parseNonNegativeAmountToCents('12.50')).toBe(1250)
    expect(parseNonNegativeAmountToCents('')).toBeNull()
    expect(parseNonNegativeAmountToCents('-1.00')).toBeNull()
    expect(parseNonNegativeAmountToCents('abc')).toBeNull()
  })
})
