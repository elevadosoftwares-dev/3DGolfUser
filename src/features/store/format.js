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
