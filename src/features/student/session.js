/**
 * Request helpers for the student pages. They go through the app-wide API client, which
 * adds the access token, refreshes it when it expires and ends the session when needed.
 * @module features/student/session
 */
import { http } from '@/api/client'

/**
 * Call a student endpoint.
 * @param {'get' | 'post' | 'put' | 'patch' | 'delete'} method
 * @param {string} path
 * @param {unknown} [body]
 * @param {{ responseType?: 'blob', raw?: boolean }} [options] `raw` resolves with the whole response
 */
export function studentRequest(method, path, body, { responseType, raw = false } = {}) {
  return http
    .request({
      method,
      url: path,
      data: body,
      ...(responseType ? { responseType, timeout: 120_000 } : {}),
    })
    .then((r) => (raw ? r : r.data))
}

/** @param {string} path */
export const studentGet = (path) => studentRequest('get', path)

/**
 * Downloads a file (e.g. a certificate PDF) with the student's token.
 * @param {string} path
 * @returns {Promise<{ blob: Blob, filename: string | null }>}
 */
export const studentDownload = (path) =>
  studentRequest('get', path, undefined, { responseType: 'blob', raw: true }).then((r) => ({
    blob: r.data,
    filename: r.headers['content-disposition'] ?? null,
  }))
