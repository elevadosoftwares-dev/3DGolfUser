import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { CURRENCIES, cartActions, priceIn, useCart, useCurrency } from './cart'

describe('cart', () => {
  beforeEach(() => {
    cartActions.clear()
    cartActions.setCurrency(CURRENCIES[0])
  })

  it('adds each course once and keeps it in storage', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      cartActions.add('a')
      cartActions.add('a')
      cartActions.add('b')
    })
    expect(result.current.courseIds).toEqual(['a', 'b'])
    expect(JSON.parse(window.localStorage.getItem('3dg.user.cart')).courseIds).toEqual(['a', 'b'])
    act(() => cartActions.removeMany(['a']))
    expect(result.current.courseIds).toEqual(['b'])
  })

  it('upper-cases coupons and clears storage when empty', () => {
    const { result } = renderHook(() => useCart())
    act(() => cartActions.setCoupon(' save10 '))
    expect(result.current.couponCode).toBe('SAVE10')
    act(() => cartActions.clear())
    expect(window.localStorage.getItem('3dg.user.cart')).toBeNull()
  })

  it('only accepts supported currencies', () => {
    const { result } = renderHook(() => useCurrency())
    act(() => cartActions.setCurrency('XYZ'))
    expect(result.current).toBe(CURRENCIES[0])
    if (CURRENCIES[1]) {
      act(() => cartActions.setCurrency(CURRENCIES[1]))
      expect(result.current).toBe(CURRENCIES[1])
    }
  })

  it('finds the price in a currency', () => {
    const course = { prices: [{ currency: 'GBP', amountMinor: 100 }] }
    expect(priceIn(course, 'GBP')).toEqual({ currency: 'GBP', amountMinor: 100 })
    expect(priceIn(course, 'USD')).toBeNull()
  })
})
