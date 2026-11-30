import { studentAuth } from '@/api/endpoints/auth'

/**
 * Settings shared by the public account pages opened from email links
 * (password reset, invitation, email verification and email change).
 * The paths must match the backend's USER_APP_URL links exactly.
 * @typedef {'student'} Audience
 */

export const AUDIENCES = {
  student: {
    api: studentAuth,
    label: 'Student',
    /** where "back" links go */
    home: { to: '/login', label: 'Back to login' },
    forgotPath: '/forgot-password',
    /** where to go after setting a password */
    afterPassword: '/login',
    accountName: '3D Golf account',
  },
}
