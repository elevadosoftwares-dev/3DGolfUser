import { useSyncExternalStore } from 'react'
import { useAuth, useMe } from '@/auth/authContext'
import { SOURCE_LANGUAGE } from './index'

const KEY = '3dg.user.uiLanguage'
const CODE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/
const listeners = new Set()

// A saved choice, else the browser's language. (Languages come from the language list in
// the admin; one that isn't offered falls back to English when its text can't be loaded.)
const readVisitorLanguage = () => {
  try {
    const saved = window.localStorage.getItem(KEY)
    if (saved && CODE.test(saved)) return saved
  } catch {
    // storage blocked
  }
  const browser = typeof navigator !== 'undefined' ? navigator.language?.split('-')[0] : null
  return browser && CODE.test(browser) ? browser : SOURCE_LANGUAGE
}

let visitor = typeof window === 'undefined' ? SOURCE_LANGUAGE : readVisitorLanguage()

/**
 * The language a visitor (not logged in) chose for the app, remembered in this browser.
 * Logged-in students use the language in their account settings instead.
 * @param {string} code
 */
export function setVisitorLanguage(code) {
  try {
    window.localStorage.setItem(KEY, code)
  } catch {
    // storage blocked: still switch for this visit
  }
  visitor = code
  listeners.forEach((l) => l())
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The visitor's chosen language (also the default for registration). */
export function useVisitorLanguage() {
  return useSyncExternalStore(
    subscribe,
    () => visitor,
    () => SOURCE_LANGUAGE,
  )
}

/**
 * The language the app's text should be in: the student's preferred language when logged
 * in, otherwise the visitor's choice.
 */
export function useUiLanguage() {
  const { status } = useAuth()
  const me = useMe()
  const chosen = useVisitorLanguage()
  const preferred = status === 'authenticated' ? me?.preferences?.languageCode : null
  return preferred || chosen || SOURCE_LANGUAGE
}
