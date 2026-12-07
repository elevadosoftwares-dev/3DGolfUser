import { t } from '@/i18n'
import { useEffect, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { AUDIENCES } from './audience'
import { ErrorCodes, toApiError } from '@/api/errors'
import { queryKeys } from '@/api/queryKeys'
import { useAuth } from '@/auth/authContext'
import { Button } from '@/components/ui/button'
import { AuthLayout } from './AuthLayout'
import { InvalidLink } from './InvalidLink'

/**
 * `/confirm-email-change?token=` (and `/confirm-email-change`): confirms automatically on load.
 * @param {{ audience?: import('./audience').Audience }} props
 */
export function ConfirmEmailChangePage({ audience = 'student' }) {
  const { api, home, label } = AUDIENCES[audience]
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const { status } = useAuth()
  const queryClient = useQueryClient()
  const started = useRef(false)

  const mutation = useMutation({
    mutationFn: api.confirmEmailChange,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.me }),
  })
  const { mutate } = mutation

  // Run once, even under StrictMode's double effect (tokens are single use).
  useEffect(() => {
    if (token && !started.current) {
      started.current = true
      mutate({ token })
    }
  }, [token, mutate])

  const homeLink =
    status === 'authenticated'
      ? {
          to: '/account',
          get label() {
            return t('Go to my account')
          },
        }
      : home

  if (!token) {
    return (
      <AuthLayout title={t('Confirm your new email')} label={label}>
        <InvalidLink
          actionLabel={homeLink.label}
          actionTo={homeLink.to}
          back={homeLink}
          hint={t('Request the email change again from My account.')}
        />
      </AuthLayout>
    )
  }

  if (mutation.isError) {
    const error = toApiError(mutation.error)
    if (error.code === ErrorCodes.INVALID_TOKEN) {
      return (
        <AuthLayout title={t('Confirm your new email')} label={label}>
          <InvalidLink
            message={t(error.message)}
            actionLabel={homeLink.label}
            actionTo={homeLink.to}
            back={homeLink}
            hint={t(
              'Confirmation links are valid for 24 hours. Request the change again from My account.',
            )}
          />
        </AuthLayout>
      )
    }
    return (
      <AuthLayout title={t('Confirm your new email')} label={label}>
        <div role="alert" className="flex flex-col items-center gap-3 text-center">
          <XCircle className="size-8 text-destructive" aria-hidden="true" />
          <p className="font-medium">
            {error.code === ErrorCodes.EMAIL_TAKEN
              ? t('This email address is now used by another account')
              : t('We could not confirm your new email')}
          </p>
          <p className="text-sm text-muted-foreground">{t(error.message)}</p>
          <Button asChild className="mt-2">
            <Link to={homeLink.to}>{homeLink.label}</Link>
          </Button>
        </div>
      </AuthLayout>
    )
  }

  if (mutation.isSuccess) {
    return (
      <AuthLayout title={t('Email address updated')} label={label}>
        <div role="status" className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="size-8 text-primary" aria-hidden="true" />
          <p>
            {t('{message} Use your new address next time you log in.', {
              message: mutation.data.message,
            })}
          </p>
          <Button asChild className="mt-2">
            <Link to={homeLink.to}>{homeLink.label}</Link>
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title={t('Confirm your new email')} label={label}>
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-6 text-muted-foreground"
      >
        <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        {t('Confirming your new email address…')}
      </div>
    </AuthLayout>
  )
}
