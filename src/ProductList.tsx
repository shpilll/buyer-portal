import { ArrowDown, ArrowDownUp, ArrowUp, Search, SlidersHorizontal, X } from 'lucide-react'
import { useRef, useState, useSyncExternalStore } from 'react'
import { formatKopecks, getLineTotal } from './order'
import type { Position } from './order'
import ProductFilterPanel from './ProductFilterPanel'
import { defaultFilters, filterPositions, nextSort, normalizeName, rangeFields, readRange, sortPositions } from './productFilters'
import type { ProductFilters, ProductSort, SortColumn } from './productFilters'

const columns: { key: SortColumn; label: string; mobileLabel: string }[] = [
  { key: 'name', label: 'Ваша позиция / Предложение поставщика', mobileLabel: 'Наименование' },
  { key: 'quantity', label: 'Кол-во', mobileLabel: 'Количество' },
  { key: 'unitPrice', label: 'Цена, ₽', mobileLabel: 'Цена за ед.' },
  { key: 'lineTotal', label: 'Сумма, ₽', mobileLabel: 'Сумма позиции' },
  { key: 'shipping', label: 'Отгрузка', mobileLabel: 'Срок отгрузки' },
]

const mobileLayout = window.matchMedia('(max-width: 920px)')

function subscribeToLayout(callback: () => void) {
  mobileLayout.addEventListener('change', callback)
  return () => mobileLayout.removeEventListener('change', callback)
}

function isMobileLayout() {
  return mobileLayout.matches
}

function keepUnitsWithNumber(name: string) {
  return name.replace(/(?<=\d) (?=(?:мм|см|м)(?:$|[\s,.;]))/gu, '\u00a0')
}

function priceText(amount: number | null, unavailableLabel: string, withCurrency = false) {
  if (amount !== null) return `${formatKopecks(amount)}${withCurrency ? '\u00a0₽' : ''}`
  return (
    <>
      <span className="missing" aria-hidden="true">—</span>
      <span className="sr-only">{unavailableLabel}</span>
    </>
  )
}

function highlightedName(name: string, query: string) {
  const display = keepUnitsWithNumber(name)
  const term = normalizeName(query)
  if (!term) return display
  const normalized = normalizeName(name)
  const parts = []
  let start = 0
  let index = normalized.indexOf(term)
  while (index !== -1) {
    parts.push(display.slice(start, index), <mark key={index}>{display.slice(index, index + term.length)}</mark>)
    start = index + term.length
    index = normalized.indexOf(term, start)
  }
  return [...parts, display.slice(start)]
}

function supplierText(offer: Position['offer'], query: string) {
  if (offer === null) return <span className="pending-tag">Ожидает подбора</span>
  return <>{highlightedName(offer.name, query)}{offer.mock && <span className="mock-tag">Мок</span>}</>
}

function shippingText(offer: Position['offer']) {
  return offer?.shippingEta ?? <span className="missing">Срок неизвестен</span>
}

function MobileProductList({ positions, query }: { positions: readonly Position[]; query: string }) {
  return (
    <ol className="mobile-product-list" role="list" aria-labelledby="products-title">
      {positions.map((position) => {
        const { id, clientName, quantity, unit, offer } = position
        return (
          <li key={id} id={`position-${id}`} className="mobile-product" tabIndex={offer === null ? -1 : undefined}>
            <p className="mobile-product-label">Ваша позиция</p>
            <h3>{highlightedName(clientName, query)}</h3>
            <div className="mobile-offer">
              <p className="mobile-product-label">Предложение поставщика</p>
              <p>{supplierText(offer, query)}</p>
            </div>
            <dl className="mobile-product-facts">
              <div>
                <dt>Количество</dt>
                <dd>{quantity}&nbsp;{unit}</dd>
              </div>
              <div>
                <dt>Цена за ед.</dt>
                <dd>{priceText(offer?.unitPriceKopecks ?? null, 'Цена пока неизвестна', true)}</dd>
              </div>
              <div className="mobile-shipping">
                <dt>Срок отгрузки</dt>
                <dd>{shippingText(offer)}</dd>
              </div>
              <div className="mobile-line-total">
                <dt>Сумма</dt>
                <dd>{priceText(getLineTotal(position), 'Сумма пока неизвестна', true)}</dd>
              </div>
            </dl>
          </li>
        )
      })}
    </ol>
  )
}

