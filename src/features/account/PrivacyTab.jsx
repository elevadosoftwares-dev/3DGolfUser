import { t } from '@/i18n'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, AlertTriangle, Download, Loader2, PencilLine, UserX } from 'lucide-react'
import { useState } from 'react'
import { downloadMyData } from '@/api/endpoints/support'
import { filenameFromDisposition, saveBlob } from '@/lib/download'
import { toast } from 'sonner'
import { getConsents, recordConsent } from '@/api/endpoints/me'
import { toApiError } from '@/api/errors'
import { useTimeZone } from '@/auth/authContext'
import { ErrorState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { DATE_ONLY, formatDate } from '@/lib/dates'

const CONSENTS_KEY = ['me', 'consents']

/** The latest decision of each type (the API lists the history, newest last or first). */
function latestByType(consents) {
  const latest = {}
  for (const c of consents) {
    const prev = latest[c.type]
    if (!prev || new Date(c.updatedAt) > new Date(prev.updatedAt)) latest[c.type] = c
  }
  return latest
}

/**
 * One required policy: accepted version, or a button to accept the current one.
 * @param {{ type: 'terms' | 'privacy_policy', slug: string, label: string, current: string, record: any, onAccept: () => void, pending: boolean, formatDay: (iso: string) => string }} props
 */
function PolicyRow({ slug, label, current, record, onAccept, pending, formatDay }) {
  const upToDate = record?.granted && record.version === current
  return (
    <div className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="grid gap-0.5 text-sm">
        <Link
          to={`/legal/${slug}`}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {label}
        </Link>
        {upToDate ? (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
            {t('Accepted version {version} on {day}', {
              version: record.version,
              day: formatDay(record.updatedAt),
            })}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-warning">
            <AlertTriangle className="size-4" aria-hidden="true" />
            {record
              ? t('Updated to version {current}. Please review and accept.', { current })
              : t('Not accepted yet.')}
          </span>
        )}
      </div>
      {!upToDate && (
        <Button size="sm" onClick={onAccept} disabled={pending}>
          {t('Accept version {current}', { current: current })}
        </Button>
      )}
    </div>
  )
}

/** Account → Privacy: policy acceptance and marketing consent. */
export function PrivacyTab() {
  const queryClient = useQueryClient()
  const timeZone = useTimeZone()
  const formatDay = (iso) => formatDate(iso, timeZone, DATE_ONLY)
  const query = useQuery({ queryKey: CONSENTS_KEY, queryFn: getConsents })
  const mutation = useMutation({
    mutationFn: recordConsent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONSENTS_KEY })
      toast.success(t('Saved'))
    },
    onError: (error) => toast.error(t(toApiError(error).message)),
  })

  let content
  if (query.isPending) {
    content = (
      <div className="grid gap-3" aria-busy="true">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    )
  } else if (query.isError) {
    content = <ErrorState error={query.error} onRetry={() => query.refetch()} />
  } else {
    const latest = latestByType(query.data.consents)
    const { current } = query.data
    content = (
      <div className="grid max-w-xl gap-4">
        <PolicyRow
          slug="terms"
          label={t('Terms and conditions')}
          current={current.terms}
          record={latest.terms}
          pending={mutation.isPending}
          onAccept={() => mutation.mutate({ type: 'terms', granted: true })}
          formatDay={formatDay}
        />
        <PolicyRow
          slug="privacy-policy"
          label={t('Privacy policy')}
          current={current.privacyPolicy}
          record={latest.privacy_policy}
          pending={mutation.isPending}
          onAccept={() => mutation.mutate({ type: 'privacy_policy', granted: true })}
          formatDay={formatDay}
        />
        <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
          <div className="grid gap-0.5">
            <Label htmlFor="consent-marketing">{t('News and offers')}</Label>
            <span id="consent-marketing-desc" className="text-sm text-muted-foreground">
              {t(
                'Occasional emails about new courses and promotions. Course and account emails are set in Preferences.',
              )}
            </span>
          </div>
          <Switch
            id="consent-marketing"
            checked={Boolean(latest.marketing?.granted)}
            disabled={mutation.isPending}
            onCheckedChange={(granted) => mutation.mutate({ type: 'marketing', granted })}
            aria-describedby="consent-marketing-desc"
          />
        </div>
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{t('Privacy')}</h2>
          </CardTitle>
          <CardDescription>
            {t('Your consent to our policies and marketing emails.')}
          </CardDescription>
        </CardHeader>
        <CardContent>{content}</CardContent>
      </Card>
      <YourDataCard />
    </div>
  )
}

/** Download a copy of your data, ask for corrections or for the account to be deleted. */
function YourDataCard() {
  const [pending, setPending] = useState(false)
  const download = async () => {
    setPending(true)
    try {
      const { text, filename } = await downloadMyData()
      saveBlob(
        new Blob([text], { type: 'application/json' }),
        filenameFromDisposition(filename, 'my-data.json'),
      )
      toast.success(t('Your data was downloaded'))
    } catch (error) {
      const apiError = toApiError(error)
      if (!apiError.sessionEnded) toast.error(t(apiError.message))
    } finally {
      setPending(false)
    }
  }
  const linkClass =
    'touch-target inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline'
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('Your data')}</h2>
        </CardTitle>
        <CardDescription>
          {t(
            'Get a copy of everything we store about you: your profile, settings, courses, progress, results, certificates, payments and messages.',
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid max-w-xl gap-4">
        <Button
          variant="outline"
          className="justify-self-start"
          onClick={download}
          disabled={pending}
        >
          {pending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Download aria-hidden="true" />
          )}
          {t('Download my data')}
        </Button>
        <p className="text-xs text-muted-foreground">
          {t('A JSON file you can open in any text editor or import into another service.')}
        </p>
        <ul className="grid gap-1 border-t pt-3">
          <li>
            <Link to="/help/new?topic=data_request&data=correction" className={linkClass}>
              <PencilLine className="size-4" aria-hidden="true" />
              {t('Ask us to correct something')}
            </Link>
          </li>
          <li>
            <Link to="/help/new?topic=data_request&data=deletion" className={linkClass}>
              <UserX className="size-4" aria-hidden="true" />
              {t('Ask us to delete my account and personal data')}
            </Link>
          </li>
        </ul>
      </CardContent>
    </Card>
  )
}
