import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import OrderSidebar from './OrderSidebar'
import ProductList from './ProductList'
import { getScenario, initialStage, order, stages } from './order'
import type { Stage } from './order'

const progressNotes: Record<Stage, string> = {
  received: 'Подбор ещё не начался',
  matching: 'Одна позиция ожидает подбора',
  ready: 'Все позиции включены в предложение',
}

function OrderOverview({ stage, matchedCount }: { stage: Stage; matchedCount: number }) {
  const currentIndex = stages.findIndex(({ id }) => id === stage)
  const positionCount = order.items.length

  return (
    <section className="overview" aria-labelledby="order-title">
      <div className="order-heading">
        <h1 id="order-title">Заявка №{order.number}</h1>
        <div className="buyer">
          <p className="buyer-name">{order.payer.name}</p>
          <p className="buyer-caption">Обработка заявки</p>
        </div>
      </div>

      <ol className="steps" role="list" aria-label="Этапы обработки заявки">
        {stages.map(({ id, label }, index) => (
          <li
            key={id}
            className={index < currentIndex ? 'step complete' : index === currentIndex ? 'step current' : 'step'}
            aria-current={id === stage ? 'step' : undefined}
          >
            <span className="step-marker" aria-hidden="true" />
            <span>{label}</span>
          </li>
        ))}
      </ol>

      <div className="selection-progress" aria-live="polite">
        <div className="progress-caption">
          <h2 id="progress-title">{matchedCount} из {positionCount} позиций подобраны</h2>
          <p>{progressNotes[stage]}</p>
        </div>
        <progress aria-labelledby="progress-title" value={matchedCount} max={positionCount} />
      </div>
    </section>
  )
}

export default function App() {
  const [stage, setStage] = useState<Stage>(initialStage)
  const scenario = getScenario(stage)
  const isMock = stage !== initialStage

  return (
    <div className="page">
      <header className="site-header">
        <p className="wordmark">Кабинет покупателя<span aria-hidden="true">.</span></p>
        <label className="scenario-control">
          <span>Демо-сценарий</span>
          <ChevronDown size={20} aria-hidden="true" />
          <select value={stage} onChange={(event) => {
            const selected = stages.find(({ id }) => id === event.currentTarget.value)
            if (selected) setStage(selected.id)
          }}>
            {stages.map(({ id, label, mock }) => (
              <option key={id} value={id}>{label}{mock ? ' (мок)' : ' (исходный)'}</option>
            ))}
          </select>
        </label>
      </header>

      <main className="order-layout">
        {isMock && <p className="demo-notice">Демонстрационный сценарий · Моковые данные</p>}
        <OrderOverview stage={stage} matchedCount={scenario.matchedCount} />
        <OrderSidebar stage={stage} scenario={scenario} />
        <ProductList positions={scenario.positions} />
      </main>
    </div>
  )
}
