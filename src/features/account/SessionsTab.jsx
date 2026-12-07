import { t } from '@/i18n'
import { useState } from 'react'
import { toast } from 'sonner'
import { Laptop, Smartphone } from 'lucide-react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FormattedDate } from '@/components/FormattedDate'
import { EmptyState, ErrorState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatRelative } from '@/lib/dates'
import { toastApiError } from '@/lib/formErrors'
import { describeUserAgent, parseUserAgent } from '@/lib/userAgent'
import { useRevokeOtherSessions, useRevokeSession, useSessions } from './hooks'

export function SessionsTab() {
  const { data: sessions, isPending, isError, error, refetch } = useSessions()
  const revoke = useRevokeSession()
  const revokeOthers = useRevokeOtherSessions()
  const [confirmOthers, setConfirmOthers] = useState(false)
  /** The session being signed out, to show its button as busy. */
  const [revokingId, setRevokingId] = useState(/** @type {string | null} */ (null))

  const signOut = async (session) => {
    setRevokingId(session.id)
    try {
      await revoke.mutateAsync(session.id)
      toast.success(
        t('Signed out {describeUserAgent}', {
          describeUserAgent: describeUserAgent(session.userAgent),
        }),
      )
    } catch (err) {
      toastApiError(err)
      refetch()
    } finally {
      setRevokingId(null)
    }
  }

  const otherCount = sessions?.filter((s) => !s.current).length ?? 0

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-1.5">
          <CardTitle>
            <h2>{t('Sessions')}</h2>
          </CardTitle>
          <CardDescription>
            {t('Devices where you are logged in, most recently used first.')}
          </CardDescription>
        </div>
        <Button
          variant="outline"
          onClick={() => setConfirmOthers(true)}
          disabled={otherCount === 0 || revokeOthers.isPending}
        >
          {t('Sign out all other devices')}
        </Button>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <div className="grid gap-3" aria-busy="true" aria-label={t('Loading sessions')}>
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            error={error}
            onRetry={() => refetch()}
            title={t('Could not load your sessions')}
          />
        ) : sessions.length === 0 ? (
          <EmptyState title={t('No active sessions')} />
        ) : (
          <ul className="grid gap-3">
            {sessions.map((session) => {
              const Icon = parseUserAgent(session.userAgent).mobile ? Smartphone : Laptop
              const name = describeUserAgent(session.userAgent)
              return (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 sm:p-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <Icon
                      className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <div className="grid min-w-0 gap-0.5">
                      <p className="flex flex-wrap items-center gap-2 font-medium wrap-anywhere">
                        {name}
                        {session.current && <Badge>{t('This device')}</Badge>}
                      </p>
                      <p className="text-sm text-muted-foreground wrap-anywhere">
                        {t('IP')} {session.ipAddress ?? t('unknown')}
                      </p>
                      <p className="text-sm text-muted-foreground wrap-anywhere">
                        {t('Last active {relative} ({date}) · Signed in {signedIn}', {
                          relative: formatRelative(session.lastUsedAt),
                          date: <FormattedDate value={session.lastUsedAt} />,
                          signedIn: <FormattedDate value={session.createdAt} />,
                        })}
                      </p>
                    </div>
                  </div>
                  {!session.current && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => signOut(session)}
                      disabled={revokingId === session.id}
                      aria-label={t('Sign out {name}, last active {relative}', {
                        name: name,
                        relative: formatRelative(session.lastUsedAt),
                      })}
                    >
                      {revokingId === session.id ? t('Signing out…') : t('Sign out')}
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>

      <ConfirmDialog
        open={confirmOthers}
        onOpenChange={setConfirmOthers}
        title={t('Sign out all other devices?')}
        description={
          <p>
            {t(
              "You'll stay signed in on this device. Every other device ({otherCount}) will need to log in again.",
              { otherCount: otherCount },
            )}
          </p>
        }
        confirmLabel={t('Sign out other devices')}
        destructive
        pending={revokeOthers.isPending}
        onConfirm={async () => {
          try {
            const result = await revokeOthers.mutateAsync()
            toast.success(result.message)
          } catch (err) {
            toastApiError(err)
            throw err
          }
        }}
      />
    </Card>
  )
}
