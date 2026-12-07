import { t } from '@/i18n'
import { CloudOff, RotateCw } from 'lucide-react'
import { useAuth } from '@/auth/authContext'
import { Button } from '@/components/ui/button'

/** Shown when the session could not be restored because the server was unreachable. */
export function BootErrorPage() {
  const { bootError, retryBoot, logout } = useAuth()
  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <div role="alert" className="flex max-w-md flex-col items-center gap-3 text-center">
        <CloudOff className="size-10 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-xl font-semibold">{t("We couldn't load 3D Golf")}</h1>
        <p className="text-muted-foreground">
          {bootError?.message ?? t('Could not reach the server.')}
        </p>
        <div className="mt-2 flex gap-2">
          <Button onClick={retryBoot}>
            <RotateCw aria-hidden="true" /> {t('Try again')}
          </Button>
          <Button variant="outline" onClick={logout}>
            {t('Log out')}
          </Button>
        </div>
      </div>
    </main>
  )
}
