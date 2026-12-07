import { t, tn } from '@/i18n'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ClipboardCheck, Loader2 } from 'lucide-react'
import { toApiError } from '@/api/errors'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/states'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatMoney } from '@/lib/content'
import { DATE_ONLY, DATE_TIME, formatDate } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { useStartAttempt, useStudentAssessment, useStudentMe } from './hooks'
import { assessmentAction, ATTEMPT_STATUS } from './learn'
import { Markdown } from './Markdown'
import { attemptsLeftText, eligibilityForStudent } from './remaining'
import { BackLink, StudentShell } from './StudentShell'

/** @param {{ label: string, children: import('react').ReactNode }} props */
function Fact({ label, children }) {
  return (
    <div className="grid gap-0.5 rounded-lg bg-muted/50 p-3">
      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  )
}

/** One past attempt with its result, or why the result isn't shown. */
function AttemptRow({ attempt, courseId, formatWhen }) {
  const r = attempt.result
  return (
    <li>
      <Link
        to={`/attempts/${attempt.id}?course=${courseId}`}
        className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2.5 hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
      >
        <span className="grid gap-0.5">
          <span className="font-medium">
            {t('Attempt {attemptNumber}', { attemptNumber: attempt.attemptNumber })}
            {attempt.isRetake && (
              <span className="font-normal text-muted-foreground"> {t('(retake)')}</span>
            )}
          </span>
          <span className="text-xs text-muted-foreground">
            {attempt.submittedAt
              ? t('Submitted {when}', { when: formatWhen(attempt.submittedAt) })
              : t('Started {when}', { when: formatWhen(attempt.startedAt) })}
            {attempt.timedOut && t(' · time ran out')}
          </span>
        </span>
        <span className="text-sm">
          {r ? (
            <span className={cn('font-medium', r.passed ? 'text-success' : 'text-destructive')}>
              {r.passed ? t('Passed') : t('Not passed')} · {Number(r.scorePercent)}%
            </span>
          ) : (
            <span className="text-muted-foreground">
              {attempt.status === 'graded'
                ? t('Result not released yet')
                : ATTEMPT_STATUS[attempt.status]}
            </span>
          )}
        </span>
      </Link>
    </li>
  )
}

