import { t } from '@/i18n'
import { useState } from 'react'
import { Award, Check, Copy, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTimeZone } from '@/auth/authContext'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState } from '@/components/states'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { useMyCertificates } from '@/features/student/hooks'
import {
  CertificateDownloadButton,
  CertificateFacts,
  RenewalRequest,
  VerifyLink,
} from '@/features/student/StudentCertificate'
import { DATE_ONLY, formatDate } from '@/lib/dates'
import { shareLinks, verifyUrlFor } from './share'
import { CertificateRenewal } from './CertificateRenewal'

/**
 * Share a certificate's public verification page.
 * @param {{ certificate: any }} props
 */
/**
 * Copies text to the clipboard. The Clipboard API only exists on HTTPS (and localhost),
 * so on a plain-HTTP site it falls back to selecting a hidden text box and copying that.
 * @param {string} text
 */
async function copyText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text)
  const box = document.createElement('textarea')
  box.value = text
  box.setAttribute('readonly', '')
  box.style.position = 'fixed'
  box.style.opacity = '0'
  document.body.appendChild(box)
  box.select()
  const ok = document.execCommand('copy')
  box.remove()
  if (!ok) throw new Error('Copy failed')
}

function ShareMenu({ certificate }) {
  const [copied, setCopied] = useState(false)
  const url = verifyUrlFor(certificate)
  const links = shareLinks(certificate, url)

  const copy = async () => {
    try {
      await copyText(url)
      setCopied(true)
      toast.success(t('Link copied'))
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(t('Could not copy the link'))
    }
  }

  const nativeShare = async () => {
    try {
      await navigator.share({ title: links.title, text: links.text, url })
    } catch {
      // The student closed the share sheet.
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="w-full sm:w-fit">
          <Share2 aria-hidden="true" /> {t('Share')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {typeof navigator !== 'undefined' && navigator.share && (
          <>
            <DropdownMenuItem onSelect={nativeShare}>
              <Share2 aria-hidden="true" /> {t('Share…')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem asChild>
          <a href={links.linkedin} target="_blank" rel="noopener noreferrer">
            {t('LinkedIn')}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={links.facebook} target="_blank" rel="noopener noreferrer">
            {t('Facebook')}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={links.whatsapp} target="_blank" rel="noopener noreferrer">
            {t('WhatsApp')}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={links.email}>{t('Email')}</a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={copy}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {t('Copy link')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** @param {{ certificate: any, formatDay: (iso: string) => string }} props */
function CertificateCard({ certificate, formatDay }) {
  const titleId = `cert-${certificate.id}`
  return (
    <article
      aria-labelledby={titleId}
      className="grid gap-4 rounded-xl border border-t-4 border-t-primary bg-card p-4 sm:p-5"
    >
      <header className="grid gap-1">
        <h2 id={titleId} className="flex items-center gap-2 text-lg font-semibold wrap-anywhere">
          <Award className="size-5 shrink-0 text-primary" aria-hidden="true" />
          {certificate.credentialName}
        </h2>
        <p className="text-sm text-muted-foreground wrap-anywhere">{certificate.course.title}</p>
      </header>
      <CertificateFacts certificate={certificate} formatDay={formatDay} />
      {certificate.status === 'revoked' ? (
        <p className="text-sm text-destructive">
          {t('This certificate was revoked. Contact support if you think this is a mistake.')}
        </p>
      ) : (
        <div className="flex flex-wrap items-start gap-2">
          {certificate.canDownload && <CertificateDownloadButton certificate={certificate} />}
          <ShareMenu certificate={certificate} />
        </div>
      )}
      <RenewalRequest certificate={certificate} formatDay={formatDay} />
      <CertificateRenewal certificate={certificate} formatDay={formatDay} />
      {certificate.status !== 'revoked' && <VerifyLink certificate={certificate} />}
    </article>
  )
}

/** `/certificates`: every certificate the student has earned. */
export function CertificatesPage() {
  const timeZone = useTimeZone()
  const formatDay = (iso) => formatDate(iso, timeZone, DATE_ONLY)
  const query = useMyCertificates()
  const list = query.data?.data ?? []

  return (
    <>
      <PageHeader
        title={t('My certificates')}
        description={t('Download your certificates as PDF, share them and check their validity.')}
      />
      {query.isPending ? (
        <div className="grid gap-4 md:grid-cols-2" aria-busy="true" aria-label={t('Loading')}>
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          onRetry={() => query.refetch()}
          title={t('Could not load your certificates')}
        />
      ) : list.length === 0 ? (
        <div className="rounded-xl border bg-card">
          <EmptyState
            title={t('No certificates yet')}
            description={t(
              'Finish a course and pass its required assessments to earn a certificate. Each course page shows what is still needed.',
            )}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((c) => (
            <CertificateCard key={c.id} certificate={c} formatDay={formatDay} />
          ))}
        </div>
      )}
    </>
  )
}
