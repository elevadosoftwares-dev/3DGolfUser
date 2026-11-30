/**
 * The shopping cart and chosen currency, kept in this browser (localStorage) so visitors can
 * fill a cart before logging in. Prices are always worked out again by the API.
 * @module features/store/cart
 */
import { useSyncExternalStore } from 'react'

const CART_KEY = '3dg.user.cart'
const CURRENCY_KEY = '3dg.user.currency'
const MAX_ITEMS = 20

/** Currencies offered, in order of preference. Must match the API's SUPPORTED_CURRENCIES. */
export const CURRENCIES = (import.meta.env.VITE_SUPPORTED_CURRENCIES || 'GBP,USD,EUR')
  .split(',')
  .map((c) => c.trim().toUpperCase())
  .filter(Boolean)

/** @typedef {{ courseIds: string[], couponCode: string }} Cart */

const EMPTY = /** @type {Cart} */ ({ courseIds: [], couponCode: '' })
const listeners = new Set()

function read(key) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    // Storage blocked: the cart lasts until the page is reloaded.
  }
}

let memoryCart = null
let memoryCurrency = null

function loadCart() {
  if (memoryCart) return memoryCart
  try {
    const parsed = JSON.parse(read(CART_KEY) ?? 'null')
    memoryCart =
      parsed && Array.isArray(parsed.courseIds)
        ? {
            courseIds: parsed.courseIds.filter((id) => typeof id === 'string').slice(0, MAX_ITEMS),
            couponCode: typeof parsed.couponCode === 'string' ? parsed.couponCode : '',
          }
        : EMPTY
  } catch {
    memoryCart = EMPTY
  }
  return memoryCart
}

function loadCurrency() {
  if (memoryCurrency) return memoryCurrency
  const saved = read(CURRENCY_KEY)
  memoryCurrency = saved && CURRENCIES.includes(saved) ? saved : CURRENCIES[0]
  return memoryCurrency
}

function emit() {
  listeners.forEach((l) => l())
}

/** @param {Cart} next */
function setCart(next) {
  memoryCart = next
  write(CART_KEY, next.courseIds.length || next.couponCode ? JSON.stringify(next) : null)
  emit()
}

function subscribe(listener) {
  listeners.add(listener)
  const onStorage = (e) => {
    if (e.key === CART_KEY) memoryCart = null
    if (e.key === CURRENCY_KEY) memoryCurrency = null
    if (e.key === CART_KEY || e.key === CURRENCY_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export const cartActions = {
  /** @param {string} courseId */
  add(courseId) {
    const cart = loadCart()
    if (cart.courseIds.includes(courseId) || cart.courseIds.length >= MAX_ITEMS) return
    setCart({ ...cart, courseIds: [...cart.courseIds, courseId] })
  },
  /** @param {string} courseId */
  remove(courseId) {
    const cart = loadCart()
    setCart({ ...cart, courseIds: cart.courseIds.filter((id) => id !== courseId) })
  },
  /** @param {string[]} courseIds */
  removeMany(courseIds) {
    const cart = loadCart()
    setCart({ ...cart, courseIds: cart.courseIds.filter((id) => !courseIds.includes(id)) })
  },
  /** @param {string} couponCode */
  setCoupon(couponCode) {
    setCart({ ...loadCart(), couponCode: couponCode.trim().toUpperCase() })
  },
  clear() {
    setCart(EMPTY)
  },
  /** @param {string} currency */
  setCurrency(currency) {
    if (!CURRENCIES.includes(currency)) return
    memoryCurrency = currency
    write(CURRENCY_KEY, currency)
    emit()
  },
}

/** @returns {Cart} */
export const useCart = () => useSyncExternalStore(subscribe, loadCart, () => EMPTY)

/** @returns {string} */
export const useCurrency = () => useSyncExternalStore(subscribe, loadCurrency, () => CURRENCIES[0])

/**
 * The price of a course in a currency, or null.
 * @param {{ prices: { currency: string, amountMinor: number }[] }} course
 * @param {string} currency
 */
export const priceIn = (course, currency) =>
  course.prices.find((p) => p.currency === currency) ?? null
