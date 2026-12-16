import { t } from '@/i18n'
import { useVisitorLanguage } from '@/i18n/language'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { AlertCircle, MailCheck } from 'lucide-react'
import { studentAuth } from '@/api/endpoints/auth'
import { ErrorCodes, toApiError } from '@/api/errors'
import { FormField, PasswordInput, PasswordRules, SubmitButton } from '@/components/form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLanguages } from '@/features/account/hooks'
import { rememberLanguageChosenForEmail } from '@/features/account/languageChoice'
import { mapApiError } from '@/lib/formErrors'
import { emailSchema, nameSchema, passwordSchema } from '@/lib/schemas'
import { profileFields, profilePayload, withProfessionRule } from '@/lib/profile'
import { ProfileFields } from '@/features/account/ProfileFields'
import { AuthLayout } from './AuthLayout'

const schema = withProfessionRule(
  z
    .object({
      firstName: nameSchema('first name'),
      lastName: nameSchema('last name'),
      email: emailSchema,
      password: passwordSchema,
      confirmPassword: z.string(),
      ...profileFields,
      languageCode: z.string().optional(),
      acceptTerms: z.boolean().refine((v) => v, 'You must accept the terms and privacy policy'),
      marketingConsent: z.boolean(),
    })
    .refine((v) => v.password === v.confirmPassword, {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    }),
)

const FIELDS = [
  'firstName',
  'lastName',
  'email',
  'password',
  'country',
  'profession',
  'professionOther',
  'languageCode',
  'acceptTerms',
]

const browserTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}

/** Link to a policy page that opens in a new tab, so the form keeps what was typed. */
function PolicyLink({ slug, children }) {
  return (
    <Link
      to={`/legal/${slug}`}
      target="_blank"
      className="text-primary underline underline-offset-4"
    >
      {children}
      <span className="sr-only"> {t('(opens in a new tab)')}</span>
    </Link>
  )
}

