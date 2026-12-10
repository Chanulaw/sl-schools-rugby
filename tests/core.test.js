import test from 'node:test'
import assert from 'node:assert/strict'
import { parseCsv, toCsv } from '../src/lib/csv.js'
import { playerPoints, kickingPoints, assignSquadToPitch, XV_SLOTS } from '../src/lib/rugbyLogic.js'

test('playerPoints calculates rugby union scoring accurately', () => {
  const player = { tries: 4, conversions: 18, penalties: 9, dropGoals: 1 }
  // 4*5 + 18*2 + 9*3 + 1*3 = 20 + 36 + 27 + 3 = 86
  assert.equal(playerPoints(player), 86)
  assert.equal(kickingPoints(player), 66)
  assert.equal(playerPoints({}), 0)
})

test('parseCsv and toCsv round-trip quoted values, commas, and BOM', () => {
  const headers = ['teamA', 'teamB', 'venue']
  const rows = [
    { teamA: 'Royal College', teamB: 'Trinity College', venue: 'Longden Place, Colombo' },
    { teamA: 'St. Peter’s College', teamB: 'Isipathana "Green" College', venue: 'Havelock Park' },
  ]
  const csv = toCsv(headers, rows)
  assert.ok(csv.startsWith('\uFEFF'), 'includes UTF-8 BOM for Excel')

  const parsed = parseCsv(csv)
  assert.equal(parsed.length, 2)
  assert.equal(parsed[0].teama, 'Royal College')
  assert.equal(parsed[0].venue, 'Longden Place, Colombo')
  assert.equal(parsed[1].teamb, 'Isipathana "Green" College')
})

test('assignSquadToPitch matches jersey numbers first, falls back to position, and places 16+ on bench', () => {
  assert.equal(XV_SLOTS.length, 15)
  const squad = [
    { id: 'p1', name: 'Kavindu', number: 10, position: 'Fly-half' },
    { id: 'p2', name: 'Sahan', number: '', position: 'Hooker' },
    { id: 'p3', name: 'Bench Prop', number: 17, position: 'Loosehead Prop' },
    { id: 'p4', name: 'Extra Wing', number: 22, position: 'Wing' },
  ]
  const { bySlot, bench } = assignSquadToPitch(squad)
  assert.equal(bySlot[10]?.id, 'p1')
  assert.equal(bySlot[2]?.id, 'p2')
  assert.equal(bySlot[1], undefined, 'jersey 17 should stay on bench, not fill slot 1')
  assert.deepEqual(
    bench.map((p) => p.id),
    ['p3', 'p4'],
  )
})
