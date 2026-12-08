import { t } from '@/i18n'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, MessageSquarePlus } from 'lucide-react'
import { FormattedDate } from '@/components/FormattedDate'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useHelpRequests } from './hooks'
import { RequestStatusBadge } from './HelpRequestPage'
import { topicLabel } from './support'

/**
 * Help requests as links, newest activity first.
 * @param {{ requests: import('@/api/endpoints/support').HelpRequest[] }} props
 */
export function RequestList({ requests }) {
  return (
    <ul className="grid gap-2">
      {requests.map((r) => (
        <li key={r.id}>
          <Link
            to={`/help/requests/${r.id}`}
            className="grid gap-1 rounded-lg border bg-card p-3 transition-colors hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-medium wrap-anywhere">{r.subject}</span>
              <span className="flex flex-wrap items-center gap-1.5">
                {r.hasNewReply && <Badge>{t('New reply')}</Badge>}
                <RequestStatusBadge status={r.status} />
              </span>
            </span>
            <span className="text-xs text-muted-foreground">
              {r.number} · {topicLabel(r)} · <FormattedDate value={r.lastMessageAt} />
            </span>
            {r.lastMessage && (
              <span className="line-clamp-2 text-sm text-muted-foreground wrap-anywhere">
                {r.lastMessage}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** `/help/requests`: every help request the student sent. */
export function HelpRequestsPage() {
  const [status, setStatus] = useState(/** @type {'active' | 'resolved'} */ ('active'))
  const { data, isPending, isError, error, refetch } = useHelpRequests(status)

  return (
    <>
      <Link
        to="/help"
        className="mb-4 inline-flex min-h-10 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> {t('Help & support')}
      </Link>
      <PageHeader
        title={t('My help requests')}
        description={t('Questions you sent to the support team and our replies.')}
        actions={
          <Button asChild>
            <Link to="/help/new">
              <MessageSquarePlus aria-hidden="true" /> {t('New request')}
            </Link>
          </Button>
        }
      />
      <Tabs value={status} onValueChange={(v) => setStatus(/** @type {any} */ (v))}>
        <TabsList className="mb-4">
          <TabsTrigger value="active">{t('Open')}</TabsTrigger>
          <TabsTrigger value="resolved">{t('Resolved')}</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="max-w-3xl">
        {isPending ? (
          <div className="grid gap-2" aria-busy="true">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : data.length === 0 ? (
          <div className="rounded-xl border bg-card">
            <EmptyState
              title={status === 'active' ? t('No open requests') : t('No resolved requests')}
              description={
                status === 'active'
                  ? t('If you need help, send us a request and we’ll reply by email.')
                  : undefined
              }
            />
          </div>
        ) : (
          <RequestList requests={data} />
        )}
      </div>
    </>
  )
}
