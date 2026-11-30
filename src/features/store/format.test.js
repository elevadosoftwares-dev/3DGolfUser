import { describe, expect, it } from 'vitest'
import { formatAccess, formatDuration } from './format'

describe('formatDuration', () => {
  it('shows minutes and hours', () => {
    expect(formatDuration(0)).toBeNull()
    expect(formatDuration(45)).toBe('45 min')
    expect(formatDuration(60)).toBe('1 h')
    expect(formatDuration(150)).toBe('2 h 30 min')
  })
})

describe('formatAccess', () => {
  it('uses years, months or days', () => {
    expect(formatAccess(null)).toBe('Lifetime access')
    expect(formatAccess(365)).toBe('1 year of access')
    expect(formatAccess(730)).toBe('2 years of access')
    expect(formatAccess(90)).toBe('3 months of access')
    expect(formatAccess(45)).toBe('45 days of access')
  })
})
