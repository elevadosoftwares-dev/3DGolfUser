/**
 * Helpers for the student course player and assessment pages. Pure, so they are unit tested.
 * @module features/student/learn
 */

import { labels, t, tn } from '@/i18n'

/**
 * Seconds as a clock: `14:05`, or `1:02:03` from an hour up.
 * @param {number} seconds
 */
export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

/**
 * Time left in words for screen readers and the timer label: "14 minutes left".
 * @param {number} seconds
 */
export function timeLeftText(seconds) {
  if (seconds <= 0) return t('Time is up')
  if (seconds < 60) return t('{count} seconds left', { count: Math.ceil(seconds) })
  const minutes = Math.ceil(seconds / 60)
  return minutes === 1 ? t('1 minute left') : t('{minutes} minutes left', { minutes: minutes })
}

/**
 * The button an assessment shows for its eligibility, or null when it can't be started.
 * @param {{ status: string, canStart: boolean } | null | undefined} e
 * @returns {{ label: string } | null}
 */
export function assessmentAction(e) {
  if (!e) return null
  if (e.status === 'in_progress') return { label: t('Continue attempt') }
  if (!e.canStart) return null
  if (e.status === 'retake_available') return { label: t('Retake') }
  return { label: t('Start') }
}

/**
 * Places each assessment after its module; ones without a known module go at the end.
 * @template {{ moduleId: string | null }} A
 * @param {{ id: string }[]} modules
 * @param {A[]} assessments
 * @returns {{ byModule: Map<string, A[]>, end: A[] }}
 */
export function placeAssessments(modules, assessments) {
  const ids = new Set(modules.map((m) => m.id))
  const byModule = new Map()
  const end = []
  for (const a of assessments) {
    if (a.moduleId && ids.has(a.moduleId)) {
      if (!byModule.has(a.moduleId)) byModule.set(a.moduleId, [])
      byModule.get(a.moduleId).push(a)
    } else end.push(a)
  }
  return { byModule, end }
}

/**
 * Whether a question has an answer worth sending.
 * @param {{ optionIds?: string[], text?: string | null, files?: object[] } | null | undefined} answer
 * @param {{ type?: string }} [question]
 */
export function isAnswered(answer, question) {
  if (!answer) return false
  // Evidence questions count once a photo or video is uploaded (a note alone scores 0).
  if (question?.type === 'upload') return (answer.files?.length ?? 0) > 0
  return (answer.optionIds?.length ?? 0) > 0 || Boolean(answer.text?.trim())
}

/**
 * Whether a watched position should be saved: every `step` seconds of change, or at the end.
 * @param {number} position seconds watched now
 * @param {number | null} lastSaved last position sent, null if none yet
 * @param {number} duration video length in seconds
 * @param {number} [step]
 */
export function shouldSavePosition(position, lastSaved, duration, step = 15) {
  if (!Number.isFinite(position) || !Number.isFinite(duration) || duration <= 0) return false
  if (lastSaved === null) return position >= 1
  if (duration - position < 1 && Math.abs(position - lastSaved) >= 1) return true
  return Math.abs(position - lastSaved) >= step
}

/**
 * Which caption track a lesson video should turn on, following the student's "Show captions"
 * setting: none when it is off; otherwise the track in the student's language, else the
 * lesson's language, else the first one.
 * @param {{ languageCode: string }[]} captions tracks of the lesson
 * @param {boolean} enabled the student's captions setting
 * @param {(string | null | undefined)[]} languages preferred languages, best first
 * @returns {string | null} language code of the track to show
 */
export function defaultCaption(captions, enabled, languages) {
  if (!enabled || !captions?.length) return null
  for (const code of languages) {
    const match = code && captions.find((c) => c.languageCode === code)
    if (match) return match.languageCode
  }
  return captions[0].languageCode
}

/**
 * Score line of a result: "64% · 7 of 11 points".
 * @param {{ scorePercent: number, scorePoints: number, maxPoints: number }} r
 */
export function scoreText(r) {
  const percent = Number.isInteger(r.scorePercent) ? r.scorePercent : r.scorePercent.toFixed(1)
  return tn(
    r.maxPoints,
    '{percent}% · {scorePoints} of {count} point',
    '{percent}% · {scorePoints} of {count} points',
    { percent, scorePoints: r.scorePoints },
  )
}

/** @type {Record<string, string>} */
export const ATTEMPT_STATUS = labels({
  in_progress: 'In progress',
  pending_review: 'Being marked',
  graded: 'Marked',
})

/** Video attributes that hide the browser's download, picture-in-picture and cast options. */
export const PROTECTED_VIDEO = {
  controlsList: 'nodownload noremoteplayback',
  disablePictureInPicture: true,
  disableRemotePlayback: true,
  onContextMenu: (/** @type {Event} */ e) => e.preventDefault(),
}

/**
 * Milliseconds until a lesson's media link should be renewed: two minutes before it
 * expires (never negative). Null when the link has no expiry.
 * @param {string | null | undefined} expiresAt ISO time
 * @param {number} [now] ms since epoch
 */
export function linkRenewDelay(expiresAt, now = Date.now()) {
  if (!expiresAt) return null
  const at = Date.parse(expiresAt)
  if (Number.isNaN(at)) return null
  return Math.max(0, at - 2 * 60_000 - now)
}

/** Corners the watermark moves between, so it can't simply be cropped out. */
export const WATERMARK_SPOTS = [
  'top-3 left-3',
  'top-3 right-14',
  'bottom-16 right-3',
  'bottom-16 left-3',
  'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
]