export default function ProductList({ positions, filters, onFiltersChange }: {
  positions: Position[]
  filters: ProductFilters
  onFiltersChange: (filters: ProductFilters) => void
}) {
  const [sort, setSort] = useState<ProductSort>(null)
  const isMobile = useSyncExternalStore(subscribeToLayout, isMobileLayout)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)
  const filterButton = useRef<HTMLButtonElement>(null)
  const visiblePositions = sortPositions(filterPositions(positions, filters), sort)
  const ranges = rangeFields.map(({ key }) => readRange(filters[key], key !== 'quantity'))
  const activeRangeCount = ranges.filter(({ min, max }) => min !== null || max !== null).length
  const invalidFields = rangeFields.filter((_, index) => ranges[index].error).map(({ label }) => label)
  const activeFilterCount = activeRangeCount + Number(filters.shipping !== '') + Number(filters.status !== '')
  const isDescending = sort?.direction === 'descending'
  const DirectionIcon = isDescending ? ArrowDown : ArrowUp
  const candidates = filterPositions(positions, { ...filters, status: '' })
  const matched = candidates.filter(({ offer }) => offer !== null).length
  const statuses = [
    { value: '', label: 'Все', count: candidates.length },
    { value: 'matched', label: 'Подобраны', count: matched },
    { value: 'pending', label: 'Ожидают', count: candidates.length - matched },
  ] as const
  const activeFilters = rangeFields.flatMap(({ key, label }) => {
    const { min, max } = filters[key]
    if (!min && !max) return []
    const bounds = [min && `от ${min}`, max && `до ${max}`].filter(Boolean).join(' ')
    return [{ label: `${label} ${bounds}`, clear: () => onFiltersChange({ ...filters, [key]: defaultFilters[key] }) }]
  })
  if (filters.shipping) {
    activeFilters.push({
      label: filters.shipping === 'unknown' ? 'Срок неизвестен' : filters.shipping,
      clear: () => onFiltersChange({ ...filters, shipping: '' }),
    })
  }

  return (
    <section className="products" aria-labelledby="products-title">
      <h2 id="products-title">Товарные позиции</h2>
      <div className="quick-status" role="group" aria-label="Статус подбора">
        {statuses.map(({ value, label, count }) => (
          <button key={value} type="button" aria-pressed={filters.status === value}
            onClick={() => onFiltersChange({ ...filters, status: value })}>
            {label} {count}
          </button>
        ))}
      </div>
      <div className="product-tools">
        <div className="product-search">
          <Search size={17} aria-hidden="true" />
          <input
            ref={searchInput}
            type="search"
            aria-label="Поиск по товарам"
            placeholder="Поиск"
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
          aria-describedby={!filtersOpen && invalidFields.length ? 'filter-warning' : undefined}
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <SlidersHorizontal size={17} aria-hidden="true" />
          Фильтры{activeFilterCount > 0 && ` (${activeFilterCount})`}
        </button>
      </div>
      {!filtersOpen && invalidFields.length > 0 && (
        <p id="filter-warning" role="status" className="filter-error">
          Проверьте фильтры. Ошибка в диапазоне ({invalidFields.join(' / ')}). Эти условия не применены.
        </p>
      )}
      <ProductFilterPanel
        open={filtersOpen}
        filters={filters}
        onChange={onFiltersChange}
        onClose={() => {
          setFiltersOpen(false)
          filterButton.current?.focus()
        }}
      />
      {activeFilters.length > 0 && (
        <div className="active-filters">
          {activeFilters.map(({ label, clear }) => (
            <button type="button" key={label} aria-label={`Убрать фильтр ${label}`} onClick={() => {
              clear()
              filterButton.current?.focus({ preventScroll: true })
            }}>
              {label}<X size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      {isMobile && (
        <div className="mobile-product-sort">
          <label htmlFor="mobile-sort">Сортировка</label>
          <select id="mobile-sort" value={sort?.column ?? ''} onChange={(event) => {
            const column = columns.find(({ key }) => key === event.currentTarget.value)
            setSort((current) => column ? { column: column.key, direction: current?.direction ?? 'ascending' } : null)
          }}>
            <option value="">Как в заявке</option>
            {columns.map(({ key, mobileLabel }) => <option key={key} value={key}>{mobileLabel}</option>)}
          </select>
          {sort && <button
            type="button"
            className="mobile-sort-direction"
            aria-label={isDescending ? 'Сортировка по убыванию. Нажмите для сортировки по возрастанию' : 'Сортировка по возрастанию. Нажмите для сортировки по убыванию'}
            onClick={() => setSort((current) => current && {
              column: current.column,
              direction: current.direction === 'ascending' ? 'descending' : 'ascending',
            })}
          >
            <DirectionIcon size={16} aria-hidden="true" />
            <span>{isDescending ? 'Убывание' : 'Возрастание'}</span>
          </button>}
        </div>
      )}
      <p className="product-count" role="status">Найдено: {visiblePositions.length} из {positions.length}</p>
      {isMobile ? (
        <MobileProductList positions={visiblePositions} query={filters.query} />
      ) : (
        <>
          <p className="sr-only" id="sort-help">Нажатия меняют порядок: по возрастанию, по убыванию, исходный порядок.</p>
          <ProductTable positions={visiblePositions} query={filters.query} sort={sort} onSort={(column) => setSort((current) => nextSort(current, column))} />
        </>
      )}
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

function ProductTable({ positions, query, sort, onSort }: {
  query: string
  positions: readonly Position[]
  sort: ProductSort
  onSort: (column: SortColumn) => void
}) {
  return (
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
          {columns.map(({ key, label }) => {
            const direction = sort?.column === key ? sort.direction : undefined
            const Icon = direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ArrowDownUp

            return (
              <th scope="col" role="columnheader" key={key} aria-sort={direction}>
                <button
                  type="button"
                  className="sort-button"
                  aria-describedby="sort-help"
                  onClick={() => onSort(key)}
                >
                  <span>{label}</span>
                  <Icon size={14} aria-hidden="true" />
                </button>
              </th>
            )
          })}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {positions.map((position) => {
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
                <span className="client-name">{highlightedName(clientName, query)}</span>
                <span className="supplier-name">
                  <span className="sr-only">Предложение поставщика: </span>
                  {supplierText(offer, query)}
                </span>
              </th>
              <td role="cell" className="product-quantity">
                {quantity}&nbsp;{unit}
              </td>
              <td role="cell" className="product-price">
                {priceText(offer?.unitPriceKopecks ?? null, 'Цена пока неизвестна')}
              </td>
              <td role="cell" className="product-amount">
                {priceText(getLineTotal(position), 'Сумма пока неизвестна')}
              </td>
              <td role="cell" className="product-shipping">
                {shippingText(offer)}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
