import { afterEach, describe, expect, it } from 'vitest'
import { isValidElement, createElement } from 'react'
import { choices, dictionary, getLanguage, intlLocale, labels, setLanguage, t, tn } from './index'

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

  it('falls back to English for missing keys and unknown languages', () => {
    setLanguage('ta')
    expect(t('Not a real key')).toBe('Not a real key')
    setLanguage('xx')
    expect(getLanguage()).toBe('en')
  })

  it('returns nodes when a value is a React element', () => {
    const link = createElement('a', { href: '/register' }, 'Create an account')
    const out = t('New here? {link}. Your cart is kept.', { link })
    expect(Array.isArray(out)).toBe(true)
    expect(out.some((n) => isValidElement(n) && n.props.children === link)).toBe(true)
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

describe('Tamil dictionary', () => {
  it('keeps every placeholder of the English text', () => {
    const names = (s) => (s.match(/\{\w+\}/g) ?? []).sort()
    for (const [key, value] of Object.entries(dictionary('ta'))) {
      expect(names(value), key).toEqual(names(key))
    }
  })
})
