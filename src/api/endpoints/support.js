/**
 * Help requests (`/api/app/support`) and the support contact details (`/api/public/support`).
 * @module api/endpoints/support
 */
import { http } from '../client'

const r = (id) => `/api/app/support/requests/${encodeURIComponent(id)}`
const data = (res) => res.data

/**
 * @typedef {'course' | 'assessment' | 'certificate' | 'payment' | 'technical' | 'account' | 'data_request' | 'other'} SupportCategory
 * @typedef {'export' | 'deletion' | 'correction'} DataRequestKind
 */

/**
 * @typedef {object} HelpRequest
 * @property {string} id
 * @property {string} number e.g. SUP-1001
 * @property {string} subject
 * @property {SupportCategory} category
 * @property {DataRequestKind | null} dataRequest
 * @property {'open' | 'answered' | 'resolved'} status open: waiting for the team; answered: waiting for the student
 * @property {{ id: string, title: string } | null} course
 * @property {string | null} lastMessage
 * @property {number} messageCount
 * @property {string} lastMessageAt
 * @property {string} createdAt
 * @property {string | null} resolvedAt
 * @property {boolean} hasNewReply a reply from the team the student hasn't opened yet
 */

/**
 * @typedef {HelpRequest & { messages: { id: string, body: string, fromStaff: boolean, author: { name: string } | null, createdAt: string }[] }} HelpRequestDetail
 */

/**
 * @typedef {object} SupportContact
 * @property {string | null} email
 * @property {string | null} phone
 * @property {string | null} hours
 * @property {number} responseTimeHours
 */

/** @returns {Promise<SupportContact>} */
export const getSupportContact = () =>
  http.get('/api/public/support', { skipAuth: true }).then(data)

/**
 * @param {{ status?: 'active' | 'resolved' }} [params]
 * @returns {Promise<HelpRequest[]>}
 */
export const listHelpRequests = (params) =>
  http.get('/api/app/support/requests', { params }).then(data)

/**
 * @param {{ category: SupportCategory, dataRequest?: DataRequestKind, courseId?: string | null, subject: string, message: string }} body
 * @returns {Promise<HelpRequestDetail>}
 */
export const createHelpRequest = (body) => http.post('/api/app/support/requests', body).then(data)

/**
 * Opening a request marks the team's replies as read.
 * @param {string} id
 * @returns {Promise<HelpRequestDetail>}
 */
export const getHelpRequest = (id) => http.get(r(id)).then(data)

/**
 * Adds a message (opens the request again if it was resolved).
 * @param {string} id
 * @param {string} message
 * @returns {Promise<HelpRequestDetail>}
 */
export const replyToHelpRequest = (id, message) =>
  http.post(`${r(id)}/messages`, { message }).then(data)

/**
 * @param {string} id
 * @returns {Promise<HelpRequestDetail>}
 */
export const resolveHelpRequest = (id) => http.post(`${r(id)}/resolve`).then(data)

/**
 * A copy of everything stored about the student, as a JSON file.
 * @returns {Promise<{ text: string, filename: string | null }>}
 */
export const downloadMyData = () =>
  http
    .get('/api/app/me/data-export', {
      timeout: 120_000,
      responseType: 'text',
      transformResponse: (d) => d,
    })
    .then((res) => ({
      text: String(res.data),
      filename: res.headers['content-disposition'] ?? null,
    }))
