import { CreditCard, Download, FileText } from 'lucide-react'
import { useRef } from 'react'
import CopyValue from './CopyValue'
import originalInvoiceUrl from '../materials/invoice-demo.pdf?url'
import readyInvoiceUrl from '../materials/invoice-demo-ready.pdf?url'
import { formatKopecks, order, readyInvoice } from './order'
import type { Stage, getScenario } from './order'

const summaryNotes: Record<Stage, string> = {
  received: 'Стоимость появится после подбора. Пока от вас ничего не требуется.',
  matching: 'Десятая позиция пока не включена. Итог изменится после подбора. Сейчас от вас ничего не требуется.',
  ready: 'Проверьте состав предложения и итоговую стоимость.',
}

const invoiceUrls = {
  [order.invoice.filename]: originalInvoiceUrl,
  [readyInvoice.filename]: readyInvoiceUrl,
}

export default function OrderSidebar({ stage, scenario }: { stage: Stage; scenario: ReturnType<typeof getScenario> }) {
  const { matchedCount, totalKopecks, paymentStatus, invoice } = scenario
  const { payer } = order
  const paymentDialog = useRef<HTMLDialogElement>(null)
  return (
    <aside className="sidebar" aria-label="Стоимость, счёт и реквизиты">
      <div className="sidebar-content">
        <section className="order-summary" aria-labelledby="summary-title" aria-live="polite">
          <h2 id="summary-title">
            {stage === 'matching' ? 'Предварительный итог' : stage === 'ready' ? 'Итог предложения' : 'Стоимость заявки'}
            {matchedCount > 0 && <span>за {matchedCount} позиций</span>}
          </h2>
          <p className={totalKopecks === null ? 'unpriced-total' : 'order-total'}>
            {totalKopecks === null ? 'Рассчитывается' : <>{formatKopecks(totalKopecks)}&nbsp;₽</>}
          </p>
          <p className="summary-note">{summaryNotes[stage]}</p>

          <div className="invoice">
            <dl className="payment">
              <dt>Статус оплаты</dt>
              <dd className="payment-state">{paymentStatus === 'unpaid' ? 'Не оплачено' : 'Оплачено'}</dd>
            </dl>
            {stage === 'ready' && paymentStatus === 'unpaid' && totalKopecks !== null && (
              <>
                <button type="button" className="demo-pay" aria-haspopup="dialog"
                  onClick={() => paymentDialog.current?.showModal()}>
                  Оплатить <CreditCard size={21} aria-hidden="true" />
                </button>
                <dialog ref={paymentDialog} className="payment-dialog" aria-labelledby="payment-title" aria-describedby="payment-description">
                  <h2 id="payment-title">Демонстрация оплаты</h2>
                  <p>Заявка №{order.number} · {matchedCount} позиций</p>
                  <strong>{formatKopecks(totalKopecks)}&nbsp;₽</strong>
                  <p id="payment-description">Это учебная заявка. Деньги не списываются, статус оплаты остаётся прежним.</p>
                  <form method="dialog">
                    <button className="demo-pay">Вернуться к заявке</button>
                  </form>
                </dialog>
              </>
            )}
            {invoice ? (
              <>
                <a className="invoice-download" href={invoiceUrls[invoice.filename]} download={invoice.filename} aria-describedby="invoice-note">
                  Скачать счёт PDF <Download size={21} aria-hidden="true" />
                </a>
                <p className="invoice-note" id="invoice-note">{invoice.note}</p>
              </>
            ) : (
              <div className="invoice-empty">
                <FileText size={20} aria-hidden="true" />
                <div>
                  <p className="invoice-empty-title">Счёт недоступен</p>
                  <p className="invoice-note">Счёт появится после подбора.</p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="payer" aria-labelledby="payer-title">
          <h2 id="payer-title">Реквизиты плательщика</h2>
          <dl className="payer-details">
            <div><dt>ИНН</dt><dd><CopyValue value={payer.inn} label="ИНН" /></dd></div>
            <div><dt>КПП</dt><dd><CopyValue value={payer.kpp} label="КПП" /></dd></div>
            <div><dt>Адрес</dt><dd>{payer.address}</dd></div>
            <div><dt>Почта</dt><dd>{payer.email}</dd></div>
          </dl>
          <p className="payer-note">{payer.note}</p>
        </section>
      </div>
    </aside>
  )
}
