/**
 * Course catalogue (public), checkout and orders (`/api/public/catalog`, `/api/app/checkout`,
 * `/api/app/orders`).
 * @module api/endpoints/store
 */
import { http } from '../client'

const PUBLIC = { skipAuth: true }

/**
 * @typedef {object} Price
 * @property {string} currency
 * @property {number} amountMinor
 */

/**
 * @typedef {object} CatalogCourse
 * @property {string} id
 * @property {string} slug
 * @property {string} title
 * @property {string | null} summary
 * @property {string} languageCode
 * @property {{ url: string } | null} coverImage
 * @property {number | null} accessDurationDays
 * @property {{ moduleCount: number, lessonCount: number, estimatedMinutes: number, videoCount: number, documentCount: number, resourceCount: number }} stats
 * @property {number} previewLessonCount
 * @property {{ credentialName: string, validityMonths: number | null } | null} certificate
 * @property {Price[]} prices
 */

/**
 * @typedef {CatalogCourse & { description: string | null, modules: { id: string, title: string, description: string | null, lessons: { id: string, title: string, type: 'video' | 'document' | 'text', estimatedMinutes: number | null, isPreview: boolean }[] }[] }} CatalogCourseDetail
 */

/**
 * @param {{ language?: string, q?: string }} [params]
 * @returns {Promise<{ data: CatalogCourse[], currencies: string[] }>}
 */
export const listCatalog = (params) =>
  http.get('/api/public/catalog', { ...PUBLIC, params }).then((r) => r.data)

/**
 * @param {string} slug
 * @param {string} [language]
 * @returns {Promise<CatalogCourseDetail>}
 */
export const getCatalogCourse = (slug, language) =>
  http
    .get(`/api/public/catalog/${encodeURIComponent(slug)}`, { ...PUBLIC, params: { language } })
    .then((r) => r.data)

/**
 * A free preview lesson with signed media links.
 * @param {string} slug
 * @param {string} lessonId
 * @param {string} [language]
 */
export const getPreviewLesson = (slug, lessonId, language) =>
  http
    .get(`/api/public/catalog/${encodeURIComponent(slug)}/preview/${lessonId}`, {
      ...PUBLIC,
      params: { language },
    })
    .then((r) => r.data)

/**
 * @typedef {object} CartBody
 * @property {string[]} courseIds
 * @property {string} currency
 * @property {string} [couponCode]
 * @property {string} [language]
 */

/**
 * Prices the cart (and coupon) for the logged-in student. Saves nothing.
 * @param {CartBody} body
 */
export const quoteCart = (body) => http.post('/api/app/checkout/quote', body).then((r) => r.data)

/**
 * Creates the order and returns the Stripe Checkout URL (null when the order was free).
 * @param {CartBody} body
 * @returns {Promise<{ orderId: string, status: string, checkoutUrl: string | null }>}
 */
export const startCheckout = (body) => http.post('/api/app/checkout', body).then((r) => r.data)

/**
 * Pays the fee for the next retake of an assessment: returns the Stripe Checkout URL, or
 * `status: 'paid'` straight away when payments run in test mode.
 * @param {{ courseId: string, assessmentId: string }} body
 * @returns {Promise<{ orderId: string, status: string, checkoutUrl: string | null }>}
 */
export const startRetakeFeeCheckout = (body) =>
  http.post('/api/app/checkout/retake-fee', body).then((r) => r.data)

export const listOrders = () => http.get('/api/app/orders').then((r) => r.data)

/** @param {string} id */
export const getOrder = (id) => http.get(`/api/app/orders/${id}`).then((r) => r.data)

/**
 * @param {string} id
 * @returns {Promise<{ blob: Blob, filename: string | null }>}
 */
export const downloadReceipt = (id) =>
  http
    .get(`/api/app/orders/${id}/receipt`, { responseType: 'blob', timeout: 60_000 })
    .then((r) => ({ blob: r.data, filename: r.headers['content-disposition'] ?? null }))
