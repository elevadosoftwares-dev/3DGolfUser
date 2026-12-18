import { t, tn } from '@/i18n'
import { Link } from 'react-router-dom'
import { Award, CalendarClock, ClipboardCheck, PlayCircle, RotateCcw } from 'lucide-react'
import { EnrolmentStatusBadge, ProgressBar } from '@/components/enrolmentBadges'
import { EmptyState, ErrorState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DATE_ONLY, formatDate } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { useCourseAssessments, useMyCertificates, useStudentCourses, useStudentMe } from './hooks'
import {
  accessSummary,
  assessmentsSummary,
  attemptsLeftText,
  eligibilityForStudent,
  lessonsSummary,
  retakeDeadlineText,
} from './remaining'
import { CertificateDownloadButton, RenewalRequest, VerifyLink } from './StudentCertificate'
import { StudentShell } from './StudentShell'

/** One "what's left" figure on a course card. */
function Figure({ icon: Icon, label, value, detail, tone, children }) {
  return (
    <div className="grid min-w-0 content-start gap-1 rounded-lg bg-muted/50 p-3">
      <dt className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        <Icon className="size-3.5" aria-hidden="true" />
        {label}
      </dt>
      <dd className="grid gap-1">
        <span
          className={cn(
            'text-lg font-semibold',
            tone === 'warn' && 'text-warning',
            tone === 'bad' && 'text-destructive',
            tone === 'good' && 'text-success',
          )}
        >
          {value}
        </span>
        <span className="text-sm text-muted-foreground">{detail}</span>
        {children}
      </dd>
    </div>
  )
}

/** The certificate earned in a course, on its card. */
function CertificateRow({ certificate, formatDay }) {
  const text = {
    active: certificate.expiresAt
      ? t('valid until {day}', { day: formatDay(certificate.expiresAt) })
      : t('valid'),
    expired: `expired ${formatDay(certificate.expiresAt)}`,
    revoked: 'revoked',
  }[certificate.status]
  return (
    <div className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="grid min-w-0 gap-0.5 text-sm">
        <span className="flex items-center gap-2 font-medium">
          <Award className="size-4 shrink-0 text-primary" aria-hidden="true" />
          {t('Certificate')} <span className="font-mono">{certificate.number}</span>
        </span>
        <span
          className={cn(
            'text-muted-foreground',
            certificate.status === 'revoked' && 'text-destructive',
          )}
        >
          {t('Awarded {day} · {text}', { day: formatDay(certificate.awardedAt), text: text })}
        </span>
        {certificate.status !== 'revoked' && <VerifyLink certificate={certificate} />}
      </div>
      <div className="grid gap-2">
        {certificate.canDownload && <CertificateDownloadButton certificate={certificate} />}
        <RenewalRequest certificate={certificate} formatDay={formatDay} />
        {certificate.renewal &&
          (certificate.renewal.current || certificate.renewal.state === 'open') && (
            <Button asChild variant="outline" className="w-full sm:w-fit">
              <Link to="/certificates">
                {certificate.renewal.current ? t('View renewal') : t('Renew certificate')}
              </Link>
            </Button>
          )}
      </div>
    </div>
  )
}

