import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'

export default function CopyValue({ label, value }: { label: string; value: string }) {
  const [message, setMessage] = useState('')
  const copied = message === 'Скопировано'
  const Icon = copied ? Check : Copy

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 2200)
    return () => window.clearTimeout(timer)
  }, [message])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setMessage('Скопировано')
    } catch {
      setMessage('Скопируйте вручную')
    }
  }

  return (
    <span className="copy-value">
      {value}
      <button type="button" onClick={copy} aria-label={`Скопировать ${label}`} title={`Скопировать ${label}`}>
        <Icon size={16} aria-hidden="true" />
      </button>
      <span role="status">{message}</span>
    </span>
  )
}
