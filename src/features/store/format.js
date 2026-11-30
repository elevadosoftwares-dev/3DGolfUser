// Text for course lengths and access periods.

/** "4 h 30 min" / "45 min". */
export function formatDuration(minutes) {
  if (!minutes) return null
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}

/** "1 year", "6 months", "90 days" or "Lifetime". */
export function formatAccess(days) {
  if (!days) return 'Lifetime access'
  if (days % 365 === 0) return `${days / 365} year${days === 365 ? '' : 's'} of access`
  if (days % 30 === 0) return `${days / 30} month${days === 30 ? '' : 's'} of access`
  return `${days} days of access`
}
