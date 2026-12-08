import { describe, expect, it } from 'vitest'
import { draftFromParams, responseTimeText, topicLabel } from './support'

describe('draftFromParams', () => {
  it('prefills a data request from the address', () => {
    const d = draftFromParams(new URLSearchParams('topic=data_request&data=deletion'))
    expect(d.category).toBe('data_request')
    expect(d.dataRequest).toBe('deletion')
  })
  it('ignores unknown values', () => {
    const d = draftFromParams(new URLSearchParams('topic=nope&data=deletion'))
    expect(d).toMatchObject({ category: '', dataRequest: '' })
  })
  it('only keeps the data request for data topics', () => {
    expect(draftFromParams(new URLSearchParams('topic=course&data=export')).dataRequest).toBe('')
  })
})

describe('topicLabel', () => {
  it('names the data request', () => {
    expect(topicLabel({ category: 'data_request', dataRequest: 'export' })).toBe(
      'Send me a copy of my data',
    )
    expect(topicLabel({ category: 'payment', dataRequest: null })).toBe('A payment or order')
  })
})

describe('responseTimeText', () => {
  it('uses days when it can', () => {
    expect(responseTimeText(48)).toBe('within 2 days')
    expect(responseTimeText(24)).toBe('within 1 day')
    expect(responseTimeText(6)).toBe('within 6 hours')
  })
})
