import { cn, severityColor } from '@/lib/utils'
import { type AlertRecord } from '@/data/schema'
import { AlertTriangle, AlertCircle, Info, Zap, CheckCircle, ChevronRight } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { useDashboardStore } from '@/store/dashboardStore'

const SEVERITY_ICONS = {
  emergency: Zap,
  critical: AlertCircle,
  warning: AlertTriangle,
  info: Info,
}

const SEVERITY_BG = {
  emergency: 'border-critical/40 bg-critical/8',
  critical: 'border-critical/30 bg-critical/5',
  warning: 'border-warning/30 bg-warning/5',
  info: 'border-accent/20 bg-accent/5',
}

interface AlertCardProps {
  alert: AlertRecord
  compact?: boolean
}

export function AlertCard({ alert, compact = false }: AlertCardProps) {
  const { acknowledgeAlert } = useDashboardStore()
  const Icon = SEVERITY_ICONS[alert.severity]
  const color = severityColor(alert.severity)

  if (compact) {
    return (
      <div className={cn('flex items-start gap-3 p-3 rounded-lg border', SEVERITY_BG[alert.severity])}>
        <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color }} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-text-primary truncate">{alert.title}</p>
          <p className="text-xs text-text-muted mt-0.5">
            {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
          </p>
        </div>
        {!alert.acknowledged && (
          <div className="w-1.5 h-1.5 rounded-full shrink-0 mt-1" style={{ backgroundColor: color }} />
        )}
      </div>
    )
  }

  return (
    <div className={cn('card border p-4 space-y-3', SEVERITY_BG[alert.severity])}>
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="p-1.5 rounded-lg" style={{ backgroundColor: `${color}20` }}>
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-semibold text-text-primary leading-tight">{alert.title}</h4>
            <div className="flex items-center gap-1.5 shrink-0">
              {alert.aiGenerated && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-accent/10 text-accent border border-accent/20">AI</span>
              )}
              <span className="text-[10px] text-text-muted">
                {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Why */}
      <div>
        <p className="text-[11px] font-medium text-text-muted uppercase tracking-wider mb-1">Root Cause</p>
        <p className="text-xs text-text-secondary">{alert.why}</p>
      </div>

      {/* Impact */}
      <div>
        <p className="text-[11px] font-medium text-text-muted uppercase tracking-wider mb-1">Business Impact</p>
        <p className="text-xs text-text-secondary">{alert.businessImpact}</p>
      </div>

      {/* Action */}
      <div className="flex items-start gap-2 p-2.5 rounded-lg bg-elevated/60 border border-border">
        <ChevronRight className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color }} />
        <p className="text-xs font-medium text-text-primary">{alert.recommendedAction}</p>
      </div>

      {/* Footer */}
      {!alert.acknowledged && (
        <button
          onClick={() => acknowledgeAlert(alert.id, 'CEO')}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary border border-border rounded-lg hover:border-border/60 transition-colors"
        >
          <CheckCircle className="w-3.5 h-3.5" />
          Acknowledge
        </button>
      )}
      {alert.acknowledged && (
        <p className="text-[11px] text-text-muted text-center">Acknowledged by {alert.acknowledgedBy}</p>
      )}
    </div>
  )
}
