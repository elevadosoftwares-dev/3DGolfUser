/**
 * Translations for the app's own text (menus, buttons, messages). Course content comes
 * from the API already in the student's language.
 *
 * Keys are the English text itself: `t('Log in')`. A missing translation shows the
 * English. Placeholders use braces: `t('{count} lessons left', { count })`.
 *
 * The language is set once per render of the app (see `UiLanguage`), which remounts the
 * tree when it changes, so plain `t()` calls anywhere pick up the new language.
 * @module i18n
 */
import { Fragment, createElement, isValidElement } from 'react'
import { ta } from './ta'

/** Languages the app's own text is available in, with their names in that language. */
export const UI_LANGUAGES = /** @type {const} */ ({ en: 'English', ta: 'தமிழ்' })

const DICTIONARIES = /** @type {Record<string, Record<string, string>>} */ ({ en: {}, ta })

let current = 'en'

/**
 * Switches the app's text to `code` (unknown codes use English). Called by `UiLanguage`.
 * @param {string | null | undefined} code
 */
export function setLanguage(code) {
  current = code && DICTIONARIES[code] ? code : 'en'
  if (typeof document !== 'undefined') document.documentElement.lang = current
}

/** The language the app's text is shown in. */
export const getLanguage = () => current

/** Locale for dates and numbers (Tamil uses Indian conventions). */
export const intlLocale = () => (current === 'ta' ? 'ta-IN' : 'en-GB')

const PLACEHOLDER = /\{(\w+)\}/g

/**
 * The text in the current language, with `{name}` placeholders filled in. When a value
 * is a React element (a link, bold text…) the result is an array of nodes.
 * @param {string} key English text
 * @param {Record<string, unknown>} [vars]
 * @returns {any}
 */
export function t(key, vars) {
  const text = DICTIONARIES[current]?.[key] || key
  if (!vars) return text
  const hasNodes = Object.values(vars).some((v) => isValidElement(v))
  if (!hasNodes)
    return text.replace(PLACEHOLDER, (all, name) =>
      vars[name] === undefined || vars[name] === null ? all : String(vars[name]),
    )
  const parts = []
  let last = 0
  for (const m of text.matchAll(PLACEHOLDER)) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    const v = vars[m[1]]
    parts.push(v === undefined ? m[0] : v)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts.map((p, i) => createElement(Fragment, { key: i }, p))
}

/**
 * Picks the singular or plural English text, then translates it.
 * @param {number} count
 * @param {string} one e.g. '{count} lesson'
 * @param {string} other e.g. '{count} lessons'
 * @param {Record<string, unknown>} [vars]
 */
export function tn(count, one, other, vars = {}) {
  return t(count === 1 ? one : other, { count, ...vars })
}

/** All translations of a language (for tests and the translation checker). */
export const dictionary = (code) => DICTIONARIES[code] ?? {}

/**
 * A fixed map of English labels (status names…) whose values are translated when read,
 * so it can be defined once at module level and still follow the current language.
 * @template {Record<string, any>} T
 * @param {T} map
 * @returns {T}
 */
export function labels(map) {
  return new Proxy(map, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver)
      return typeof value === 'string' ? t(value) : value
    },
  })
}

/**
 * A list of `{ value, label }` choices whose labels are translated when read.
 * @template {{ label: string }} T
 * @param {T[]} list
 * @returns {T[]}
 */
export const choices = (list) => list.map((item) => labels(item))
