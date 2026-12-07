import { studentAuth } from '@/api/endpoints/auth'
import { t } from '@/i18n'

/**
 * Settings shared by the public account pages opened from email links
 * (password reset, invitation, email verification and email change).
 * The paths must match the backend's USER_APP_URL links exactly.
 * @typedef {'student'} Audience
 */

export const AUDIENCES = {
  student: {
    api: studentAuth,
    get label() {
      return t('Student')
    },
    /** where "back" links go */
    home: {
      to: '/login',
      get label() {
        return t('Back to login')
      },
    },
    forgotPath: '/forgot-password',
    /** where to go after setting a password */
    afterPassword: '/login',
    get accountName() {
      return t('3D Golf account')
    },
  },
}
