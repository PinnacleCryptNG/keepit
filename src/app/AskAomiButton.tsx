import { MessageCircle } from 'lucide-react'
import { useAomiPanel } from '@/lib/aomiPanel'

/** Header control. `compact` hides the label below the `sm` breakpoint. */
export function AskAomiButton({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  const panel = useAomiPanel()
  return (
    <button
      type="button"
      className={`btn btn-sm shrink-0 !min-h-[42px] gap-1.5 !px-2.5 sm:!px-3 ${className}`}
      aria-label="Ask Aomi"
      aria-expanded={panel.isOpen}
      aria-controls="ask-aomi"
      onClick={panel.open}
    >
      <MessageCircle size={16} strokeWidth={2.4} />
      <span className={compact ? 'hidden sm:inline' : undefined}>Ask Aomi</span>
    </button>
  )
}
