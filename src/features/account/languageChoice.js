/**
 * Remembers (in this browser) that a student has already picked their language, so the
 * first-login language prompt is shown once. Students who picked a language while
 * registering are remembered by email, because their account id is not known yet.
 *
 * The backend has no "language chosen" flag yet; when it gets one, read it from `/me`
 * here instead and the prompt will follow the student across devices.
 * @module features/account/languageChoice
 */

const PREFIX = '3dg.user.languageChosen.'

const read = (key) => {
  try {
    return window.localStorage.getItem(PREFIX + key) === '1'
  } catch {
    // Storage blocked: don't keep asking.
    return true
  }
}

const write = (key) => {
  try {
    window.localStorage.setItem(PREFIX + key, '1')
  } catch {
    // ignore
  }
}

/**
 * @param {string} userId
 * @param {string} [email]
 */
export const hasChosenLanguage = (userId, email) =>
  read(userId) || (email ? read(`email:${email.toLowerCase()}`) : false)

/** @param {string} userId */
export const rememberLanguageChosen = (userId) => write(userId)

/** @param {string} email */
export const rememberLanguageChosenForEmail = (email) => write(`email:${email.toLowerCase()}`)