/** `/register`: create a student account. A verification email follows. */
export function RegisterPage() {
  const languages = useLanguages()
  const [registeredEmail, setRegisteredEmail] = useState(/** @type {string | null} */ (null))
  const [formError, setFormError] = useState(/** @type {string | null} */ (null))
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      country: '',
      profession: '',
      professionOther: '',
      languageCode: undefined,
      acceptTerms: false,
      marketingConsent: false,
    },
  })
  const password = useWatch({ control, name: 'password' })
  const languageOptions = languages.data ?? []
  const visitorLanguage = useVisitorLanguage()
  // The language picked on the login/store pages, if the platform offers it.
  const defaultLanguage = languageOptions.some((l) => l.code === visitorLanguage)
    ? visitorLanguage
    : (languageOptions.find((l) => l.isDefault)?.code ?? languageOptions[0]?.code)

  const onSubmit = async ({
    confirmPassword: _confirm,
    languageCode,
    country,
    profession,
    professionOther,
    ...values
  }) => {
    setFormError(null)
    try {
      await studentAuth.register({
        ...values,
        ...profilePayload({ country, profession, professionOther }),
        acceptTerms: true,
        languageCode: languageCode || defaultLanguage,
        timezone: browserTimeZone(),
      })
      if (languageCode) rememberLanguageChosenForEmail(values.email)
      setRegisteredEmail(values.email)
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.code === ErrorCodes.RATE_LIMITED) {
        setFormError('Too many attempts, try again in a few minutes.')
        return
      }
      const mapped = mapApiError(apiError, {
        fields: FIELDS,
        codeFields: { EMAIL_TAKEN: 'email', INVALID_LANGUAGE: 'languageCode' },
      })
      mapped.fieldErrors.forEach(({ field, message }) => setError(field, { message }))
      if (mapped.formMessage) setFormError(mapped.formMessage)
    }
  }

  if (registeredEmail) {
    return <CheckEmail email={registeredEmail} />
  }

  return (
    <AuthLayout
      title={t('Create your account')}
      description={t('Register to start your 3D Golf Decoded certification.')}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
        {formError && (
          <Alert variant="destructive" role="alert">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="firstName" label={t('First name')} error={errors.firstName?.message}>
            <Input autoComplete="given-name" autoFocus {...register('firstName')} />
          </FormField>
          <FormField id="lastName" label={t('Last name')} error={errors.lastName?.message}>
            <Input autoComplete="family-name" {...register('lastName')} />
          </FormField>
        </div>
        <FormField id="email" label={t('Email')} error={errors.email?.message}>
          <Input type="email" autoComplete="email" {...register('email')} />
        </FormField>
        <FormField id="password" label={t('Password')} error={errors.password?.message}>
          <PasswordInput
            autoComplete="new-password"
            aria-describedby="password-rules"
            {...register('password')}
          />
        </FormField>
        <PasswordRules value={password} id="password-rules" />
        <FormField
          id="confirmPassword"
          label={t('Confirm password')}
          error={errors.confirmPassword?.message}
        >
          <PasswordInput autoComplete="new-password" {...register('confirmPassword')} />
        </FormField>

        <ProfileFields control={control} register={register} errors={errors} idPrefix="register" />

        {languageOptions.length > 1 && (
          <FormField
            id="languageCode"
            label={t('Preferred language')}
            error={errors.languageCode?.message}
            description={t('Courses and emails use this language when it is available.')}
          >
            <Controller
              control={control}
              name="languageCode"
              render={({ field }) => (
                <Select value={field.value ?? defaultLanguage} onValueChange={field.onChange}>
                  <SelectTrigger id="languageCode" className="w-full" ref={field.ref}>
                    <SelectValue placeholder={t('Choose a language')} />
                  </SelectTrigger>
                  <SelectContent>
                    {languageOptions.map((l) => (
                      <SelectItem key={l.code} value={l.code}>
                        {l.name}
                        {l.nativeName && l.nativeName !== l.name ? ` (${l.nativeName})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        )}

        <div className="grid gap-3">
          <Controller
            control={control}
            name="acceptTerms"
            render={({ field }) => (
              <div className="grid gap-1">
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="acceptTerms"
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(v === true)}
                    aria-invalid={Boolean(errors.acceptTerms)}
                    aria-describedby={errors.acceptTerms ? 'acceptTerms-error' : undefined}
                    className="mt-0.5"
                  />
                  <Label htmlFor="acceptTerms" className="leading-snug font-normal">
                    <span>
                      {t('I accept the {terms} and the {privacy}', {
                        terms: <PolicyLink slug="terms">{t('terms')}</PolicyLink>,
                        privacy: (
                          <PolicyLink slug="privacy-policy">{t('privacy policy')}</PolicyLink>
                        ),
                      })}
                    </span>
                  </Label>
                </div>
                {errors.acceptTerms && (
                  <p id="acceptTerms-error" className="text-sm text-destructive">
                    {t(errors.acceptTerms.message)}
                  </p>
                )}
              </div>
            )}
          />
          <Controller
            control={control}
            name="marketingConsent"
            render={({ field }) => (
              <div className="flex items-start gap-2">
                <Checkbox
                  id="marketingConsent"
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(v === true)}
                  className="mt-0.5"
                />
                <Label htmlFor="marketingConsent" className="leading-snug font-normal">
                  {t('Send me news and offers from 3D Golf (optional)')}
                </Label>
              </div>
            )}
          />
        </div>

        <SubmitButton pending={isSubmitting} className="w-full">
          {t('Create account')}
        </SubmitButton>
        <p className="text-center text-sm text-muted-foreground">
          {t('Already have an account?')}{' '}
          <Link
            to="/login"
            className="touch-target font-medium text-primary underline-offset-4 hover:underline"
          >
            {t('Log in')}
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}

/** After registering: ask the student to open the verification email. */
function CheckEmail({ email }) {
  const [resent, setResent] = useState(/** @type {string | null} */ (null))
  const [pending, setPending] = useState(false)
  const resend = async () => {
    setPending(true)
    try {
      setResent((await studentAuth.resendVerification({ email })).message)
    } catch (error) {
      setResent(toApiError(error).message)
    } finally {
      setPending(false)
    }
  }
  return (
    <AuthLayout title={t('Check your email')}>
      <div role="status" className="flex flex-col items-center gap-3 text-center">
        <MailCheck className="size-8 text-primary" aria-hidden="true" />
        <p>
          {t(
            'We sent a verification link to {email}. Open it to activate your account, then log in.',
            { email: <strong className="wrap-anywhere">{email}</strong> },
          )}
        </p>
        <p className="text-sm text-muted-foreground">
          {t('The link is valid for 24 hours. Check your spam folder if you can’t find it.')}
        </p>
        {resent ? (
          <p className="text-sm">{resent}</p>
        ) : (
          <Button variant="outline" onClick={resend} disabled={pending}>
            {pending ? t('Sending…') : t('Send the link again')}
          </Button>
        )}
        <Button asChild className="mt-2">
          <Link to="/login?registered=1">{t('Go to login')}</Link>
        </Button>
      </div>
    </AuthLayout>
  )
}
