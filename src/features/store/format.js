// Text for course lengths and access periods.
import { t, tn } from '@/i18n'

/** "4 h 30 min" / "45 min". */
export function formatDuration(minutes) {
  if (!minutes) return null
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return t('{minutes} min', { minutes: m })
  return m ? t('{hours} h {minutes} min', { hours: h, minutes: m }) : t('{hours} h', { hours: h })
}

/** "1 year", "6 months", "90 days" or "Lifetime". */
export function formatAccess(days) {
  if (!days) return t('Lifetime access')
  if (days % 365 === 0) return tn(days / 365, '{count} year of access', '{count} years of access')
  if (days % 30 === 0) return tn(days / 30, '{count} month of access', '{count} months of access')
  return t('{count} days of access', { count: days })
}

/**
 * Where an order line leads: the course, or for a retake fee the assessment it unlocks.
 * @param {{ purpose?: string, courseId: string, assessmentId?: string | null }} item
 */
export const orderItemPath = (item) =>
  item.purpose === 'retake_fee' && item.assessmentId
    ? `/courses/${item.courseId}/assessments/${item.assessmentId}`
    : `/courses/${item.courseId}`

/**
 * Whether an order only pays retake fees (no course is bought).
 * @param {{ items: { purpose?: string }[] }} order
 */
export const isRetakeFeeOrder = (order) =>
  order.items.length > 0 && order.items.every((i) => i.purpose === 'retake_fee')
