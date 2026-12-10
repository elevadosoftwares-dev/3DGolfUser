import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { isValidElement, createElement } from 'react'
import {
  choices,
  getLanguage,
  hasDictionary,
  displayLocale,
  intlLocale,
  labels,
  registerDictionary,
  setLanguage,
  t,
  tn,
} from './index'

// In the app the translations come from the API (see UiLanguage).
beforeAll(() =>
  registerDictionary('ta', {
    'Log in': 'உள்நுழை',
    'Order {number}': 'ஆர்டர் {number}',
    '{count} lessons': '{count} பாடங்கள்',
    Paid: 'செலுத்தப்பட்டது',
    'Newest first': 'புதியவை முதலில்',
  }),
)
afterEach(() => setLanguage('en'))

describe('t', () => {
  it('returns the English key and fills placeholders', () => {
    expect(t('Log in')).toBe('Log in')
    expect(t('Order {number}', { number: '3DG-1001' })).toBe('Order 3DG-1001')
  })

  it('uses Tamil when the language is ta', () => {
    setLanguage('ta')
    expect(getLanguage()).toBe('ta')
    expect(intlLocale()).toBe('ta-IN')
    expect(t('Log in')).toBe('உள்நுழை')
    expect(t('Order {number}', { number: '3DG-1001' })).toBe('ஆர்டர் 3DG-1001')
  })

  it('falls back to English for missing keys and languages not loaded', () => {
    setLanguage('ta')
    expect(t('Not a real key')).toBe('Not a real key')
    expect(hasDictionary('xx')).toBe(false)
    setLanguage('xx')
    expect(getLanguage()).toBe('en')
  })

  it('uses a newly added language once its translations are registered', () => {
    registerDictionary('hi', { 'Log in': 'लॉग इन' })
    setLanguage('hi')
    expect(getLanguage()).toBe('hi')
    // Hindi follows Indian conventions; a language without a mapping uses its own code.
    expect(intlLocale()).toBe('hi-IN')
    expect(t('Log in')).toBe('लॉग इन')
    expect(t('Order {number}', { number: '7' })).toBe('Order 7')
    registerDictionary('fr', { 'Log in': 'Se connecter' })
    setLanguage('fr')
    expect(intlLocale()).toBe('fr')
    expect(displayLocale()).toBe('fr')
    setLanguage('en')
    expect(displayLocale()).toBeUndefined()
  })

  it('never replaces English', () => {
    registerDictionary('en', { 'Log in': 'Sign in' })
    expect(t('Log in')).toBe('Log in')
  })

  it('returns nodes when a value is a React element', () => {
    const link = createElement('a', { href: '/register' }, 'Create an account')
    const out = t('New here? {link}. Your cart is kept.', { link })
    expect(Array.isArray(out)).toBe(true)
    expect(out.some((n) => isValidElement(n) && n.props.children === link)).toBe(true)
  })

  it('keeps a list of elements as nodes instead of turning it into text', () => {
    const items = [createElement('b', { key: 1 }, 'one'), createElement('b', { key: 2 }, 'two')]
    const out = t('Items: {items}', { items })
    expect(Array.isArray(out)).toBe(true)
    expect(out.some((n) => isValidElement(n) && n.props.children === items)).toBe(true)
  })
})

describe('tn', () => {
  it('picks singular or plural, then translates', () => {
    expect(tn(1, '{count} lesson', '{count} lessons')).toBe('1 lesson')
    expect(tn(3, '{count} lesson', '{count} lessons')).toBe('3 lessons')
    setLanguage('ta')
    expect(tn(3, '{count} lesson', '{count} lessons')).toBe('3 பாடங்கள்')
  })
})

describe('labels and choices', () => {
  it('translate when read, not when defined', () => {
    const status = labels({ paid: 'Paid' })
    const sort = choices([{ value: 'newest', label: 'Newest first' }])
    expect(status.paid).toBe('Paid')
    setLanguage('ta')
    expect(status.paid).toBe('செலுத்தப்பட்டது')
    expect(sort[0].label).toBe('புதியவை முதலில்')
    expect(sort[0].value).toBe('newest')
  })
})
