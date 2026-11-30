/**
 * Public student auth endpoints (`/api/app/auth/*`). None of these send a token.
 * @module api/endpoints/auth
 */
import { http } from '../client'

const PUBLIC = { skipAuth: true }

const post = (path, body) => http.post(`/api/app/auth/${path}`, body, PUBLIC).then((r) => r.data)

/**
 * @typedef {object} RegisterBody
 * @property {string} firstName
 * @property {string} lastName
 * @property {string} email
 * @property {string} password
 * @property {true} acceptTerms
 * @property {boolean} [marketingConsent]
 * @property {string} [languageCode]
 * @property {string} [timezone]
 */

export const studentAuth = {
  /**
   * Creates an unverified account and emails a verification link.
   * @param {RegisterBody} body
   * @returns {Promise<{ user: object, message: string }>}
   */
  register: (body) => post('register', body),
  /**
   * @param {{ email: string, password: string }} body
   * @returns {Promise<import('../types').LoginResponse>}
   */
  login: (body) => post('login', body),
  /**
   * @param {{ email: string }} body
   * @returns {Promise<import('../types').MessageResponse>}
   */
  forgotPassword: (body) => post('forgot-password', body),
  /**
   * @param {{ token: string, password: string }} body
   * @returns {Promise<import('../types').MessageResponse>}
   */
  resetPassword: (body) => post('reset-password', body),
  /**
   * @param {{ token: string, password: string }} body
   * @returns {Promise<import('../types').MessageResponse>}
   */
  acceptInvite: (body) => post('accept-invite', body),
  /**
   * @param {{ token: string }} body
   * @returns {Promise<import('../types').MessageResponse>}
   */
  confirmEmailChange: (body) => post('confirm-email-change', body),
  /**
   * @param {{ token: string }} body
   * @returns {Promise<import('../types').MessageResponse>}
   */
  verifyEmail: (body) => post('verify-email', body),
  /**
   * @param {{ email: string }} body
   * @returns {Promise<import('../types').MessageResponse>}
   */
  resendVerification: (body) => post('resend-verification', body),
}

export const { login, register, forgotPassword, resetPassword, acceptInvite, confirmEmailChange } =
  studentAuth