/** `/courses/:courseId/assessments/:assessmentId`: rules, status and attempts. */
export function StudentAssessmentPage() {
  const { courseId, assessmentId } = useParams()
  const navigate = useNavigate()
  const me = useStudentMe()
  const query = useStudentAssessment(courseId, assessmentId)
  const start = useStartAttempt(courseId, assessmentId)
  const [confirming, setConfirming] = useState(false)
  const [startError, setStartError] = useState(/** @type {string | null} */ (null))
  const timeZone =
    me.data?.preferences?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
  const formatWhen = (iso) => formatDate(iso, timeZone, DATE_TIME)
  const formatDay = (iso) => formatDate(iso, timeZone, DATE_ONLY)
  const coursePath = `/courses/${courseId}`

  if (query.isPending) {
    return (
      <StudentShell>
        <div className="grid gap-4" aria-busy="true" aria-label={t('Loading assessment')}>
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </StudentShell>
    )
  }
  if (query.isError) {
    return (
      <StudentShell errors={[query.error]}>
        <BackLink to={coursePath}>{t('Course outline')}</BackLink>
        <ErrorState
          error={query.error}
          title={t('Could not load the assessment')}
          onRetry={() => query.refetch()}
        />
      </StudentShell>
    )
  }

  const a = query.data
  const e = a.eligibility
  const action = assessmentAction(e)
  const resuming = e.status === 'in_progress'
  const fee = e.retakeFee ?? a.retake.fee

  const begin = async () => {
    setStartError(null)
    try {
      const attempt = await start.mutateAsync()
      navigate(`/attempts/${attempt.id}?course=${courseId}`)
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.status === 401) return
      setStartError(apiError.message)
      query.refetch()
      throw error
    }
  }

  return (
    <StudentShell errors={[start.error]}>
      <BackLink to={coursePath}>{t('Course outline')}</BackLink>
      <header className="grid gap-2">
        <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold wrap-anywhere">
          <ClipboardCheck className="size-6 text-primary" aria-hidden="true" />
          {a.title}
          <Badge variant="outline" className="font-normal">
            {a.isRequired ? t('Required') : t('Optional')}
          </Badge>
        </h1>
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Fact label={t('Questions')}>{a.questionCount}</Fact>
        <Fact label={t('Pass mark')}>{a.passingScore}%</Fact>
        <Fact label={t('Time limit')}>
          {a.timeLimitMinutes ? t('{minutes} min', { minutes: a.timeLimitMinutes }) : t('None')}
        </Fact>
        <Fact label={t('Attempts')}>
          {a.maxAttempts
            ? t('{used} of {max} used', { used: e.attemptsUsed, max: a.maxAttempts })
            : t('{used} of unlimited used', { used: e.attemptsUsed })}
        </Fact>
      </dl>

      {a.instructions && (
        <section className="rounded-xl border bg-card p-4 sm:p-5" aria-labelledby="instructions">
          <h2 id="instructions" className="mb-2 text-base font-semibold">
            {t('Instructions')}
          </h2>
          <Markdown>{a.instructions}</Markdown>
        </section>
      )}

      <section className="grid gap-3 rounded-xl border bg-card p-4 sm:p-5" aria-labelledby="status">
        <h2 id="status" className="text-base font-semibold">
          {t('Your status')}
        </h2>
        <p className={cn(e.status === 'passed' && 'font-medium text-success')} role="status">
          {eligibilityForStudent(e, formatDay)}
          {a.bestResult &&
            t(' · best score {scorePercent}%', { scorePercent: Number(a.bestResult.scorePercent) })}
        </p>
        {e.status !== 'passed' && (
          <p className="text-sm text-muted-foreground">{attemptsLeftText(e)}</p>
        )}
        {e.status === 'fee_required' && fee && (
          <Alert>
            <AlertDescription>
              {t(
                'A retake costs {money}. Pay the 3D Golf team (for example by bank transfer); once they record your payment, you can start one retake.',
                { money: formatMoney(fee.amountMinor, fee.currency) },
              )}
            </AlertDescription>
          </Alert>
        )}
        {e.feePaid && e.status === 'retake_available' && (
          <p className="text-sm text-success">{t('Your retake fee has been received.')}</p>
        )}
        {startError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{startError}</AlertDescription>
          </Alert>
        )}
        {action && (
          <div className="grid gap-2">
            <Button
              className="w-full sm:w-fit"
              disabled={start.isPending}
              onClick={() =>
                resuming || !a.timeLimitMinutes ? begin().catch(() => {}) : setConfirming(true)
              }
            >
              {start.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {action.label}
            </Button>
            {!resuming && (
              <p className="text-sm text-muted-foreground">
                {a.timeLimitMinutes
                  ? t(
                      'You’ll have {timeLimitMinutes} minutes. The timer keeps running if you leave the page.',
                      { timeLimitMinutes: a.timeLimitMinutes },
                    )
                  : t('There is no time limit. Your answers are saved as you go.')}
              </p>
            )}
          </div>
        )}
      </section>

      {a.attempts.length > 0 && (
        <section className="grid gap-2" aria-labelledby="attempts">
          <h2 id="attempts" className="text-base font-semibold">
            {t('Your attempts')}
          </h2>
          <ul className="divide-y overflow-hidden rounded-lg border bg-card">
            {[...a.attempts]
              .sort((x, y) => y.attemptNumber - x.attemptNumber)
              .map((t) => (
                <AttemptRow key={t.id} attempt={t} courseId={courseId} formatWhen={formatWhen} />
              ))}
          </ul>
          {a.bestResult && (
            <p className="text-xs text-muted-foreground">
              {t('Scores are shown as percentages of the points available.')}
            </p>
          )}
        </section>
      )}

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('Start “{title}”?', { title: a.title })}
        description={
          <>
            <span>
              {tn(
                a.questionCount,
                'You’ll have {minutes} minutes for {count} question.',
                'You’ll have {minutes} minutes for {count} questions.',
                { minutes: a.timeLimitMinutes },
              )}{' '}
              {t(
                'The timer starts now and keeps running even if you close the page; your answers are submitted when time runs out.',
              )}
            </span>
            {e.status === 'retake_available' && (
              <span>
                {e.attemptsAllowed
                  ? t('This uses attempt {number} of {max}.', {
                      number: e.attemptsUsed + 1,
                      max: e.attemptsAllowed,
                    })
                  : t('This uses attempt {number}.', { number: e.attemptsUsed + 1 })}
              </span>
            )}
          </>
        }
        confirmLabel={action?.label ?? t('Start')}
        pending={start.isPending}
        onConfirm={begin}
      />
    </StudentShell>
  )
}
