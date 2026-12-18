import { t } from '@/i18n'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Circle, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useCancelRenewal, useStartRenewal } from '@/features/student/hooks'
import { cn } from '@/lib/utils'

/** What a renewal option asks for. */
const optionText = (option) =>
  option.title || t('Complete “{course}” and pass its assessment', { course: option.course?.title ?? '' })

/**
 * Choose how to renew: one card per option, then start.
 * @param {{ certificate: any, open: boolean, onOpenChange: (open: boolean) => void }} props
 */
function RenewDialog({ certificate, open, onOpenChange }) {
  const renewal = certificate.renewal
  const current = renewal.current
  const [choice, setChoice] = useState(current?.optionId ?? renewal.options[0]?.id ?? '')
  const [error, setError] = useState('')
  const start = useStartRenewal()
  const chosen = renewal.options.find((o) => o.id === choice)

  const submit = async () => {
    setError('')
    try {
      const updated = await start.mutateAsync({ id: certificate.id, optionId: choice })
      onOpenChange(false)
      toast.success(
        updated.id !== certificate.id
          ? t('Your certificate has been renewed')
          : t('Renewal started. Complete the course to renew your certificate.'),
      )
    } catch (err) {
      const apiError = toApiError(err)
      if (!apiError.sessionEnded) setError(apiError.message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !start.isPending && onOpenChange(o)}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('Renew your certificate')}</DialogTitle>
          <DialogDescription>
            {t(
              'Choose how you want to renew it. When you have finished, you get a new certificate with a new expiry date.',
            )}
          </DialogDescription>
        </DialogHeader>
        <fieldset className="grid gap-3">
          <legend className="sr-only">{t('Renewal options')}</legend>
          {renewal.options.map((o) => (
            <label
              key={o.id}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
                choice === o.id && 'border-primary bg-primary/5',
              )}
            >
              <input
                type="radio"
                name="renewal-option"
                value={o.id}
                checked={choice === o.id}
                onChange={() => setChoice(o.id)}
                className="mt-1 size-4 accent-primary"
              />
              <span className="grid gap-1 text-sm">
                <span className="font-medium">{optionText(o)}</span>
                {o.title && <span className="text-muted-foreground">{o.course?.title}</span>}
                <span className="text-muted-foreground">
                  {o.freeAccess
                    ? t('Free for certificate holders')
                    : o.hasAccess
                      ? t('You already have access to this course')
                      : t('You need to buy this course')}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        {chosen?.sameCourse && (
          <p className="text-sm text-muted-foreground">
            {t(
              'You go through this course again: your lesson progress starts from the beginning and you take its assessment again.',
            )}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={start.isPending}>
            {t('Cancel')}
          </Button>
          <Button onClick={submit} disabled={!choice || start.isPending} aria-busy={start.isPending}>
            {start.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {current ? t('Switch to this option') : t('Start renewal')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The renewal in progress: what is done and where to continue. */
function CurrentRenewal({ certificate, onChange }) {
  const current = certificate.renewal.current
  const [stopping, setStopping] = useState(false)
  const cancel = useCancelRenewal()
  const course = current.course
  return (
    <div className="grid gap-3 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm">
      <div className="grid gap-0.5">
        <p className="font-medium">{t('Renewing this certificate')}</p>
        <p>{optionText(current)}</p>
      </div>
      {current.hasAccess ? (
        <ul className="grid gap-1" aria-label={t('What is left to do')}>
          <li className="flex items-center gap-2">
            {current.lessonsTotal > 0 && current.lessonsDone >= current.lessonsTotal ? (
              <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
            ) : (
              <Circle className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            )}
            {t('{done} of {total} lessons done', {
              done: current.lessonsDone,
              total: current.lessonsTotal,
            })}
          </li>
          {current.assessments.map((a) => (
            <li key={a.id} className="flex items-center gap-2">
              {a.passed ? (
                <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Circle className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              {a.passed ? t('Passed: {title}', { title: a.title }) : t('Pass: {title}', { title: a.title })}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">
          {t('You need access to “{course}” for this renewal.', { course: course?.title ?? '' })}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {course &&
          (current.hasAccess ? (
            <Button asChild size="sm">
              <Link to={`/courses/${course.id}`}>{t('Continue the course')}</Link>
            </Button>
          ) : (
            course.published && (
              <Button asChild size="sm">
                <Link to={`/explore/${course.slug}`}>{t('Get the course')}</Link>
              </Button>
            )
          ))}
        {certificate.renewal.options.length > 1 && (
          <Button size="sm" variant="outline" onClick={onChange}>
            {t('Choose another option')}
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => setStopping(true)}>
          {t('Stop renewing')}
        </Button>
      </div>
      <ConfirmDialog
        open={stopping}
        onOpenChange={setStopping}
        title={t('Stop renewing?')}
        description={t(
          'Your progress in the course stays as it is. You can start renewing again while renewal is open.',
        )}
        confirmLabel={t('Stop renewing')}
        pending={cancel.isPending}
        onConfirm={async () => {
          try {
            await cancel.mutateAsync({ id: certificate.id })
          } catch (err) {
            const apiError = toApiError(err)
            if (!apiError.sessionEnded) toast.error(apiError.message)
          }
        }}
      />
    </div>
  )
}

/**
 * Renewal of an expiring certificate: when it opens, the options, or the renewal in
 * progress. Nothing when the course offers no renewal options (see RenewalRequest).
 * @param {{ certificate: any, formatDay: (iso: string) => string }} props
 */
export function CertificateRenewal({ certificate, formatDay }) {
  const [choosing, setChoosing] = useState(false)
  const renewal = certificate.renewal
  if (!renewal) return null

  let body
  if (renewal.current) {
    body = <CurrentRenewal certificate={certificate} onChange={() => setChoosing(true)} />
  } else if (renewal.state === 'open') {
    body = (
      <div className="grid gap-2">
        <p className="text-sm">
          {renewal.closesAt
            ? t('You can renew this certificate until {day}.', { day: formatDay(renewal.closesAt) })
            : t('You can renew this certificate now.')}
        </p>
        <Button variant="outline" className="w-full sm:w-fit" onClick={() => setChoosing(true)}>
          <RefreshCw aria-hidden="true" /> {t('Renew certificate')}
        </Button>
      </div>
    )
  } else if (renewal.state === 'not_yet') {
    body = (
      <p className="text-sm text-muted-foreground">
        {t('Renewal opens on {day}.', { day: formatDay(renewal.opensAt) })}
      </p>
    )
  } else {
    body = (
      <p className="text-sm text-muted-foreground">
        {t('The time to renew this certificate has passed. Please contact support.')}
      </p>
    )
  }

  return (
    <>
      {body}
      {choosing && renewal.options.length > 0 && (
        <RenewDialog certificate={certificate} open onOpenChange={setChoosing} />
      )}
    </>
  )
}
