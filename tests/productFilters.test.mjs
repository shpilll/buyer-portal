import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getScenario } from '../src/order.ts'
import { defaultFilters, filterPositions, nextSort, readRange, revealPosition, sortPositions } from '../src/productFilters.ts'

const ids = (positions) => positions.map(({ id }) => id)
const matching = getScenario('matching').positions

test('search matches client and supplier names without case or whitespace sensitivity', () => {
  assert.deepEqual(ids(filterPositions(matching, { ...defaultFilters, query: '  ТрУбА  нпвх ' })), [1, 2])
  assert.deepEqual(ids(filterPositions(matching, { ...defaultFilters, query: 'SINIKON' })), [1])
  assert.deepEqual(ids(filterPositions(matching, { ...defaultFilters, query: 'несуществующая позиция' })), [])
})

test('amount ranges use exact inclusive kopeck bounds and omit unpriced positions', () => {
  assert.deepEqual(readRange({ min: '1 850,01', max: '1851.1' }, true), {
    min: 185001, max: 185110, error: null,
  })
  assert.ok(readRange({ min: '2.5', max: '' }, false).error)
  assert.ok(readRange({ min: '9', max: '2' }, false).error)
  assert.deepEqual(ids(filterPositions(matching, {
    ...defaultFilters,
    unitPrice: { min: '905,00', max: '' },
    lineTotal: { min: '', max: '5 880,00' },
  })), [5])
  assert.deepEqual(ids(filterPositions(matching, { ...defaultFilters, unitPrice: { min: '0', max: '' } })), ids(matching).slice(0, -1))
})

test('all criteria combine with sorting across the three scenarios without changing order data', () => {
  const filters = {
    ...defaultFilters,
    query: 'тройник',
    quantity: { min: '4', max: '10' },
    unitPrice: { min: '900', max: '2000' },
    lineTotal: { min: '5000', max: '9000' },
    shipping: '5–7 рабочих дней после оплаты',
    status: 'matched',
  }
  for (const [stage, expected] of [['received', []], ['matching', []], ['ready', [10]]]) {
    const scenario = getScenario(stage)
    const snapshot = structuredClone(scenario)
    assert.deepEqual(ids(sortPositions(filterPositions(scenario.positions, filters), { column: 'unitPrice', direction: 'descending' })), expected)
    assert.deepEqual(scenario, snapshot)
  }
  const missingShipping = { ...defaultFilters, shipping: 'unknown', status: 'pending' }
  assert.deepEqual(ids(filterPositions(matching, missingShipping)), [10])
  assert.deepEqual(ids(filterPositions(getScenario('ready').positions, missingShipping)), [])
})

test('sorting cycles and places unknown numeric and shipping values last in both directions', () => {
  const asc = nextSort(null, 'quantity')
  const desc = nextSort(asc, 'quantity')
  assert.deepEqual(ids(sortPositions(matching, asc)), [9, 10, 5, 1, 7, 4, 8, 3, 6, 2])
  assert.deepEqual(ids(sortPositions(matching, desc)), [2, 6, 3, 4, 8, 1, 7, 5, 10, 9])
  assert.deepEqual(ids(sortPositions(matching, nextSort(desc, 'quantity'))), ids(matching))
  assert.deepEqual(nextSort(desc, 'name'), { column: 'name', direction: 'ascending' })
  for (const [column, firstAscending, firstDescending] of [['unitPrice', 7, 9], ['lineTotal', 7, 8], ['shipping', 1, 8]]) {
    for (const [direction, first] of [['ascending', firstAscending], ['descending', firstDescending]]) {
      const sorted = ids(sortPositions(matching, { column, direction }))
      assert.equal(sorted[0], first)
      assert.equal(sorted.at(-1), 10)
    }
  }
  assert.equal(sortPositions(matching, { column: 'name', direction: 'ascending' })[0].id, 7)
})

test('jumping to a hidden pending position resets only the criteria excluding it', () => {
  const pending = matching.at(-1)
  const filters = {
    ...defaultFilters,
    query: 'SINIKON',
    quantity: { min: '3', max: '8' },
    unitPrice: { min: '0', max: '' },
    lineTotal: { min: '', max: '10000' },
    shipping: 'unknown',
    status: 'matched',
  }
  assert.deepEqual(filterPositions(matching, filters), [])
  const updated = revealPosition(pending, filters)
  assert.deepEqual(updated, { ...defaultFilters, quantity: filters.quantity, shipping: 'unknown' })
  assert.deepEqual(ids(filterPositions(matching, updated)), [10])
  assert.equal(revealPosition(pending, updated), updated)
})
