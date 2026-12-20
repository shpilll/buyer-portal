import { ArrowDown, Check, LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import OrderSidebar from './OrderSidebar'
import CopyValue from './CopyValue'
import ProductList from './ProductList'
import { getScenario, initialStage, order, stages } from './order'
import type { Stage } from './order'
import { defaultFilters, revealPosition } from './productFilters'

const demoDelayMs = 150
const loadingMessage = 'Обновляем заявку…'

function OrderOverview({ stage, requestedStage, onStageSelect, matchedCount, pendingPositionId, onRevealPending }: {
  stage: Stage
  requestedStage: Stage | null
  onStageSelect: (stage: Stage) => void
  matchedCount: number
  pendingPositionId?: number
  onRevealPending: () => void
}) {
  const currentIndex = stages.findIndex(({ id }) => id === stage)
  const positionCount = order.items.length

  return (
    <section className="overview" aria-labelledby="order-title">
      <div className="order-heading">
        <h1 id="order-title">Заявка №<CopyValue value={order.number} label="номер заявки" /></h1>
        <div className="buyer">
          <p className="buyer-name">{order.payer.name}</p>
          <p className="buyer-caption">Обработка заявки</p>
        </div>
      </div>

      <div className="stage-switcher">
        <h2 className="mobile-stage-title">Этапы обработки</h2>
        <div className="stage-messages">
          <p id="stage-hint" className={requestedStage === null ? undefined : 'stage-message-hidden'}>
            <strong>Демо-режим.</strong> Выберите этап, чтобы посмотреть сценарий.
          </p>
          <p aria-hidden="true" className={requestedStage === null ? 'stage-message-hidden' : 'stage-loading'}>
            {loadingMessage}
          </p>
        </div>
        <ol className="steps" role="list" aria-label="Этапы обработки заявки" aria-describedby="stage-hint">
          {stages.map(({ id, label }, index) => {
            const isComplete = index < currentIndex
            const isCurrent = id === stage
            return (
              <li key={id} className={isComplete ? 'step complete' : isCurrent ? 'step current' : 'step'}>
                <button
                  type="button"
                  className="step-button"
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-disabled={isCurrent || requestedStage !== null ? true : undefined}
                  onClick={() => onStageSelect(id)}
                >
                  <span className="step-indicator" aria-hidden="true">
                    <span className="step-marker">{isComplete && <Check strokeWidth={2.5} />}</span>
                    {id === requestedStage && (
                      <span className="step-spinner"><LoaderCircle /></span>
                    )}
                  </span>
                  <span className="step-label">{label}</span>
                  {!isCurrent && <span className="sr-only">{isComplete ? 'Этап завершён' : 'Предстоящий этап'}</span>}
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="selection-progress" aria-live="polite">
        <div className="progress-caption">
          <h2 id="progress-title">{matchedCount} из {positionCount} позиций подобраны</h2>
          <p>
            {stage === 'matching' && pendingPositionId !== undefined ? (
              <a className="pending-link" href={`#position-${pendingPositionId}`} onClick={(event) => {
                if (!event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey) onRevealPending()
              }}>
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
  const [filters, setFilters] = useState(defaultFilters)
  const [{ stage, requestedStage }, setSelection] = useState<{ stage: Stage; requestedStage: Stage | null }>({
    stage: initialStage,
    requestedStage: null,
  })

  useEffect(() => {
    if (requestedStage === null) return

    const timer = window.setTimeout(() => {
      setSelection({ stage: requestedStage, requestedStage: null })
    }, demoDelayMs)

    return () => window.clearTimeout(timer)
  }, [requestedStage])

  function selectStage(nextStage: Stage) {
    setSelection((current) => current.requestedStage !== null || current.stage === nextStage
      ? current
      : { ...current, requestedStage: nextStage })
  }

  const scenario = getScenario(stage)
  const pendingPosition = scenario.positions.find(({ offer }) => offer === null)

  function revealPending() {
    if (!pendingPosition) return
    const updatedFilters = revealPosition(pendingPosition, filters)
    if (updatedFilters === filters) return

    // The target must be rendered before the browser follows the fragment link.
    flushSync(() => setFilters(updatedFilters))
  }

  return (
    <div className="page">
      <header className="site-header">
        <p className="wordmark">Кабинет покупателя<span aria-hidden="true">.</span></p>
      </header>

      <p className="sr-only" role="status" aria-live="polite">
        {requestedStage !== null ? loadingMessage : ''}
      </p>
      <main className="order-layout" aria-busy={requestedStage !== null}>
        <OrderOverview
          stage={stage}
          requestedStage={requestedStage}
          onStageSelect={selectStage}
          matchedCount={scenario.matchedCount}
          pendingPositionId={pendingPosition?.id}
          onRevealPending={revealPending}
        />
        <OrderSidebar stage={stage} scenario={scenario} />
        <ProductList positions={scenario.positions} filters={filters} onFiltersChange={setFilters} />
      </main>
    </div>
  )
}
