import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { formatKopecks, getLineTotal, getScenario, initialStage, order, stages } from '../src/order.ts'

test('the initial scenario matches the source positions and exact kopeck totals', () => {
  const scenario = getScenario(initialStage)
  assert.equal(initialStage, 'matching')
  assert.equal(scenario.positions.length, order.totalCount)
  assert.equal(scenario.matchedCount, order.processedCount)
  assert.equal(scenario.totalKopecks, 13_178_600)
  assert.equal(scenario.totalKopecks, order.totalKopecks)

  for (const [index, position] of scenario.positions.entries()) {
    const source = order.items[index]
    assert.equal(position.id, source.id)
    assert.equal(position.clientName, source.clientName)
    assert.equal(position.quantity, source.quantity)
    assert.equal(position.unit, source.unit)
    assert.equal(position.offer?.name ?? null, source.supplierName)
    assert.equal(getLineTotal(position), source.lineTotalKopecks)
  }
  assert.equal(scenario.positions.at(-1).offer, null)
})

test('a received request has quantities and names, with no offers or amount', () => {
  const scenario = getScenario('received')
  assert.deepEqual(scenario.positions, order.items.map(({ id, clientName, quantity, unit }) => ({
    id, clientName, quantity, unit, offer: null,
  })))
  assert.ok(scenario.positions.every((position) => getLineTotal(position) === null))
  assert.equal(scenario.matchedCount, 0)
  assert.equal(scenario.totalKopecks, null)
})

test('the ready scenario adds a single marked mock offer without changing source offers', () => {
  const original = getScenario(initialStage)
  const ready = getScenario('ready')
  assert.equal(ready.matchedCount, 10)
  assert.deepEqual(ready.positions.slice(0, -1), original.positions.slice(0, -1))
  assert.deepEqual(ready.positions.filter(({ offer }) => offer?.mock).map(({ id }) => id), [10])
  assert.equal(ready.totalKopecks, 13_918_600)
  assert.deepEqual(getScenario(initialStage), original)
})

test('payment status is independent of stage', () => {
  for (const { id } of stages) {
    assert.equal(getScenario(id).paymentStatus, 'unpaid')
  }
})

test('each priced scenario uses its own static training invoice', () => {
  assert.equal(getScenario('received').invoice, null)
  assert.equal(getScenario('matching').invoice, order.invoice)
  const readyInvoice = getScenario('ready').invoice
  assert.equal(readyInvoice.filename, 'invoice-demo-ready.pdf')
  assert.notEqual(readyInvoice.number, order.invoice.number)

  for (const invoice of [order.invoice, readyInvoice]) {
    assert.equal(invoice.isTraining, true)
    const bytes = readFileSync(new URL(`../materials/${invoice.filename}`, import.meta.url))
    assert.equal(bytes.subarray(0, 5).toString('ascii'), '%PDF-')
  }
})

test('whole-kopeck arithmetic preserves fractional rubles and distinguishes zero from an unknown amount', () => {
  const position = { quantity: 3, offer: { unitPriceKopecks: 55 } }
  assert.equal(getLineTotal(position), 165)
  assert.equal(formatKopecks(getLineTotal(position)), '1,65')
  assert.equal(formatKopecks(105), '1,05')
  assert.equal(formatKopecks(13_178_600), '131\u00a0786')
  assert.equal(getLineTotal({ ...position, offer: { unitPriceKopecks: 0 } }), 0)
  assert.equal(getLineTotal({ ...position, offer: null }), null)
})
