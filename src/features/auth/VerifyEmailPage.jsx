import { t } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Loader2, MailCheck } from 'lucide-react'
import { ErrorCodes, toApiError } from '@/api/errors'
import { FormField, SubmitButton } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AUDIENCES } from './audience'
import { AuthLayout } from './AuthLayout'

const { api, label } = AUDIENCES.student
const TITLE = 'Verify your email'

/** Asks for the email address and sends a fresh verification link. */
function ResendForm() {
  const [email, setEmail] = useState('')
  const resend = useMutation({ mutationFn: api.resendVerification })

  if (resend.isSuccess) {
    return (
      <p role="status" className="flex items-start gap-2 text-sm">
        <MailCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        {t(resend.data.message)}
      </p>
    )
  }
  const error = resend.isError ? toApiError(resend.error) : null
  return (
    <form
      noValidate
      className="grid gap-3 text-left"
      onSubmit={(e) => {
        e.preventDefault()
        if (email.trim()) resend.mutate({ email: email.trim() })
      }}
    >
      <FormField
        id="resend-email"
        label={t('Send me a new link')}
        error={
          error &&
          (error.code === ErrorCodes.RATE_LIMITED
            ? t('Too many attempts, try again in a few minutes')
            : t(error.message))
        }
      >
        <Input
          type="email"
          autoComplete="email"
          placeholder={t('you@example.com')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </FormField>
      <SubmitButton pending={resend.isPending} className="w-full">
        {t('Send link')}
      </SubmitButton>
    </form>
  )
}

/** `/verify-email?token=`: confirms a student's email address on load. */
export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const started = useRef(false)
  const verify = useMutation({ mutationFn: api.verifyEmail })
  const { mutate } = verify

  // Run once, even under StrictMode's double effect (tokens are single use).
  useEffect(() => {
    if (token && !started.current) {
      started.current = true
      mutate({ token })
    }
  }, [token, mutate])

  if (verify.isSuccess) {
    return (
      <AuthLayout title={t('Email verified')} label={label}>
        <div role="status" className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="size-8 text-primary" aria-hidden="true" />
          <p>{t(verify.data.message)}</p>
          <p className="text-sm text-muted-foreground">
            {t('You can now log in with your email and password.')}
          </p>
          <Button asChild className="mt-2">
            <Link to="/login">{t('Log in')}</Link>
          </Button>
        </div>
      </AuthLayout>
    )
  }

  if (!token || verify.isError) {
    const apiMessage = verify.isError ? toApiError(verify.error).message : null
    // Skip the API message when it only repeats the heading.
    const message =
      apiMessage && !/^this link is invalid or has expired.?$/i.test(apiMessage.trim())
        ? apiMessage
        : null
    return (
      <AuthLayout title={TITLE} label={label}>
        <div className="grid gap-4">
          <div role="alert" className="grid gap-1 text-center">
            <p className="font-medium">{t('This link is invalid or has expired')}</p>
            {message && <p className="text-sm text-muted-foreground">{message}</p>}
            <p className="text-sm text-muted-foreground">
              {t('Verification links are valid for 24 hours and can be used once.')}
            </p>
          </div>
          <ResendForm />
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title={TITLE} label={label}>
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-6 text-muted-foreground"
      >
        <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        {t('Verifying your email address…')}
      </div>
    </AuthLayout>
  )
}
