import { describe, it, expect } from 'vitest'
import { withOrigin, type WriteDb } from '@tekio/db'

// RFC 0037: a write is stamped with the build that made it. Production sends
// byte-identical rows to the ones it sent before the tagging, so it carries no
// `origin` key at all, not `origin: null`.
describe('withOrigin', () => {
  const stamp = (origin: string | null, row: object) => withOrigin({ origin } as WriteDb, row)

  it('is the identity function in production', () => {
    const row = { user_id: 'u', session_date: '2026-09-01' }
    const stamped = stamp(null, row)
    expect(stamped).toEqual(row)
    expect('origin' in stamped).toBe(false)
  })

  it('stamps staging and dev', () => {
    expect(stamp('staging', { user_id: 'u' })).toEqual({ user_id: 'u', origin: 'staging' })
    expect(stamp('dev', { user_id: 'u' })).toEqual({ user_id: 'u', origin: 'dev' })
  })
})
