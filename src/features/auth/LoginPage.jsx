import { labels, t } from '@/i18n'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { AlertCircle, Info, MailWarning } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { studentAuth } from '@/api/endpoints/auth'
import { ErrorCodes, toApiError } from '@/api/errors'
import { useAuth } from '@/auth/authContext'
import { FormField, PasswordInput, SubmitButton } from '@/components/form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { emailSchema } from '@/lib/schemas'
import { mapApiError } from '@/lib/formErrors'
import { AuthLayout } from './AuthLayout'

const schema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password').max(200),
})

const REASON_MESSAGES = labels({
  session: 'Your session has ended. Please log in again.',
  inactive: 'This account has been deactivated. Please contact support.',
})

/** Messages for login errors, by code. */
const LOGIN_ERRORS = labels({
  [ErrorCodes.INVALID_CREDENTIALS]: 'Incorrect email or password',
  [ErrorCodes.RATE_LIMITED]: 'Too many attempts, try again in a few minutes',
  [ErrorCodes.ACCOUNT_INACTIVE]: 'This account has been deactivated. Please contact support.',
})

/**
 * Shown when the student tries to log in before verifying their email.
 * @param {{ email: string }} props
 */
function VerifyFirstNotice({ email }) {
  const resend = useMutation({ mutationFn: studentAuth.resendVerification })
  return (
    <Alert role="alert">
      <MailWarning aria-hidden="true" />
      <AlertDescription className="grid gap-2">
        <span>
          {t(
            'Please verify your email address first. We sent a link to {email} when you registered.',
            { email: <strong>{email}</strong> },
          )}
        </span>
        {resend.isSuccess ? (
          <span role="status">{t(resend.data.message)}</span>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit"
            disabled={resend.isPending}
            onClick={() => resend.mutate({ email })}
          >
            {resend.isPending ? t('Sending…') : t('Send a new verification link')}
          </Button>
        )}
        {resend.isError && (
          <span className="text-destructive">{t(toApiError(resend.error).message)}</span>
        )}
      </AlertDescription>
    </Alert>
  )
}

/** `/login`: student sign in. */
export function LoginPage() {
  const { login, endReason } = useAuth()
  const [searchParams] = useSearchParams()
  const reason = searchParams.get('reason') ?? endReason
  const [formError, setFormError] = useState(/** @type {string | null} */ (null))
  const [unverifiedEmail, setUnverifiedEmail] = useState(/** @type {string | null} */ (null))
  const registered = searchParams.get('registered') === '1'

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } })

  const onSubmit = async (values) => {
    setFormError(null)
    setUnverifiedEmail(null)
    try {
      await login(values)
      // <RedirectIfAuthenticated> sends the user to ?next= once logged in.
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.code === ErrorCodes.EMAIL_NOT_VERIFIED) {
        setUnverifiedEmail(values.email)
        return
      }
      if (LOGIN_ERRORS[apiError.code]) {
        setFormError(LOGIN_ERRORS[apiError.code])
        return
      }
      const mapped = mapApiError(apiError, { fields: ['email', 'password'] })
      mapped.fieldErrors.forEach(({ field, message }) => setError(field, { message }))
      if (mapped.formMessage) setFormError(mapped.formMessage)
    }
  }

  const notice =
    !formError &&
    !unverifiedEmail &&
    (REASON_MESSAGES[reason] ??
      (registered
        ? t('Your account is ready once your email is verified. Then log in here.')
        : null))

  return (
    <AuthLayout
      title={t('Log in')}
      description={t('Continue your 3D Golf Decoded courses and certifications.')}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
        {notice && (
          <Alert>
            <Info aria-hidden="true" />
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        )}
        {unverifiedEmail && <VerifyFirstNotice email={unverifiedEmail} />}
        {formError && (
          <Alert variant="destructive" role="alert">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
        <FormField id="email" label={t('Email')} error={errors.email?.message}>
          <Input type="email" autoComplete="email" autoFocus {...register('email')} />
        </FormField>
        <FormField id="password" label={t('Password')} error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" {...register('password')} />
        </FormField>
        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="touch-target text-sm text-primary underline-offset-4 hover:underline"
          >
            {t('Forgot your password?')}
          </Link>
        </div>
        <SubmitButton pending={isSubmitting} className="w-full">
          {t('Log in')}
        </SubmitButton>
        <p className="text-center text-sm text-muted-foreground">
          {t('New to 3D Golf?')}{' '}
          <Link
            to="/register"
            className="touch-target font-medium text-primary underline-offset-4 hover:underline"
          >
            {t('Create an account')}
          </Link>
        </p>
        <p className="text-center text-xs text-muted-foreground">
          <Link to="/legal/terms" className="underline-offset-4 hover:underline">
            {t('Terms')}
          </Link>{' '}
          ·{' '}
          <Link to="/legal/privacy-policy" className="underline-offset-4 hover:underline">
            {t('Privacy policy')}
          </Link>{' '}
          ·{' '}
          <Link to="/verify" className="underline-offset-4 hover:underline">
            {t('Verify a certificate')}
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
