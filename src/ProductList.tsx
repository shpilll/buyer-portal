import { formatKopecks, getLineTotal } from './order'
import type { Position } from './order'

function priceText(amount: number | null) {
  return amount === null ? <span className="missing" aria-label="Цена пока неизвестна">—</span> : formatKopecks(amount)
}

export default function ProductList({ positions }: { positions: Position[] }) {
  return (
    <section className="products" aria-labelledby="products-title">
      <h2 id="products-title">Товарные позиции</h2>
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
            <th scope="col" role="columnheader">Ваша позиция / Предложение поставщика</th>
            <th scope="col" role="columnheader">Кол-во</th>
            <th scope="col" role="columnheader">Цена, ₽</th>
            <th scope="col" role="columnheader">Сумма, ₽</th>
            <th scope="col" role="columnheader">Отгрузка</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {positions.map((position) => {
            const { id, clientName, quantity, unit, offer } = position
            return (
              <tr key={id} role="row">
                <th scope="row" role="rowheader" className="product-names">
                  <span className="client-name">{clientName}</span>
                  {offer ? (
                    <span className="supplier-name">
                      <span className="sr-only">Предложение поставщика </span>
                      {offer.name}{offer.mock && <span className="mock-tag">Мок</span>}
                    </span>
                  ) : <span className="supplier-name missing" aria-label="Предложение поставщика ещё не подобрано">—</span>}
                </th>
                <td role="cell" className="product-quantity">
                  <span className="mobile-label" aria-hidden="true">Кол-во</span>
                  {quantity}&nbsp;{unit}
                </td>
                <td role="cell" className="product-price">
                  <span className="mobile-label" aria-hidden="true">Цена, ₽</span>
                  {priceText(offer?.unitPriceKopecks ?? null)}
                </td>
                <td role="cell" className="product-amount">
                  <span className="mobile-label" aria-hidden="true">Сумма, ₽</span>
                  {priceText(getLineTotal(position))}
                </td>
                <td role="cell" className="product-shipping">
                  {offer ? (
                    <>
                      <span className="mobile-label" aria-hidden="true">Отгрузка</span>
                      {offer.shippingEta ?? 'Уточняется'}
                    </>
                  ) : <span className="pending-tag">Ожидает подбора</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
