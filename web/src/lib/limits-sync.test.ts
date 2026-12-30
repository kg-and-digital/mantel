import { describe, expect, it } from 'vitest'
import serverSource from '../../../pocketbase/pb_hooks/limits.js?raw'
import { LIMITS } from './limits'
import { THIRDS, UNITS } from './measurements'
import { THING_KINDS } from './things'

// The server's limits (pocketbase/pb_hooks/limits.js) run inside PocketBase; evaluate the same file here.
type ServerLimits = {
  LIMITS: Record<string, number | string>
  DETAILS: Record<string, Record<string, { type: string; values?: string[] }>>
}
const module = { exports: {} as ServerLimits }
new Function('module', '$os', serverSource)(module, { getenv: () => '' })
const server = module.exports

describe('browser and server limits match', () => {
  it('has the same numbers and dates', () => {
    const { notes, ...shared } = LIMITS
    expect(notes).toBe(20_000) // the notes field's own max in the schema
    expect(server.LIMITS).toEqual(shared)
  })

  it('allows the same details for every kind of thing', () => {
    for (const kind of THING_KINDS) {
      const allowed = server.DETAILS[kind.kind]
      if (kind.kind === 'measurement') {
        expect(Object.keys(allowed).sort()).toEqual([...THIRDS.map((t) => t.value), 'height', 'unit', 'width'].sort())
        expect(allowed.unit.values).toEqual(UNITS.map((u) => u.value))
        continue
      }
      expect(Object.keys(allowed)).toEqual(kind.fields.map((f) => f.key))
      for (const f of kind.fields) {
        const type = { text: 'text', date: 'date', money: 'money', choice: 'choice' }[f.type]
        expect(allowed[f.key].type, `${kind.kind}.${f.key}`).toBe(type)
        if (f.options) expect(allowed[f.key].values).toEqual(f.options.map((o) => o.value))
      }
    }
    expect(Object.keys(server.DETAILS.entry)).toEqual(['guarantee_until'])
  })
})
