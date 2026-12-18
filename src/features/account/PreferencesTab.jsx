import { t } from '@/i18n'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { useMe } from '@/auth/authContext'
import { FormField, SubmitButton } from '@/components/form'
import { TimeZonePicker } from '@/components/TimeZonePicker'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { handleFormError } from '@/lib/formErrors'
import { useLanguages, useUpdatePreferences } from './hooks'

// Notification preferences: every email a student can turn on or off.
const EMAIL_TOGGLES = [
  {
    name: 'emailNewCourses',
    get label() {
      return t('New courses')
    },
    get description() {
      return t('Hear about new courses when they are published.')
    },
  },
  {
    name: 'emailLearningProgress',
    get label() {
      return t('Learning progress')
    },
    get description() {
      return t('A weekly summary of your progress in each course.')
    },
  },
  {
    name: 'emailAssessmentReminders',
    get label() {
      return t('Upcoming tasks')
    },
    get description() {
      return t('Reminders about assessments, retakes and deadlines.')
    },
  },
  {
    name: 'emailCourseUpdates',
    get label() {
      return t('Important announcements')
    },
    get description() {
      return t('Announcements and updates about your courses.')
    },
  },
  {
    name: 'emailCertificationNotices',
    get label() {
      return t('Certificates')
    },
    get description() {
      return t('Certificate and renewal notices.')
    },
  },
]
const LEARNING_TOGGLES = [
  {
    name: 'captionsEnabled',
    get label() {
      return t('Show captions')
    },
    get description() {
      return t('Turn on subtitles in lesson videos when they are available.')
    },
  },
]
// The main switch: off = none of the emails above are sent, whatever each one says.
const MASTER_TOGGLE = {
  name: 'emailNotifications',
  get label() {
    return t('Notifications')
  },
  get description() {
    return t('Turn off to stop all of these emails. Turn on to choose which ones you get.')
  },
}
const FIELDS = [
  'languageCode',
  'timezone',
  ...LEARNING_TOGGLES.map((t) => t.name),
  MASTER_TOGGLE.name,
  ...EMAIL_TOGGLES.map((t) => t.name),
]

/** A labelled on/off switch row bound to the form. */
function ToggleRow({ control, name, label, description }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
          <div className="grid gap-0.5">
            <Label htmlFor={`pref-${name}`}>{label}</Label>
            <span id={`pref-${name}-desc`} className="text-sm text-muted-foreground">
              {description}
            </span>
          </div>
          <Switch
            id={`pref-${name}`}
            checked={Boolean(field.value)}
            onCheckedChange={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
            aria-describedby={`pref-${name}-desc`}
          />
        </div>
      )}
    />
  )
}

/**
 * Saved preferences with the main notifications switch filled in (on unless turned off).
 * @param {import('@/api/types').Preferences} preferences
 */
function withDefaults(preferences) {
  return { ...preferences, emailNotifications: preferences.emailNotifications !== false }
}

/** @param {{ preferences: import('@/api/types').Preferences }} props */
function PreferencesForm({ preferences }) {
  const languages = useLanguages()
  const mutation = useUpdatePreferences()
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm({ defaultValues: withDefaults(preferences) })
  const notificationsOn = useWatch({ control, name: MASTER_TOGGLE.name })

  const onSubmit = async (values) => {
    const changes = Object.fromEntries(
      FIELDS.filter((key) => values[key] !== withDefaults(preferences)[key]).map((key) => [
        key,
        values[key],
      ]),
    )
    if (Object.keys(changes).length === 0) return
    try {
      const updated = await mutation.mutateAsync(changes)
      reset(withDefaults(updated))
      toast.success(t('Preferences saved'))
    } catch (error) {
      handleFormError(error, {
        setError,
        fields: FIELDS,
        codeFields: { INVALID_LANGUAGE: 'languageCode', INVALID_TIMEZONE: 'timezone' },
      })
    }
  }

  const languageOptions = languages.data ?? []
  const hasCurrentLanguage = languageOptions.some((l) => l.code === preferences.languageCode)

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid max-w-xl gap-6">
      <FormField
        id="pref-language"
        label={t('Language')}
        error={
          errors.languageCode?.message ??
          (languages.isError ? t('Could not load languages.') : undefined)
        }
      >
        <Controller
          control={control}
          name="languageCode"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={field.onChange}
              disabled={languages.isPending}
            >
              <SelectTrigger className="w-full" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue
                  placeholder={languages.isPending ? t('Loading…') : t('Choose a language')}
                />
              </SelectTrigger>
              <SelectContent>
                {!hasCurrentLanguage && preferences.languageCode && (
                  <SelectItem value={preferences.languageCode}>
                    {preferences.languageCode}
                  </SelectItem>
                )}
                {languageOptions.map((language) => (
                  <SelectItem key={language.code} value={language.code}>
                    {language.name}
                    {language.nativeName !== language.name ? ` (${language.nativeName})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <FormField
        id="pref-timezone"
        label={t('Time zone')}
        error={errors.timezone?.message}
        description={t(
          'Course deadlines, assessment dates and expiry dates are shown in this time zone.',
        )}
      >
        <Controller
          control={control}
          name="timezone"
          render={({ field }) => <TimeZonePicker value={field.value} onChange={field.onChange} />}
        />
      </FormField>

      <fieldset className="grid gap-4">
        <legend className="mb-1 text-sm font-medium">{t('Learning')}</legend>
        {LEARNING_TOGGLES.map((t) => (
          <ToggleRow key={t.name} control={control} {...t} />
        ))}
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-1 text-sm font-medium">{t('Notification preferences')}</legend>
        <p className="-mt-2 text-sm text-muted-foreground">
          {t('Choose which emails you get. You can turn each one on or off at any time.')}{' '}
          {t('Account and security emails (password, email changes) are always sent.')}
        </p>
        <ToggleRow control={control} {...MASTER_TOGGLE} />
        {notificationsOn ? (
          <div className="grid gap-4 border-l-2 pl-3 sm:pl-4">
            {EMAIL_TOGGLES.map((t) => (
              <ToggleRow key={t.name} control={control} {...t} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground" role="status">
            {t('Notifications are off. You will not get any of these emails.')}
          </p>
        )}
      </fieldset>

      <div>
        <SubmitButton pending={mutation.isPending} disabled={!isDirty}>
          {t('Save preferences')}
        </SubmitButton>
      </div>
    </form>
  )
}

export function PreferencesTab() {
  const me = useMe()
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('Preferences')}</h2>
        </CardTitle>
        <CardDescription>
          {t('Language, time zone, captions and notification preferences.')}
        </CardDescription>
      </CardHeader>
      <CardContent>{me && <PreferencesForm preferences={me.preferences} />}</CardContent>
    </Card>
  )
}
