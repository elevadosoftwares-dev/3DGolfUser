import { t } from '@/i18n'
import { FileQuestion } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

/** 404 for unknown routes inside the app. */
export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <FileQuestion className="size-10 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium text-muted-foreground">{t('Error 404')}</p>
      <h1 className="text-2xl font-semibold">{t('Page not found')}</h1>
      <p className="max-w-md text-muted-foreground">
        {t("The page you're looking for doesn't exist or has moved.")}
      </p>
      <Button asChild className="mt-2">
        <Link to="/">{t('Go to the dashboard')}</Link>
      </Button>
    </div>
  )
}
