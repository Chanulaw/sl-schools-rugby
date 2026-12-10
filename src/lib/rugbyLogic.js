// Pure rugby domain logic (shared by UI components and automated unit tests).

export function playerPoints(p) {
  return (
    (Number(p?.tries) || 0) * 5 +
    (Number(p?.conversions) || 0) * 2 +
    (Number(p?.penalties) || 0) * 3 +
    (Number(p?.dropGoals) || 0) * 3
  )
}

export function kickingPoints(p) {
  return (
    (Number(p?.conversions) || 0) * 2 +
    (Number(p?.penalties) || 0) * 3 +
    (Number(p?.dropGoals) || 0) * 3
  )
}

// Standard Rugby Union Starting XV layout (x%, y% on a vertical pitch)
export const XV_SLOTS = [
  { num: 1, short: 'LHP', position: 'Loosehead Prop', x: 24, y: 12 },
  { num: 2, short: 'HK', position: 'Hooker', x: 50, y: 10 },
  { num: 3, short: 'THP', position: 'Tighthead Prop', x: 76, y: 12 },
  { num: 4, short: 'LK', position: 'Lock', x: 37, y: 24 },
  { num: 5, short: 'LK', position: 'Lock', x: 63, y: 24 },
  { num: 6, short: 'BF', position: 'Blindside Flanker', x: 20, y: 36 },
  { num: 8, short: 'N8', position: 'Number 8', x: 50, y: 38 },
  { num: 7, short: 'OF', position: 'Openside Flanker', x: 80, y: 36 },
  { num: 9, short: 'SH', position: 'Scrum-half', x: 34, y: 52 },
  { num: 10, short: 'FH', position: 'Fly-half', x: 58, y: 56 },
  { num: 12, short: 'IC', position: 'Inside Centre', x: 42, y: 69 },
  { num: 13, short: 'OC', position: 'Outside Centre', x: 66, y: 72 },
  { num: 11, short: 'LW', position: 'Wing', x: 15, y: 78 },
  { num: 14, short: 'RW', position: 'Wing', x: 85, y: 78 },
  { num: 15, short: 'FB', position: 'Fullback', x: 50, y: 89 },
]

export function assignSquadToPitch(squad) {
  const used = new Set()
  const bySlot = {}

  // Pass 1: exact jersey number match (1-15)
  for (const slot of XV_SLOTS) {
    const hit = squad.find((p) => !used.has(p.id) && Number(p.number) === slot.num)
    if (hit) {
      bySlot[slot.num] = hit
      used.add(hit.id)
    }
  }

  // Pass 2: fallback by position for players without a 1-15 jersey number
  for (const slot of XV_SLOTS) {
    if (bySlot[slot.num]) continue
    const hit = squad.find(
      (p) =>
        !used.has(p.id) &&
        !(Number(p.number) >= 16) &&
        (p.position || '').toLowerCase() === slot.position.toLowerCase(),
    )
    if (hit) {
      bySlot[slot.num] = hit
      used.add(hit.id)
    }
  }

  const bench = squad
    .filter((p) => !used.has(p.id))
    .sort((a, b) => (Number(a.number) || 99) - (Number(b.number) || 99))

  return { bySlot, bench }
}
