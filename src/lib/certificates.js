/**
 * Certificate labels and small helpers shared by the admin and student screens.
 * @module lib/certificates
 */

import { choices, labels, t, tn } from '@/i18n'

/** Register status, as staff see it. */
export const CERTIFICATE_STATUS = labels({
  active: 'Valid',
  expired: 'Expired',
  revoked: 'Revoked',
  superseded: 'Replaced',
})

export const ISSUE_TYPE = labels({
  automatic: 'Automatic',
  manual: 'Issued by staff',
  reissue: 'Reissue',
})

const options = (map) => choices(Object.entries(map).map(([value, label]) => ({ value, label })))

export const CERTIFICATE_FILTERS = {
  status: options(CERTIFICATE_STATUS),
  issueType: options(ISSUE_TYPE),
  override: choices([
    {
      value: 'true',
      get label() {
        return t('Overrides only')
      },
    },
    {
      value: 'false',
      get label() {
        return t('No overrides')
      },
    },
  ]),
  renewal: choices([
    {
      value: 'requested',
      get label() {
        return t('Renewal requested')
      },
    },
  ]),
  sort: choices([
    {
      value: 'newest',
      get label() {
        return t('Newest first')
      },
    },
    {
      value: 'oldest',
      get label() {
        return t('Oldest first')
      },
    },
    {
      value: 'expiring',
      get label() {
        return t('Expiring soonest')
      },
    },
  ]),
}

/** What a student still needs, for staff. Keys match the API's `eligibility.missing`. */
export const MISSING_TEXT = labels({
  certificates_off: 'Certificates are switched off for this course',
  access_revoked: 'Access to the course was revoked',
  lessons: 'Has not finished every lesson',
  assessments: 'Has not passed every required assessment',
})

/**
 * Validity choices for the course settings. `''` means the certificate never expires.
 * Any other whole number of months is accepted too (see `parseMonths`).
 */
export const VALIDITY_CHOICES = choices([
  {
    value: '',
    get label() {
      return t('Never expires')
    },
  },
  {
    value: '12',
    get label() {
      return t('1 year')
    },
  },
  {
    value: '24',
    get label() {
      return t('2 years')
    },
  },
  {
    value: '36',
    get label() {
      return t('3 years')
    },
  },
  {
    value: '60',
    get label() {
      return t('5 years')
    },
  },
])

/**
 * Months typed by staff; null for "never". Returns `undefined` when invalid.
 * @param {string} text
 * @returns {number | null | undefined}
 */
export function parseMonths(text) {
  const trimmed = String(text ?? '').trim()
  if (trimmed === '') return null
  if (!/^\d+$/.test(trimmed)) return undefined
  const n = Number(trimmed)
  return n >= 1 && n <= 600 ? n : undefined
}

/**
 * "2 years", "18 months", "Never expires".
 * @param {number | null | undefined} months
 */
export function validityText(months) {
  if (!months) return t('Never expires')
  if (months % 12 === 0) {
    const years = months / 12
    return tn(years, '{count} year', '{count} years')
  }
  return tn(months, '{count} month', '{count} months')
}

/** Certificate numbers look like `3DG-7K2M-QX9P`. */
export const CERTIFICATE_NUMBER = /^3DG-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/

/**
 * Tidies a number typed or pasted by someone checking a certificate: upper case, no
 * spaces, dashes added back if left out.
 * @param {string} text
 */
export function normaliseCertificateNumber(text) {
  const raw = String(text ?? '')
    .toUpperCase()
    .replace(/[\s‐-―]/g, (ch) => (/\s/.test(ch) ? '' : '-'))
  const bare = raw.replace(/-/g, '')
  if (/^3DG[2-9A-HJKMNP-Z]{8}$/.test(bare)) return `3DG-${bare.slice(3, 7)}-${bare.slice(7)}`
  return raw
}

/** Whether the certificate can still be reissued or revoked (valid or expired). */
export const isCurrent = (status) => status === 'active' || status === 'expired'
