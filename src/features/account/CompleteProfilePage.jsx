import { t } from '@/i18n'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useAuth } from '@/auth/authContext'
import { SubmitButton } from '@/components/form'
import { Button } from '@/components/ui/button'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { handleFormError } from '@/lib/formErrors'
import { profileFields, profilePayload, withProfessionRule } from '@/lib/profile'
import { useUpdateProfile } from './hooks'
import { ProfileFields } from './ProfileFields'

const schema = withProfessionRule(z.object(profileFields))

/**
 * Shown after login to students whose account has no country or profession yet
 * (accounts made before these became required, or created by staff). Saving it opens
 * the app; until then every page shows this step.
 * @param {{ me: import('@/api/types').Me }} props
 */
export function CompleteProfilePage({ me }) {
  const { logout } = useAuth()
  const mutation = useUpdateProfile()
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      country: me.country ?? '',
      profession: me.profession ?? '',
      professionOther: me.professionOther ?? '',
    },
  })

  useEffect(() => {
    document.title = `${t('Complete your profile')} · 3D Golf`
  }, [])

  const onSubmit = async (values) => {
    try {
      await mutation.mutateAsync(profilePayload(values))
      toast.success(t('Profile updated'))
    } catch (error) {
      handleFormError(error, { setError, fields: ['country', 'profession', 'professionOther'] })
    }
  }

  return (
    <AuthLayout
      title={t('Complete your profile')}
      description={t('Hi {firstName}, tell us where you are and what you do. You can change it later in Settings.', {
        firstName: me.firstName,
      })}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
        <ProfileFields control={control} register={register} errors={errors} idPrefix="complete" />
        <SubmitButton pending={mutation.isPending} className="w-full">
          {t('Save and continue')}
        </SubmitButton>
        <Button type="button" variant="ghost" onClick={() => logout()}>
          {t('Log out')}
        </Button>
      </form>
    </AuthLayout>
  )
}
