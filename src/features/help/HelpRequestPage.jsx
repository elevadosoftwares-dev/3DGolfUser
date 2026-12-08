import { t } from '@/i18n'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { useMe } from '@/auth/authContext'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FormattedDate } from '@/components/FormattedDate'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { NotFoundPage } from '@/features/errors/NotFoundPage'
import { useHelpRequest, useReplyToHelpRequest, useResolveHelpRequest } from './hooks'
import { STATUS_LABEL, topicLabel } from './support'

const STATUS_TONE = {
  open: 'border-transparent bg-warning-soft text-warning',
  answered: 'border-transparent bg-primary/10 text-primary',
  resolved: 'border-transparent bg-success-soft text-success',
}

/** @param {{ status: 'open' | 'answered' | 'resolved' }} props */
export function RequestStatusBadge({ status }) {
  return (
    <Badge variant="outline" className={STATUS_TONE[status]}>
      {STATUS_LABEL[status]}
    </Badge>
  )
}

function Message({ message, myName }) {
  return (
    <li
      className={cn(
        'grid gap-1 rounded-lg border p-3 sm:p-4',
        message.fromStaff ? 'bg-primary/5 sm:mr-10' : 'bg-card sm:ml-10',
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">
          {message.fromStaff
            ? t('{name} from the support team', { name: message.author?.name || t('Someone') })
            : myName}
        </span>
        <span className="text-xs text-muted-foreground">
          <FormattedDate value={message.createdAt} />
        </span>
      </div>
      <p className="text-sm whitespace-pre-wrap wrap-anywhere">{message.body}</p>
    </li>
  )
}

function ReplyForm({ request }) {
  const reply = useReplyToHelpRequest(request.id)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const resolved = request.status === 'resolved'

  const onSubmit = async (event) => {
    event.preventDefault()
    if (!message.trim()) return setError(t('Write a message'))
    setError('')
    try {
      await reply.mutateAsync(message.trim())
      setMessage('')
      toast.success(resolved ? t('Request opened again') : t('Message sent'))
    } catch (err) {
      const apiError = toApiError(err)
      if (!apiError.sessionEnded) setError(t(apiError.message))
    }
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={onSubmit} noValidate className="grid gap-3">
          <Label htmlFor="help-reply">
            {resolved ? t('Still need help? Write to open this request again') : t('Add a message')}
          </Label>
          <Textarea
            id="help-reply"
            rows={4}
            maxLength={10000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? 'help-reply-error' : undefined}
            disabled={reply.isPending}
          />
          {error && (
            <p id="help-reply-error" role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <div>
            <Button type="submit" disabled={reply.isPending}>
              {reply.isPending ? t('Sending…') : t('Send')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

/** `/help/requests/:id`: one help request and the conversation with the team. */
export function HelpRequestPage() {
  const { id = '' } = useParams()
  const me = useMe()
  const { data: request, isPending, isError, error, refetch } = useHelpRequest(id)
  const resolve = useResolveHelpRequest(id)
  const [confirmOpen, setConfirmOpen] = useState(false)

  if (isError) {
    const { status, code } = toApiError(error)
    if (status === 404 || code === 'NOT_FOUND' || code === 'VALIDATION_ERROR')
      return <NotFoundPage />
    return (
      <ErrorState
        error={error}
        onRetry={() => refetch()}
        title={t('Could not load this request')}
      />
    )
  }
  if (isPending) {
    return (
      <div className="grid gap-4" aria-busy="true">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    )
  }

  const myName = `${me?.firstName ?? ''} ${me?.lastName ?? ''}`.trim() || t('You')
  return (
    <>
      <Link
        to="/help/requests"
        className="mb-4 inline-flex min-h-10 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> {t('My help requests')}
      </Link>
      <PageHeader
        title={request.subject}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>
              {request.number} · {topicLabel(request)}
              {request.course && ` · ${request.course.title}`}
            </span>
            <RequestStatusBadge status={request.status} />
          </span>
        }
        actions={
          request.status !== 'resolved' && (
            <Button variant="outline" onClick={() => setConfirmOpen(true)}>
              <CheckCircle2 aria-hidden="true" /> {t('My problem is solved')}
            </Button>
          )
        }
      />
      <div className="grid max-w-3xl gap-4">
        {request.status === 'open' && (
          <p className="text-sm text-muted-foreground">
            {t('We’ve got your request and will reply by email. You can add more details below.')}
          </p>
        )}
        <section aria-label={t('Conversation')}>
          <ol className="grid gap-3">
            {request.messages.map((m) => (
              <Message key={m.id} message={m} myName={myName} />
            ))}
          </ol>
        </section>
        <ReplyForm request={request} />
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('Mark this request as resolved?')}
        description={t('You can still write to open it again later.')}
        confirmLabel={t('Yes, it’s solved')}
        pending={resolve.isPending}
        onConfirm={async () => {
          try {
            await resolve.mutateAsync()
            toast.success(t('Thanks! We’ve marked it as resolved.'))
          } catch (err) {
            toast.error(t(toApiError(err).message))
            throw err
          }
        }}
      />
    </>
  )
}
