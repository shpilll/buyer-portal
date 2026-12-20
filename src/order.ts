import order from '../materials/order.json' with { type: 'json' }

export { order }

export const stages = [
  { id: 'received', label: 'Заявка получена', mock: true },
  { id: 'matching', label: 'Подбор товаров', mock: false },
  { id: 'ready', label: 'Предложение готово', mock: true },
] as const

export type Stage = (typeof stages)[number]['id']
export const initialStage: Stage = 'matching'

export const readyInvoice = {
  number: `DEMO-${order.number}-READY`,
  filename: 'invoice-demo-ready.pdf',
  isTraining: true,
  note: 'Демонстрационный счёт. Не для реальных платежей.',
}

const invoices = {
  received: null,
  matching: order.invoice,
  ready: readyInvoice,
}

type Offer = {
  name: string
  unitPriceKopecks: number
  shippingEta: string | null
  mock?: true
}

export type Position = {
  id: number
  clientName: string
  quantity: number
  unit: string
  offer: Offer | null
}

const demoOffer: Offer = {
  name: 'Тройник ПВХ для наружной канализации DN160/110, 45°',
  unitPriceKopecks: 185000,
  shippingEta: '5–7 рабочих дней после оплаты',
  mock: true,
}

export function getLineTotal(position: Position) {
  return position.offer === null ? null : position.quantity * position.offer.unitPriceKopecks
}

export function getScenario(stage: Stage) {
  let matchedCount = 0
  let totalKopecks = 0

  const positions = order.items.map((item): Position => {
    let offer: Offer | null = null

    if (stage !== 'received') {
      if (item.status === 'matched' && item.supplierName !== null && item.unitPriceKopecks !== null) {
        offer = {
          name: item.supplierName,
          unitPriceKopecks: item.unitPriceKopecks,
          shippingEta: item.shippingEta?.replace(/(\d)-(\d)/g, '$1–$2') ?? null,
        }
      } else if (stage === 'ready' && item.id === 10) {
        offer = demoOffer
      }
    }

    const position = { id: item.id, clientName: item.clientName, quantity: item.quantity, unit: item.unit, offer }
    const lineTotal = getLineTotal(position)
    if (lineTotal !== null) {
      matchedCount += 1
      totalKopecks += lineTotal
    }
    return position
  })

  return {
    positions,
    matchedCount,
    totalKopecks: matchedCount === 0 ? null : totalKopecks,
    paymentStatus: order.paymentStatus,
    invoice: invoices[stage],
  }
}

const rubles = new Intl.NumberFormat('ru-RU')

export function formatKopecks(amount: number) {
  const whole = rubles.format(Math.trunc(amount / 100))
  const remainder = amount % 100
  return remainder === 0 ? whole : `${whole},${String(remainder).padStart(2, '0')}`
}
