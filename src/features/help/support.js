/**
 * Help request labels and helpers.
 * @module features/help/support
 */
import { choices, labels, t } from '@/i18n'

/** Topics, in the order students see them. */
export const CATEGORY_CHOICES = choices([
  { value: 'course', label: 'A course or lesson' },
  { value: 'assessment', label: 'An assessment or result' },
  { value: 'certificate', label: 'A certificate' },
  { value: 'payment', label: 'A payment or order' },
  { value: 'technical', label: 'Something isn’t working' },
  { value: 'account', label: 'My account or login' },
  { value: 'data_request', label: 'My personal data' },
  { value: 'other', label: 'Something else' },
])

export const DATA_REQUEST_CHOICES = choices([
  { value: 'export', label: 'Send me a copy of my data' },
  { value: 'correction', label: 'Correct my details' },
  { value: 'deletion', label: 'Delete my account and personal data' },
])

/** Topics where it helps to say which course. */
export const COURSE_TOPICS = new Set([
  'course',
  'assessment',
  'certificate',
  'payment',
  'technical',
])

export const STATUS_LABEL = labels({
  open: 'Waiting for our reply',
  answered: 'We replied',
  resolved: 'Resolved',
})

/** "A certificate" style label of a request's topic. */
export function topicLabel(request) {
  if (request.category === 'data_request' && request.dataRequest) {
    return DATA_REQUEST_CHOICES.find((c) => c.value === request.dataRequest)?.label ?? ''
  }
  return CATEGORY_CHOICES.find((c) => c.value === request.category)?.label ?? ''
}

/** "within 2 days" / "within 6 hours". */
export function responseTimeText(hours) {
  if (!hours) return ''
  if (hours % 24 === 0) {
    const days = hours / 24
    return days === 1 ? t('within 1 day') : t('within {count} days', { count: days })
  }
  return hours === 1 ? t('within 1 hour') : t('within {count} hours', { count: hours })
}

/**
 * Starting values for a new request from the address (`?topic=data_request&data=deletion`).
 * @param {URLSearchParams} params
 */
export function draftFromParams(params) {
  const topic = params.get('topic')
  const data = params.get('data')
  const course = params.get('course')
  const category = CATEGORY_CHOICES.some((c) => c.value === topic) ? topic : ''
  const dataRequest =
    category === 'data_request' && DATA_REQUEST_CHOICES.some((c) => c.value === data) ? data : ''
  // A short subject can be prefilled from a link (e.g. "Refund for order ORD-1042").
  const subject = (params.get('subject') ?? '').trim().slice(0, 200)
  return { category, dataRequest, courseId: course ?? '', subject, message: '' }
}
