import { describe, expect, it } from 'vitest'
import { shareLinks, verifyUrlFor } from './share'

const certificate = { number: '3DG-2026-0001', credentialName: 'Foundation Certification' }

describe('verifyUrlFor', () => {
  it('uses the verify URL from the API when there is one', () => {
    expect(verifyUrlFor({ ...certificate, verifyUrl: 'https://golf.example.com/verify/X' })).toBe(
      'https://golf.example.com/verify/X',
    )
  })

  it("falls back to this app's verification page", () => {
    expect(verifyUrlFor(certificate, 'https://app.example.com')).toBe(
      'https://app.example.com/verify/3DG-2026-0001',
    )
  })
})

describe('shareLinks', () => {
  it('builds encoded share links that all point at the verification page', () => {
    const url = 'https://app.example.com/verify/3DG-2026-0001'
    const links = shareLinks(certificate, url)
    const encoded = encodeURIComponent(url)
    expect(links.linkedin).toContain(encoded)
    expect(links.facebook).toContain(encoded)
    expect(links.whatsapp).toContain(encoded)
    expect(decodeURIComponent(links.email)).toContain(url)
    expect(links.text).toContain('Foundation Certification')
  })
})
