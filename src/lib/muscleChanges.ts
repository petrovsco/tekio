import type { MuscleState } from '@tekio/core'

export interface MuscleChange {
  name: string
  before: number
  after: number
}

/** The muscles a finish moves, most moved first: weighted sets in the muscle
 *  window before the entry and with it, the same count Home's map shades. */
export function muscleChanges(before: MuscleState[], after: MuscleState[]): MuscleChange[] {
  const was = new Map(before.map(m => [m.name, m.sets]))
  return after
    .map(m => ({ name: m.name, before: was.get(m.name) ?? 0, after: m.sets }))
    .filter(c => c.after - c.before > 1e-9)
    .sort((a, b) => (b.after - b.before) - (a.after - a.before) || a.name.localeCompare(b.name))
}
