/**
 * Loads the app's text in a language from the API (staff translate it in the admin) and
 * keeps a copy in this browser, so the next visit shows the language straight away.
 * @module i18n/dictionaries
 */
import { http } from '@/api/client'

const cacheKey = (code) => `3dg.user.appTexts.${code}`

/**
 * The translations of the app's text in `code` (404 when the language isn't active).
 * @param {string} code
 * @returns {Promise<Record<string, string>>}
 */
export async function fetchAppTexts(code) {
  const { data } = await http.get(`/api/public/app-texts/${encodeURIComponent(code)}`, {
    skipAuth: true,
  })
  try {
    window.localStorage.setItem(cacheKey(code), JSON.stringify(data.texts))
  } catch {
    // storage full or blocked: the texts still work for this visit
  }
  return data.texts
}

/**
 * The copy saved on the last visit, or undefined.
 * @param {string} code
 * @returns {Record<string, string> | undefined}
 */
export function readCachedAppTexts(code) {
  try {
    const saved = window.localStorage.getItem(cacheKey(code))
    const texts = saved ? JSON.parse(saved) : undefined
    return texts && typeof texts === 'object' ? texts : undefined
  } catch {
    return undefined
  }
}