/** @param {{ course: object, certificate?: object, formatDay: (iso: string) => string }} props */
function CourseCard({ course, certificate, formatDay }) {
  const assessments = useCourseAssessments(course.courseId)
  const access = accessSummary(course, formatDay)
  const lessons = lessonsSummary(course.progress)
  const list = assessments.data?.data ?? []
  const tests = assessments.isSuccess ? assessmentsSummary(list) : null
  const titleId = `course-${course.courseId}`
  const coursePath = `/courses/${course.courseId}`
  const canStudy = course.status === 'active'
  const started = course.progress.completedLessons > 0 || Boolean(course.lastAccessedAt)

  return (
    <article aria-labelledby={titleId} className="grid gap-4 rounded-xl border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid min-w-0 gap-1">
          <h2 id={titleId} className="text-lg font-semibold wrap-anywhere">
            {course.title}
          </h2>
          {course.summary && (
            <p className="line-clamp-2 text-sm text-muted-foreground">{course.summary}</p>
          )}
        </div>
        <EnrolmentStatusBadge status={course.status} completed={Boolean(course.completedAt)} />
      </header>

      <dl className="grid gap-3 sm:grid-cols-3">
        <Figure
          icon={CalendarClock}
          label={t('Access')}
          value={access.value}
          detail={access.detail}
          tone={access.ended ? 'bad' : access.soon ? 'warn' : undefined}
        />
        <Figure
          icon={PlayCircle}
          label={t('Lessons')}
          value={lessons.value}
          detail={lessons.detail}
          tone={lessons.left === 0 ? 'good' : undefined}
        >
          <ProgressBar progress={course.progress} className="mt-1" />
        </Figure>
        <Figure
          icon={ClipboardCheck}
          label={t('Assessments')}
          value={tests ? tests.value : assessments.isError ? '–' : '…'}
          detail={tests ? tests.detail : assessments.isError ? t('Could not load') : t('Loading')}
          tone={tests && tests.left === 0 && list.some((a) => a.isRequired) ? 'good' : undefined}
        />
      </dl>

      {list.length > 0 && (
        <ul
          className="grid gap-2"
          aria-label={t('Assessments in {title}', { title: course.title })}
        >
          {list.map((a) => {
            const passed = a.eligibility.status === 'passed'
            return (
              <li
                key={a.id}
                className="grid gap-1 rounded-lg border p-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-3"
              >
                <div className="grid min-w-0 gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`${coursePath}/assessments/${a.id}`}
                      className="touch-target font-medium text-primary wrap-anywhere underline-offset-4 hover:underline"
                    >
                      {a.title}
                    </Link>
                    <Badge variant="outline" className="font-normal">
                      {a.isRequired ? t('Required') : t('Optional')}
                    </Badge>
                  </span>
                  <span className={cn('text-muted-foreground', passed && 'text-success')}>
                    {eligibilityForStudent(a.eligibility, formatDay)}
                    {retakeDeadlineText(a.eligibility, formatDay) &&
                      ` · ${retakeDeadlineText(a.eligibility, formatDay)}`}
                    {a.bestResult &&
                      t(' · best score {scorePercent}%', {
                        scorePercent: a.bestResult.scorePercent,
                      })}
                  </span>
                </div>
                {!passed && (
                  <span className="text-muted-foreground sm:text-right">
                    {attemptsLeftText(a.eligibility)}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {certificate && <CertificateRow certificate={certificate} formatDay={formatDay} />}

      <div className="flex flex-wrap gap-2">
        {canStudy ? (
          <Button asChild>
            <Link to={coursePath}>
              <PlayCircle aria-hidden="true" />
              {lessons.left === 0
                ? t('Open course')
                : started
                  ? t('Continue course')
                  : t('Start course')}
              <span className="sr-only">: {course.title}</span>
            </Link>
          </Button>
        ) : (
          <>
            <p className="w-full text-sm text-muted-foreground">
              {t(
                'Your access has ended. Your progress is saved: renew your access to carry on where you left off.',
              )}
            </p>
            {course.slug && (
              <Button asChild>
                <Link to={`/explore/${course.slug}`}>
                  <RotateCcw aria-hidden="true" />
                  {t('Renew access')}
                  <span className="sr-only">: {course.title}</span>
                </Link>
              </Button>
            )}
          </>
        )}
      </div>
    </article>
  )
}

/** `/courses`: the logged-in student's courses and what they have left on each. */
export function StudentCoursesPage() {
  const me = useStudentMe()
  const courses = useStudentCourses()
  const certificates = useMyCertificates()
  const certificateFor = (courseId) => certificates.data?.data.find((k) => k.course.id === courseId)
  const timeZone =
    me.data?.preferences?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
  const formatDay = (iso) => formatDate(iso, timeZone, DATE_ONLY)
  const list = courses.data?.data ?? []
  const active = list.filter((c) => c.status === 'active').length

  return (
    <StudentShell errors={[courses.error]}>
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {me.data ? `Hi ${me.data.firstName}, here are your courses` : t('My courses')}
        </h1>
        {courses.isSuccess && list.length > 0 && (
          <p className="text-muted-foreground">
            {tn(list.length, '{count} course', '{count} courses')}{' '}
            {t('· {active} with access now', { active: active })}
          </p>
        )}
      </div>

      {courses.isPending ? (
        <div className="grid gap-4" aria-busy="true" aria-label={t('Loading courses')}>
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : courses.isError ? (
        <ErrorState
          error={courses.error}
          onRetry={() => courses.refetch()}
          title={t('Could not load your courses')}
        />
      ) : list.length === 0 ? (
        <div className="rounded-xl border bg-card">
          <EmptyState
            title={t('You’re not enrolled in any courses yet')}
            description={t('Courses you buy or are given access to appear here.')}
          >
            <Button asChild className="mt-2">
              <Link to="/explore">{t('Explore courses')}</Link>
            </Button>
          </EmptyState>
        </div>
      ) : (
        list.map((c) => (
          <CourseCard
            key={c.enrolmentId}
            course={c}
            certificate={certificateFor(c.courseId)}
            formatDay={formatDay}
          />
        ))
      )}
    </StudentShell>
  )
}
