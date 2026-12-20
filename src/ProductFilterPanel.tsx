import { getScenario } from './order'
import { defaultFilters, rangeFields, readRange } from './productFilters'
import type { ProductFilters } from './productFilters'

const shippingOptions = [...new Set(
  getScenario('ready').positions.flatMap(({ offer }) => offer?.shippingEta ? [offer.shippingEta] : []),
)]

export default function ProductFilterPanel({ open, filters, onChange, onClose }: {
  open: boolean
  filters: ProductFilters
  onChange: (filters: ProductFilters) => void
  onClose: () => void
}) {
  return (
    <div
      className="product-filter-panel"
      id="product-filters"
      hidden={!open}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
    >
      <div className="filter-fields">
        {rangeFields.map(({ key, label }) => {
          const range = filters[key]
          const isMoney = key !== 'quantity'
          const { error } = readRange(range, isMoney)
          const errorId = `filter-${key}-error`
          return (
            <fieldset key={key} className="filter-range">
              <legend>{label}</legend>
              <div className="filter-bounds">
                {(['min', 'max'] as const).map((bound) => (
                  <label key={bound}>
                    <span>{bound === 'min' ? 'От' : 'До'}</span>
                    <input
                      type="text"
                      inputMode={isMoney ? 'decimal' : 'numeric'}
                      value={range[bound]}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? errorId : undefined}
                      onChange={(event) => onChange({
                        ...filters,
                        [key]: { ...range, [bound]: event.currentTarget.value },
                      })}
                    />
                  </label>
                ))}
              </div>
              {error && <p className="filter-error" role="status" id={errorId}>{error} Диапазон не применён.</p>}
            </fieldset>
          )
        })}
        <label className="filter-select">
          <span>Срок отгрузки</span>
          <select value={filters.shipping} onChange={(event) => onChange({ ...filters, shipping: event.currentTarget.value })}>
            <option value="">Все сроки</option>
            {shippingOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            <option value="unknown">Срок неизвестен</option>
          </select>
        </label>
        <label className="filter-select">
          <span>Статус позиции</span>
          <select value={filters.status} onChange={(event) => {
            const value = event.currentTarget.value
            onChange({ ...filters, status: value === 'matched' || value === 'pending' ? value : '' })
          }}>
            <option value="">Все</option>
            <option value="matched">Подобранные</option>
            <option value="pending">Ожидающие подбора</option>
          </select>
        </label>
      </div>
      <button className="filter-reset" type="button" onClick={() => onChange(defaultFilters)}>Сбросить фильтры</button>
    </div>
  )
}
