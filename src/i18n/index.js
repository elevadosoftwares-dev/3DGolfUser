/**
 * Translations for the app's own text (menus, buttons, messages). Course content comes
 * from the API already in the student's language.
 *
 * Staff translate the app's text in the admin (App text); `UiLanguage` loads the
 * translations for the chosen language from the API and registers them here. The list of
 * texts to translate is made by `npm run i18n:keys`: run it after adding or changing text.
 *
 * Keys are the English text itself: `t('Log in')`. A missing translation shows the
 * English. Placeholders use braces: `t('{count} lessons left', { count })`.
 *
 * The language is set once per render of the app (see `UiLanguage`), which remounts the
 * tree when it changes, so plain `t()` calls anywhere pick up the new language.
 * @module i18n
 */
import { Fragment, createElement, isValidElement } from 'react'

/** The language the app is written in: its text needs no translations. */
export const SOURCE_LANGUAGE = 'en'

const DICTIONARIES = /** @type {Record<string, Record<string, string>>} */ ({
  [SOURCE_LANGUAGE]: {},
})

/**
 * Makes a language's translations available (from the API, see `UiLanguage`).
 * @param {string} code
 * @param {Record<string, string>} texts English text -> translation
 */
export function registerDictionary(code, texts) {
  if (code !== SOURCE_LANGUAGE) DICTIONARIES[code] = texts
}

/** Whether a language's translations are loaded (English always is). */
export const hasDictionary = (code) => Boolean(code && DICTIONARIES[code])

let current = 'en'

/**
 * Switches the app's text to `code` (languages not loaded yet use English). Called by
 * `UiLanguage`.
 * @param {string | null | undefined} code
 */
export function setLanguage(code) {
  current = hasDictionary(code) ? code : SOURCE_LANGUAGE
  if (typeof document !== 'undefined') document.documentElement.lang = current
}

/** The language the app's text is shown in. */
export const getLanguage = () => current

// Languages whose dates and numbers follow a particular country's conventions.
const LOCALES = /** @type {Record<string, string>} */ ({ en: 'en-GB', ta: 'ta-IN', hi: 'hi-IN' })

/** Locale for dates and numbers (e.g. Tamil and Hindi use Indian conventions). */
export const intlLocale = () => LOCALES[current] ?? current

/**
 * Locale for month names, numbers and language names shown to the student: the app
 * language (Tamil, Hindi…), or undefined in English to keep the browser's own conventions.
 */
export const displayLocale = () => (current === 'en' ? undefined : intlLocale())

const PLACEHOLDER = /\{(\w+)\}/g

/**
 * The text in the current language, with `{name}` placeholders filled in. When a value
 * is a React element (a link, bold text…) or a list of them, the result is an array of nodes.
 * @param {string} key English text
 * @param {Record<string, unknown>} [vars]
 * @returns {any}
 */
export function t(key, vars) {
  const text = DICTIONARIES[current]?.[key] || key
  if (!vars) return text
  const hasNodes = Object.values(vars).some(
    (v) => isValidElement(v) || (Array.isArray(v) && v.some(isValidElement)),
  )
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
