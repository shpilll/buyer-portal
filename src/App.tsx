import { ArrowDown, Check, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import OrderSidebar from './OrderSidebar'
import ProductList from './ProductList'
import { getScenario, initialStage, order, stages } from './order'
import type { Stage } from './order'

function OrderOverview({ stage, matchedCount, pendingPositionId }: {
  stage: Stage
  matchedCount: number
  pendingPositionId?: number
}) {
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
        {stages.map(({ id, label }, index) => {
          const isComplete = index < currentIndex
          const isCurrent = id === stage
          return (
            <li
              key={id}
              className={isComplete ? 'step complete' : isCurrent ? 'step current' : 'step'}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span className="step-marker" aria-hidden="true">
                {isComplete && <Check strokeWidth={2.5} />}
              </span>
              <span>{label}</span>
              {!isCurrent && <span className="sr-only">{isComplete ? 'Этап завершён' : 'Предстоящий этап'}</span>}
            </li>
          )
        })}
      </ol>

      <div className="selection-progress" aria-live="polite">
        <div className="progress-caption">
          <h2 id="progress-title">{matchedCount} из {positionCount} позиций подобраны</h2>
          <p>
            {stage === 'matching' && pendingPositionId !== undefined ? (
              <a className="pending-link" href={`#position-${pendingPositionId}`}>
                Одна позиция ожидает подбора
                <span className="sr-only"> — перейти к позиции</span>
                <ArrowDown size={16} aria-hidden="true" />
              </a>
            ) : stage === 'received' ? 'Подбор ещё не начался' : 'Все позиции включены в предложение'}
          </p>
        </div>
        <progress aria-labelledby="progress-title" value={matchedCount} max={positionCount} />
      </div>
    </section>
  )
}

export default function App() {
  const [stage, setStage] = useState<Stage>(initialStage)
  const scenario = getScenario(stage)
  const isMock = stages.some(({ id, mock }) => id === stage && mock)
  const pendingPositionId = scenario.positions.find(({ offer }) => offer === null)?.id

  return (
    <div className="page">
      <header className="site-header">
        <p className="wordmark">Кабинет покупателя<span aria-hidden="true">.</span></p>
        <label className="scenario-control">
          <span className="scenario-label">Демо-сценарий</span>
          <span className="scenario-field">
            <select value={stage} onChange={(event) => {
              const selected = stages.find(({ id }) => id === event.currentTarget.value)
              if (selected) setStage(selected.id)
            }}>
              {stages.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
            <ChevronDown size={18} aria-hidden="true" />
          </span>
        </label>
      </header>

      <main className="order-layout">
        {isMock && <p className="demo-notice">Демонстрационный сценарий · Моковые данные</p>}
        <OrderOverview stage={stage} matchedCount={scenario.matchedCount} pendingPositionId={pendingPositionId} />
        <OrderSidebar stage={stage} scenario={scenario} />
        <ProductList positions={scenario.positions} />
      </main>
    </div>
  )
}
