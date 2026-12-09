import { t } from '@/i18n'
import { Link } from 'react-router-dom'
import { CalendarX2, Compass, LifeBuoy, RotateCcw } from 'lucide-react'
import { ErrorCodes, toApiError } from '@/api/errors'
import { ErrorState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { useStudentCourses } from './hooks'

/** Access errors (403) from the course and lesson endpoints that get their own message. */
const ACCESS_CODES = new Set([
  ErrorCodes.ACCESS_EXPIRED,
  ErrorCodes.ACCESS_REVOKED,
  ErrorCodes.NOT_ENROLLED,
])

/**
 * Shown instead of a course or lesson when the student's access has ended, was removed,
 * or never existed: says what happened and what they can do next (renew, ask support).
 * Other errors fall back to the usual error message with "Try again".
 * @param {object} props
 * @param {unknown} props.error
 * @param {string} props.courseId
 * @param {(iso: string) => string} props.formatDay
 * @param {string} props.title title for errors that are not about access
 * @param {() => void} [props.onRetry]
 */
export function CourseAccessError({ error, courseId, formatDay, title, onRetry }) {
  const apiError = toApiError(error)
  const courses = useStudentCourses()
  if (!ACCESS_CODES.has(apiError.code)) {
    return <ErrorState error={error} title={title} onRetry={onRetry} />
  }
  const course = courses.data?.data?.find((c) => c.courseId === courseId)
  const expiresAt = apiError.data?.expiresAt ?? course?.expiresAt

  let heading
  let text
  let action = null
  if (apiError.code === ErrorCodes.ACCESS_EXPIRED) {
    heading = t('Your access to this course has ended')
    text = expiresAt
      ? t(
          'Your access ended on {day}. Your progress is saved: renew your access to carry on where you left off.',
          {
            day: formatDay(expiresAt),
          },
        )
      : t('Your progress is saved: renew your access to carry on where you left off.')
    action = course?.slug && (
      <Button asChild>
        <Link to={`/explore/${course.slug}`}>
          <RotateCcw aria-hidden="true" /> {t('Renew access')}
        </Link>
      </Button>
    )
  } else if (apiError.code === ErrorCodes.ACCESS_REVOKED) {
    heading = t('Your access to this course was removed')
    text = t('If you think this is a mistake, contact support and we will look into it.')
    action = (
      <Button asChild>
        <Link to="/help/new">
          <LifeBuoy aria-hidden="true" /> {t('Contact support')}
        </Link>
      </Button>
    )
  } else {
    heading = t('You are not enrolled in this course')
    text = t('Buy the course or ask 3D Golf to enrol you to open it.')
    action = (
      <Button asChild>
        <Link to="/explore">
          <Compass aria-hidden="true" /> {t('Explore courses')}
        </Link>
      </Button>
    )
  }

  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <CalendarX2 className="size-8 text-warning" aria-hidden="true" />
      <p className="text-lg font-medium">{heading}</p>
      <p className="max-w-prose text-sm text-muted-foreground">{text}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {action}
        <Button asChild variant="outline">
          <Link to="/courses">{t('My courses')}</Link>
        </Button>
      </div>
    </div>
  )
}
