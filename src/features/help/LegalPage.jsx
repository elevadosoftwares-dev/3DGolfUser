import { t } from '@/i18n'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth, useMe } from '@/auth/authContext'
import { Logo } from '@/components/Logo'
import { ErrorState } from '@/components/states'
import { Skeleton } from '@/components/ui/skeleton'
import { Markdown } from '@/features/student/Markdown'
import { DATE_ONLY, formatDate } from '@/lib/dates'
import { LanguageToggle } from '@/i18n/LanguageToggle'
import { ThemeToggle } from '@/theme/ThemeToggle'
import { usePublicPage } from './hooks'
import { useContentLanguage } from '@/features/store/hooks'

/**
 * `/legal/:slug`: a published policy page (terms, privacy-policy, refund-policy).
 * Public, so it can be read before registering.
 */
export function LegalPage() {
  const { slug = '' } = useParams()
  const { status } = useAuth()
  const me = useMe()
  const timeZone = me?.preferences?.timezone || 'UTC'
  const language = useContentLanguage()
  const page = usePublicPage(slug, language)
  const back =
    status === 'authenticated'
      ? {
          to: '/help',
          get label() {
            return t('Help & support')
          },
        }
      : {
          to: '/login',
          get label() {
            return t('Log in')
          },
        }

  return (
    <div className="min-h-svh bg-background">
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" aria-label={t('Home')} className="rounded-md">
            <Logo />
          </Link>
          <div className="flex gap-1">
            <LanguageToggle className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" />
            <ThemeToggle className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" />
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-3xl gap-4 px-4 py-8">
        <Link
          to={back.to}
          className="touch-target inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> {back.label}
        </Link>
        {page.isPending ? (
          <div className="grid gap-3" aria-busy="true">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-40" />
          </div>
        ) : page.isError ? (
          <ErrorState
            error={page.error}
            onRetry={() => page.refetch()}
            title={
              page.error?.status === 404
                ? t('This page is not available yet')
                : t('Could not load this page')
            }
          />
        ) : (
          <article className="grid gap-4">
            <h1 className="text-2xl font-semibold wrap-anywhere">{page.data.title}</h1>
            {page.data.publishedAt && (
              <p className="text-sm text-muted-foreground">
                {t('Last updated {date}', {
                  date: formatDate(page.data.publishedAt, timeZone, DATE_ONLY),
                })}
              </p>
            )}
            <Markdown>{page.data.body}</Markdown>
          </article>
        )}
      </main>
    </div>
  )
}
