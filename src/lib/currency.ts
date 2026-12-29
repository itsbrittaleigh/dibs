const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatCents(amountCents: number): string {
  return usdFormatter.format(amountCents / 100)
}

export function centsToInputValue(amountCents: number): string {
  return (amountCents / 100).toFixed(2)
}

/**
 * Parses a non-negative decimal dollar string (e.g. "0", "0.00", "12.50", "$12.5") into integer cents.
 * Returns null if the input is empty, non-numeric, negative, or has >2 decimal places.
 */
export function parseNonNegativeAmountToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/^\$/, '').replace(/,/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null
  }
  const [wholePart, fracPart = ''] = cleaned.split('.')
  const cents = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'))
  if (!Number.isSafeInteger(cents) || cents < 0) {
    return null
  }
  return cents
}

/**
 * Parses a positive decimal dollar string (e.g. "12.50", "$12.5", "100") into integer cents.
 * Returns null if the input is empty, non-numeric, non-positive, or has >2 decimal places.
 */
export function parseAmountToCents(raw: string): number | null {
  const cents = parseNonNegativeAmountToCents(raw)
  if (cents === null || cents <= 0) {
    return null
  }
  return cents
}
