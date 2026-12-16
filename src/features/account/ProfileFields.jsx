import { t } from '@/i18n'
import { Controller, useWatch } from 'react-hook-form'
import { CountryPicker } from '@/components/CountryPicker'
import { FormField } from '@/components/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PROFESSIONS, professionLabel } from '@/lib/profile'

/**
 * Country, profession and "Other: please specify", for react-hook-form forms with the
 * fields from `profileFields` (lib/profile). Used by registration, the profile tab and
 * the "complete your profile" step.
 * @param {{ control: object, register: Function, errors: object, idPrefix?: string }} props
 */
/**
 * The profession dropdown. FormField's id and aria props go on the trigger (the focusable
 * button), so the label and error messages belong to it.
 */
function ProfessionSelect({ value, onChange, triggerRef, ...aria }) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger className="w-full" ref={triggerRef} {...aria}>
        <SelectValue placeholder={t('Choose your profession')} />
      </SelectTrigger>
      <SelectContent>
        {PROFESSIONS.map((p) => (
          <SelectItem key={p} value={p}>
            {professionLabel(p)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function ProfileFields({ control, register, errors, idPrefix = 'profile' }) {
  const profession = useWatch({ control, name: 'profession' })
  return (
    <>
      <FormField id={`${idPrefix}-country`} label={t('Country')} error={errors.country?.message}>
        <Controller
          control={control}
          name="country"
          render={({ field }) => <CountryPicker value={field.value} onChange={field.onChange} />}
        />
      </FormField>
      <FormField
        id={`${idPrefix}-profession`}
        label={t('Profession')}
        error={errors.profession?.message}
      >
        <Controller
          control={control}
          name="profession"
          render={({ field }) => (
            <ProfessionSelect value={field.value} onChange={field.onChange} triggerRef={field.ref} />
          )}
        />
      </FormField>
      {profession === 'other' && (
        <FormField
          id={`${idPrefix}-professionOther`}
          label={t('Your profession')}
          error={errors.professionOther?.message}
        >
          <Input maxLength={100} autoComplete="organization-title" {...register('professionOther')} />
        </FormField>
      )}
    </>
  )
}
