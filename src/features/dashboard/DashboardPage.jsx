import { t } from '@/i18n'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  CircleHelp,
  Lock,
  PlayCircle,
  Settings,
} from 'lucide-react'
import { useMe, useTimeZone } from '@/auth/authContext'
import { EnrolmentStatusBadge, ProgressBar } from '@/components/enrolmentBadges'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useMyCertificates, useStudentCourses } from '@/features/student/hooks'
import { accessSummary } from '@/features/student/remaining'
import { DATE_ONLY, formatDate } from '@/lib/dates'
import { cn } from '@/lib/utils'

/** A headline number. */
function Stat({ icon: Icon, label, value, to }) {
  return (
    <Link
      to={to}
      className="group grid gap-1 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </span>
      <span className="font-heading text-3xl font-semibold tabular-nums">{value}</span>
    </Link>
  )
}

/** The course the student was last in, with a direct link back to their lesson. */
function ContinueCard({ course, formatDay }) {
  const lessonPath = course.lastLessonId
    ? `/courses/${course.courseId}/lessons/${course.lastLessonId}`
    : `/courses/${course.courseId}`
  const started = course.progress.completedLessons > 0 || Boolean(course.lastAccessedAt)
  const access = accessSummary(course, formatDay)
  return (
    <section
      aria-labelledby="continue-title"
      className="grid gap-4 overflow-hidden rounded-xl border border-t-4 border-t-primary bg-card sm:grid-cols-[minmax(0,14rem)_1fr]"
    >
      {course.coverImage?.url ? (
        <img
          src={course.coverImage.url}
          alt=""
          className="aspect-video h-full w-full object-cover sm:aspect-auto"
        />
      ) : (
        <div className="hidden items-center justify-center bg-sidebar sm:flex" aria-hidden="true">
          <PlayCircle className="size-12 text-sidebar-primary" />
        </div>
      )}
      <div className="grid gap-3 p-4 sm:p-5 sm:pl-0">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {started ? t('Continue learning') : t('Start learning')}
        </p>
        <h2 id="continue-title" className="text-xl font-semibold wrap-anywhere">
          {course.title}
        </h2>
        <ProgressBar progress={course.progress} showCount />
        <p className="text-sm text-muted-foreground">
          {access.value} · {access.detail}
        </p>
        <Button asChild className="w-full sm:w-fit">
          <Link to={lessonPath}>
            <PlayCircle aria-hidden="true" />
            {started ? t('Resume where you left off') : t('Start the course')}
          </Link>
        </Button>
      </div>
    </section>
  )
}

/** One row of the course list. Expired courses are shown locked. */
function CourseRow({ course }) {
  const locked = course.status !== 'active'
  return (
    <li>
      <Link
        to={`/courses/${course.courseId}`}
        aria-disabled={locked}
        onClick={(e) => locked && e.preventDefault()}
        className={cn(
          'grid gap-2 rounded-lg border p-3 transition-colors sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-center sm:gap-4',
          locked ? 'cursor-default opacity-75' : 'hover:bg-muted/50',
        )}
      >
        <span className="flex min-w-0 items-center gap-2 font-medium">
          {locked ? (
            <Lock className="size-4 shrink-0 text-muted-foreground" aria-label={t('Locked')} />
          ) : course.completedAt ? (
            <CheckCircle2 className="size-4 shrink-0 text-success" aria-label={t('Completed')} />
          ) : (
            <BookOpen className="size-4 shrink-0 text-primary" aria-hidden="true" />
          )}
          <span className="truncate">{course.title}</span>
        </span>
        <ProgressBar progress={course.progress} />
        <EnrolmentStatusBadge status={course.status} completed={Boolean(course.completedAt)} />
      </Link>
    </li>
  )
}

/** `/`: the student's overview. */
export function DashboardPage() {
  const me = useMe()
  const timeZone = useTimeZone()
  const formatDay = (iso) => formatDate(iso, timeZone, DATE_ONLY)
  const courses = useStudentCourses()
  const certificates = useMyCertificates()

  const list = courses.data?.data ?? []
  const active = list.filter((c) => c.status === 'active')
  const completed = list.filter((c) => c.completedAt).length
  const earned = (certificates.data?.data ?? []).filter((k) => k.status !== 'revoked')
  // The course list is ordered by last access, so the first unfinished active one is "current".
  const current = active.find((c) => !c.completedAt) ?? active[0]

  return (
    <>
      <PageHeader
        title={me ? t('Welcome back, {firstName}', { firstName: me.firstName }) : t('Welcome')}
        description={t('Pick up where you left off and track your certification progress.')}
        actions={
          <Button asChild variant="outline">
            <Link to="/explore">{t('Explore courses')}</Link>
          </Button>
        }
      />

      {courses.isPending ? (
        <div className="grid gap-4" aria-busy="true" aria-label={t('Loading your dashboard')}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-48" />
        </div>
      ) : courses.isError ? (
        <ErrorState
          error={courses.error}
          onRetry={() => courses.refetch()}
          title={t('Could not load your dashboard')}
        />
      ) : (
        <div className="grid gap-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat icon={BookOpen} label={t('Enrolled courses')} value={list.length} to="/courses" />
            <Stat icon={CheckCircle2} label={t('Completed')} value={completed} to="/courses" />
            <Stat
              icon={Award}
              label={t('Certificates')}
              value={certificates.isSuccess ? earned.length : '–'}
              to="/certificates"
            />
          </div>

          {current && <ContinueCard course={current} formatDay={formatDay} />}

          <section aria-labelledby="courses-title" className="grid gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="courses-title" className="text-lg font-semibold">
                {t('My courses')}
              </h2>
              {list.length > 0 && (
                <Link
                  to="/courses"
                  className="touch-target inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
                >
                  {t('Details')} <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>
            {list.length === 0 ? (
              <div className="rounded-xl border bg-card">
                <EmptyState
                  title={t('You’re not enrolled in any courses yet')}
                  description={t('Browse the catalogue and start with a free preview lesson.')}
                >
                  <Button asChild className="mt-2">
                    <Link to="/explore">{t('Explore courses')}</Link>
                  </Button>
                </EmptyState>
              </div>
            ) : (
              <ul className="grid gap-2">
                {list.map((c) => (
                  <CourseRow key={c.enrolmentId} course={c} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="shortcuts-title" className="grid gap-3">
            <h2 id="shortcuts-title" className="sr-only">
              {t('Shortcuts')}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <Button asChild variant="outline" className="justify-start">
                <Link to="/certificates">
                  <Award aria-hidden="true" /> {t('My certificates')}
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link to="/account">
                  <Settings aria-hidden="true" /> {t('Profile & settings')}
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link to="/help">
                  <CircleHelp aria-hidden="true" /> {t('Help & support')}
                </Link>
              </Button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
