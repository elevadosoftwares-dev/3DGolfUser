/**
 * What a student has left on a course: days of access, lessons and assessments.
 * Pure functions, so they can be unit tested.
 * @module features/student/remaining
 */

import { t, tn } from '@/i18n'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Whole days of access left, counting part of a day as a day. `null` means no expiry.
 * @param {string | null} expiresAt
 * @param {Date} [now]
 * @returns {number | null} 0 once access has ended
 */
export function daysLeft(expiresAt, now = new Date()) {
  if (!expiresAt) return null
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / DAY_MS))
}

/**
 * The access line of a course card.
 * @param {{ status: string, expiresAt: string | null }} course
 * @param {(iso: string) => string} formatDay
 * @param {Date} [now]
 * @returns {{ value: string, detail: string, ended: boolean, soon: boolean }}
 */
export function accessSummary(course, formatDay, now = new Date()) {
  const days = daysLeft(course.expiresAt, now)
  if (days === null)
    return { value: t('No expiry'), detail: t('Access does not end'), ended: false, soon: false }
  if (course.status === 'expired' || days === 0) {
    return {
      value: t('Ended'),
      detail: t('Access ended {day}', { day: formatDay(course.expiresAt) }),
      ended: true,
      soon: false,
    }
  }
  return {
    value: days === 1 ? t('1 day left') : t('{days} days left', { days: days }),
    detail: t('Until {day}', { day: formatDay(course.expiresAt) }),
    ended: false,
    soon: days <= 14,
  }
}

/**
 * @param {{ completedLessons: number, totalLessons: number, percent: number }} progress
 * @returns {{ value: string, detail: string, left: number }}
 */
export function lessonsSummary(progress) {
  const left = Math.max(0, progress.totalLessons - progress.completedLessons)
  return {
    value:
      left === 0
        ? t('All done')
        : left === 1
          ? t('1 lesson left')
          : t('{left} lessons left', { left: left }),
    detail: t('{completedLessons} of {totalLessons} complete', {
      completedLessons: progress.completedLessons,
      totalLessons: progress.totalLessons,
    }),
    left,
  }
}

/**
 * Required assessments count towards completing the course; optional ones don't.
 * @param {{ isRequired: boolean, eligibility: { status: string } }[]} assessments
 * @returns {{ value: string, detail: string, left: number }}
 */
export function assessmentsSummary(assessments) {
  const required = assessments.filter((a) => a.isRequired)
  const left = required.filter((a) => a.eligibility.status !== 'passed').length
  if (assessments.length === 0)
    return { value: t('None'), detail: t('No assessments yet'), left: 0 }
  if (required.length === 0) {
    return {
      value: t('None required'),
      detail: t('{length} optional', { length: assessments.length }),
      left: 0,
    }
  }
  return {
    value:
      left === 0
        ? t('All passed')
        : left === 1
          ? t('1 to pass')
          : t('{left} to pass', { left: left }),
    detail: t('{value} of {length} required passed', {
      value: required.length - left,
      length: required.length,
    }),
    left,
  }
}

/**
 * @param {{ attemptsUsed: number, attemptsAllowed: number | null }} e eligibility
 * @returns {string}
 */
export function attemptsLeftText(e) {
  if (e.attemptsAllowed === null || e.attemptsAllowed === undefined) {
    return e.attemptsUsed
      ? t('{attemptsUsed} used · no limit', { attemptsUsed: e.attemptsUsed })
      : t('No attempt limit')
  }
  const left = Math.max(0, e.attemptsAllowed - e.attemptsUsed)
  return tn(
    e.attemptsAllowed,
    '{left} of {count} attempt left',
    '{left} of {count} attempts left',
    { left },
  )
}

/**
 * Where the student stands on one assessment, in their words.
 * @param {{ status: string, nextAvailableAt?: string | null, retakeDeadline?: string | null }} e
 * @param {(iso: string) => string} formatDay
 * @returns {string}
 */
export function eligibilityForStudent(e, formatDay) {
  switch (e.status) {
    case 'available':
      return t('Ready to start')
    case 'retake_available':
      return e.feePaid ? t('You can retake it now (retake fee paid)') : t('You can retake it now')
    case 'in_progress':
      return t('You have an attempt open')
    case 'awaiting_grading':
      return t('Your answers are being marked')
    case 'passed':
      return t('Passed')
    case 'locked':
      return t('Opens when you finish the lessons')
    case 'no_attempts_left':
      return t('No attempts left. Contact 3D Golf for help')
    case 'waiting':
      return t('You can retake it from {day}', { day: formatDay(e.nextAvailableAt) })
    case 'deadline_passed':
      return t('The retake period ended {day}', { day: formatDay(e.retakeDeadline) })
    case 'fee_required':
      return t('A retake fee is needed to unlock your retake')
    case 'no_access':
      return t('Your access to this course has ended')
    default:
      return t('Not open at the moment')
  }
}

/** Statuses where a retake is still to come, so its deadline matters. */
const BEFORE_RETAKE = new Set(['retake_available', 'waiting', 'fee_required'])

/**
 * "Retake by {day}" while a retake is still possible and has a deadline, otherwise null.
 * @param {{ status: string, retakeDeadline?: string | null }} e eligibility
 * @param {(iso: string) => string} formatDay
 * @returns {string | null}
 */
export function retakeDeadlineText(e, formatDay) {
  if (!e.retakeDeadline || !BEFORE_RETAKE.has(e.status)) return null
  return t('Retake by {day}', { day: formatDay(e.retakeDeadline) })
}
