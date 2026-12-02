import { AlertCircle, CheckCircle2, X } from 'lucide-react'

function Toast({ toast, onDismiss }) {
  if (!toast) return null
  const Icon = toast.type === 'error' ? AlertCircle : CheckCircle2

  return (
    <div className={`toast toast-${toast.type}`} role={toast.type === 'error' ? 'alert' : 'status'}>
      <Icon size={19} aria-hidden="true" />
      <span>{toast.message}</span>
      <button type="button" aria-label="Dismiss notification" onClick={onDismiss}><X size={17} /></button>
    </div>
  )
}

export default Toast
