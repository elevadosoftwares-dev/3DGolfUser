import { t } from '@/i18n'
import { useState } from 'react'
import { toast } from 'sonner'
import { Languages } from 'lucide-react'
import { toApiError } from '@/api/errors'
import { useMe } from '@/auth/authContext'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useLanguages, useUpdatePreferences } from './hooks'
import { hasChosenLanguage, rememberLanguageChosen } from './languageChoice'

/**
 * Asks for the preferred language on the student's first login (when more than one
 * language is offered). The choice is saved in their preferences and can be changed
 * later in Settings.
 */
export function LanguageWelcomeDialog() {
  const me = useMe()
  const languages = useLanguages()
  const mutation = useUpdatePreferences()
  const [dismissed, setDismissed] = useState(false)
  const [selected, setSelected] = useState(/** @type {string | null} */ (null))

  const options = languages.data ?? []
  const open =
    Boolean(me) && !dismissed && options.length > 1 && !hasChosenLanguage(me.id, me.email)
  if (!open) return null

  const current = selected ?? me.preferences?.languageCode ?? options[0].code

  const close = () => {
    rememberLanguageChosen(me.id)
    setDismissed(true)
  }

  const save = async () => {
    try {
      if (current !== me.preferences?.languageCode) {
        await mutation.mutateAsync({ languageCode: current })
      }
      toast.success(t('Language saved'))
      close()
    } catch (error) {
      toast.error(t(toApiError(error).message))
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !next && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Languages className="size-5 text-primary" aria-hidden="true" />
            {t('Choose your language')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'Courses and emails will use this language when it is available. You can change it any time in Settings.',
            )}
          </DialogDescription>
        </DialogHeader>
        <div role="radiogroup" aria-label={t('Language')} className="grid gap-2 sm:grid-cols-2">
          {options.map((language) => {
            const checked = language.code === current
            return (
              <button
                key={language.code}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => setSelected(language.code)}
                className={
                  'touch-target grid rounded-lg border p-3 text-left transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none ' +
                  (checked ? 'border-primary bg-primary/10' : '')
                }
              >
                <span className="font-medium">{language.nativeName || language.name}</span>
                {language.nativeName && language.nativeName !== language.name && (
                  <span className="text-sm text-muted-foreground">{language.name}</span>
                )}
              </button>
            )
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {t('Not now')}
          </Button>
          <Button onClick={save} disabled={mutation.isPending} aria-busy={mutation.isPending}>
            {t('Continue')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
