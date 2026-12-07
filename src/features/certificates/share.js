import { t } from '@/i18n'
/**
 * Share links for a certificate. Everything points at the public verification page, so
 * whoever opens the link can confirm the certificate is genuine.
 * @module features/certificates/share
 */

/**
 * The certificate's public verification URL. The API puts the configured verify URL
 * on the certificate; otherwise this app's own `/verify/:number` page is used.
 * @param {{ number: string, verifyUrl?: string | null }} certificate
 * @param {string} [origin]
 */
export function verifyUrlFor(certificate, origin = window.location.origin) {
  if (certificate.verifyUrl) return certificate.verifyUrl
  return `${origin}/verify/${encodeURIComponent(certificate.number)}`
}

/**
 * @param {{ credentialName: string, number: string }} certificate
 * @param {string} url the verification URL
 */
export function shareLinks(certificate, url) {
  const title = `${certificate.credentialName} – 3D Golf Decoded`
  const text = t('I earned the {credentialName} from 3D Golf Decoded (certificate {number}).', {
    credentialName: certificate.credentialName,
    number: certificate.number,
  })
  const u = encodeURIComponent(url)
  return {
    title,
    text,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${t('Verify it here: {url}', { url })}`)}`,
  }
}
