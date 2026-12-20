import { getLineTotal } from './order.ts'
import type { Position } from './order.ts'

export const rangeFields = [
  { key: 'quantity', label: 'Количество' },
  { key: 'unitPrice', label: 'Цена за единицу, ₽' },
  { key: 'lineTotal', label: 'Сумма позиции, ₽' },
] as const

type RangeKey = (typeof rangeFields)[number]['key']
export type Range = { min: string; max: string }

export type ProductFilters = Record<RangeKey, Range> & {
  query: string
  shipping: string
  status: '' | 'matched' | 'pending'
}

const emptyRange: Range = { min: '', max: '' }

export const defaultFilters: ProductFilters = {
  query: '',
  quantity: emptyRange,
  unitPrice: emptyRange,
  lineTotal: emptyRange,
  shipping: '',
  status: '',
}

export type SortColumn = 'name' | RangeKey | 'shipping'
export type ProductSort = { column: SortColumn; direction: 'ascending' | 'descending' } | null

function parseBound(input: string, money: boolean) {
  const text = input.replace(/\s/gu, '')
  if (text === '') return null

  const parts = money ? /^(\d+)(?:[,.](\d{0,2}))?$/u.exec(text) : /^(\d+)$/u.exec(text)
  if (!parts) return NaN

  const value = money
    ? Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0'))
    : Number(parts[1])
  return Number.isSafeInteger(value) ? value : NaN
}

export function readRange(range: Range, money: boolean) {
  const min = parseBound(range.min, money)
  const max = parseBound(range.max, money)

  if (Number.isNaN(min) || Number.isNaN(max)) {
    return { min: null, max: null, error: money ? 'Укажите сумму с точностью до копеек.' : 'Укажите целое количество.' }
  }
  if (min !== null && max !== null && min > max) {
    return { min: null, max: null, error: 'Начало диапазона больше конца.' }
  }
  return { min, max, error: null }
}

function inRange(value: number | null, range: Range, money: boolean) {
  const { min, max } = readRange(range, money)
  if (min === null && max === null) return true
  return value !== null && (min === null || value >= min) && (max === null || value <= max)
}

export function normalizeName(text: string) {
  return text.trim().toLocaleLowerCase('ru').replace(/\s+/gu, ' ')
}

function filterMatches(position: Position, filters: ProductFilters) {
  const { offer } = position
  const query = normalizeName(filters.query)
  const shipping = offer?.shippingEta ?? 'unknown'

  return {
    query: query === '' || [position.clientName, offer?.name ?? ''].some((name) => normalizeName(name).includes(query)),
    quantity: inRange(position.quantity, filters.quantity, false),
    unitPrice: inRange(offer?.unitPriceKopecks ?? null, filters.unitPrice, true),
    lineTotal: inRange(getLineTotal(position), filters.lineTotal, true),
    shipping: filters.shipping === '' || filters.shipping === shipping,
    status: filters.status === '' || filters.status === (offer ? 'matched' : 'pending'),
  }
}

export function filterPositions(positions: readonly Position[], filters: ProductFilters) {
  return positions.filter((position) => Object.values(filterMatches(position, filters)).every(Boolean))
}

export function revealPosition(position: Position, filters: ProductFilters): ProductFilters {
  const matches = filterMatches(position, filters)
  if (Object.values(matches).every(Boolean)) return filters

  return {
    query: matches.query ? filters.query : '',
    quantity: matches.quantity ? filters.quantity : emptyRange,
    unitPrice: matches.unitPrice ? filters.unitPrice : emptyRange,
    lineTotal: matches.lineTotal ? filters.lineTotal : emptyRange,
    shipping: matches.shipping ? filters.shipping : '',
    status: matches.status ? filters.status : '',
  }
}

const sortValues: Record<SortColumn, (position: Position) => string | number | null> = {
  name: (position) => position.clientName,
  quantity: (position) => position.quantity,
  unitPrice: (position) => position.offer?.unitPriceKopecks ?? null,
  lineTotal: getLineTotal,
  shipping: (position) => position.offer?.shippingEta ?? null,
}

const collator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' })

export function sortPositions(positions: readonly Position[], sort: ProductSort) {
  if (sort === null) return positions

  const value = sortValues[sort.column]
  return positions.toSorted((first, second) => {
    const a = value(first)
    const b = value(second)
    if (a === null) return b === null ? 0 : 1
    if (b === null) return -1

    const comparison = typeof a === 'number' && typeof b === 'number'
      ? a - b
      : collator.compare(String(a), String(b))
    return sort.direction === 'ascending' ? comparison : -comparison
  })
}

export function nextSort(current: ProductSort, column: SortColumn): ProductSort {
  if (current?.column !== column) return { column, direction: 'ascending' }
  return current.direction === 'ascending' ? { column, direction: 'descending' } : null
}
