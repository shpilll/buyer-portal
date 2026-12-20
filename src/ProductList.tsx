import { ArrowDown, ArrowDownUp, ArrowUp, Search, SlidersHorizontal, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { formatKopecks, getLineTotal } from './order'
import type { Position } from './order'
import ProductFilterPanel from './ProductFilterPanel'
import { defaultFilters, filterPositions, nextSort, rangeFields, readRange, sortPositions } from './productFilters'
import type { ProductFilters, ProductSort, SortColumn } from './productFilters'

const columns: { key: SortColumn; label: string; shortLabel?: string }[] = [
  { key: 'name', label: 'Ваша позиция / Предложение поставщика', shortLabel: 'Название' },
  { key: 'quantity', label: 'Кол-во' },
  { key: 'unitPrice', label: 'Цена, ₽' },
  { key: 'lineTotal', label: 'Сумма, ₽' },
  { key: 'shipping', label: 'Отгрузка' },
]

function keepUnitsWithNumber(name: string) {
  return name.replace(/(?<=\d) (?=(?:мм|см|м)(?:$|[\s,.;]))/gu, '\u00a0')
}

function priceText(amount: number | null, unavailableLabel: string) {
  if (amount !== null) return formatKopecks(amount)
  return (
    <>
      <span className="missing" aria-hidden="true">—</span>
      <span className="sr-only">{unavailableLabel}</span>
    </>
  )
}

export default function ProductList({ positions, filters, onFiltersChange }: {
  positions: Position[]
  filters: ProductFilters
  onFiltersChange: (filters: ProductFilters) => void
}) {
  const [sort, setSort] = useState<ProductSort>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)
  const filterButton = useRef<HTMLButtonElement>(null)
  const visiblePositions = sortPositions(filterPositions(positions, filters), sort)
  const activeRangeCount = rangeFields.filter(({ key }) => {
    const { min, max } = readRange(filters[key], key !== 'quantity')
    return min !== null || max !== null
  }).length
  const activeFilterCount = activeRangeCount + Number(filters.shipping !== '') + Number(filters.status !== '')

  return (
    <section className="products" aria-labelledby="products-title">
      <h2 id="products-title">Товарные позиции</h2>
      <div className="product-tools">
        <div className="product-search">
          <Search size={17} aria-hidden="true" />
          <input
            ref={searchInput}
            type="search"
            aria-label="Поиск по товарам"
            placeholder="Поиск товаров"
            value={filters.query}
            onChange={(event) => onFiltersChange({ ...filters, query: event.currentTarget.value })}
          />
          {filters.query && (
            <button type="button" className="search-clear" aria-label="Очистить поиск" onClick={() => {
              onFiltersChange({ ...filters, query: '' })
              searchInput.current?.focus()
            }}>
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          ref={filterButton}
          type="button"
          className="filter-toggle"
          aria-expanded={filtersOpen}
          aria-controls="product-filters"
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <SlidersHorizontal size={17} aria-hidden="true" />
          Фильтры{activeFilterCount > 0 && ` (${activeFilterCount})`}
        </button>
      </div>
      <ProductFilterPanel
        open={filtersOpen}
        filters={filters}
        onChange={onFiltersChange}
        onClose={() => {
          setFiltersOpen(false)
          filterButton.current?.focus()
        }}
      />
      <p className="product-count" role="status">Найдено: {visiblePositions.length} из {positions.length}</p>
      <p className="sr-only" id="sort-help">Нажатия меняют порядок: по возрастанию, по убыванию, исходный порядок.</p>
      <p className="sort-caption" aria-hidden="true">Сортировка</p>
      <table className="product-table" role="table" aria-labelledby="products-title">
        <colgroup>
          <col className="names-column" />
          <col className="quantity-column" />
          <col className="price-column" />
          <col className="amount-column" />
          <col className="shipping-column" />
        </colgroup>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map(({ key, label, shortLabel }) => {
              const direction = sort?.column === key ? sort.direction : undefined
              const Icon = direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ArrowDownUp

              return (
                <th scope="col" role="columnheader" key={key} aria-sort={direction}>
                  <button
                    type="button"
                    className="sort-button"
                    aria-describedby="sort-help"
                    onClick={() => setSort((current) => nextSort(current, key))}
                  >
                    <span className={shortLabel ? 'sort-long-label' : undefined}>{label}</span>
                    {shortLabel && <span className="sort-short-label">{shortLabel}</span>}
                    <Icon size={14} aria-hidden="true" />
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {visiblePositions.map((position) => {
            const { id, clientName, quantity, unit, offer } = position
            return (
              <tr key={id} role="row">
                <th
                  id={`position-${id}`}
                  tabIndex={offer === null ? -1 : undefined}
                  scope="row"
                  role="rowheader"
                  className="product-names"
                >
                  <span className="client-name">{keepUnitsWithNumber(clientName)}</span>
                  <span className="supplier-name">
                    <span className="sr-only">Предложение поставщика: </span>
                    {offer ? (
                      <>{keepUnitsWithNumber(offer.name)}{offer.mock && <span className="mock-tag">Мок</span>}</>
                    ) : <span className="pending-tag">Ожидает подбора</span>}
                  </span>
                </th>
                <td role="cell" className="product-quantity">
                  <span className="mobile-label" aria-hidden="true">Кол-во</span>
                  {quantity}&nbsp;{unit}
                </td>
                <td role="cell" className="product-price">
                  <span className="mobile-label" aria-hidden="true">Цена, ₽</span>
                  {priceText(offer?.unitPriceKopecks ?? null, 'Цена пока неизвестна')}
                </td>
                <td role="cell" className="product-amount">
                  <span className="mobile-label" aria-hidden="true">Сумма, ₽</span>
                  {priceText(getLineTotal(position), 'Сумма пока неизвестна')}
                </td>
                <td role="cell" className="product-shipping">
                  <span className="mobile-label" aria-hidden="true">Отгрузка</span>
                  {offer?.shippingEta ?? <span className="missing">Срок неизвестен</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {visiblePositions.length === 0 && (
        <div className="products-empty">
          <p>Позиции не найдены</p>
          <button type="button" className="filter-reset" onClick={() => {
            onFiltersChange(defaultFilters)
            searchInput.current?.focus()
          }}>Сбросить фильтры</button>
        </div>
      )}
    </section>
  )
}
