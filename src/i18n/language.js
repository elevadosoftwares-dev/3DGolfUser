import { useSyncExternalStore } from 'react'
import { useAuth, useMe } from '@/auth/authContext'
import { UI_LANGUAGES } from './index'

const KEY = '3dg.user.uiLanguage'
const listeners = new Set()

const readVisitorLanguage = () => {
  try {
    const saved = window.localStorage.getItem(KEY)
    if (saved && saved in UI_LANGUAGES) return saved
  } catch {
    // storage blocked
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ta')
    ? 'ta'
    : 'en'
}

let visitor = typeof window === 'undefined' ? 'en' : readVisitorLanguage()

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
    () => 'en',
  )
}

/**
 * The language the app's text is shown in: the student's preferred language when logged
 * in, otherwise the visitor's choice.
 */
export function useUiLanguage() {
  const { status } = useAuth()
  const me = useMe()
  const chosen = useVisitorLanguage()
  const preferred = status === 'authenticated' ? me?.preferences?.languageCode : null
  const code = preferred ?? chosen
  return code in UI_LANGUAGES ? code : 'en'
}
