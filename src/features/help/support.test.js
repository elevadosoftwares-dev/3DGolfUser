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
  it('prefills a subject from the address', () => {
    const d = draftFromParams(
      new URLSearchParams('topic=payment&subject=Refund%20for%20order%20ORD-1042'),
    )
    expect(d).toMatchObject({ category: 'payment', subject: 'Refund for order ORD-1042' })
    expect(draftFromParams(new URLSearchParams(`subject=${'x'.repeat(300)}`)).subject).toHaveLength(
      200,
    )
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
