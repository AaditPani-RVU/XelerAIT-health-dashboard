import { cn, formatINR, formatDelta } from '@/lib/utils'
import { Sparkline } from '@/components/charts/Sparkline'
import { TrendingUp, TrendingDown, Minus, AlertTriangle } from 'lucide-react'

interface KPICardProps {
  label: string
  value: string | number
  unit?: string
  delta?: number
  deltaLabel?: string
  sparkData?: number[]
  sparkColor?: string
  accent?: boolean
  alert?: boolean
  alertLevel?: 'warning' | 'critical'
  sublabel?: string
  className?: string
  valuePrefix?: string
}

export function KPICard({
  label, value, unit, delta, deltaLabel, sparkData, sparkColor,
  accent = false, alert = false, alertLevel = 'warning', sublabel, className, valuePrefix,
}: KPICardProps) {
  const deltaPositive = delta !== undefined && delta > 0
  const deltaNegative = delta !== undefined && delta < 0
  const deltaColor = deltaPositive ? 'text-positive' : deltaNegative ? 'text-critical' : 'text-text-secondary'

  const alertColor = alertLevel === 'critical' ? 'border-critical/30 bg-critical/5' : 'border-warning/30 bg-warning/5'

  return (
    <div className={cn(
      'card card-hover p-4 flex flex-col gap-3 relative overflow-hidden',
      accent && 'border-accent/20',
      alert && alertColor,
      className,
    )}>
      {/* Top row */}
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium text-text-secondary uppercase tracking-wider leading-tight">{label}</span>
        {alert && (
          <AlertTriangle className={cn('w-3.5 h-3.5 shrink-0', alertLevel === 'critical' ? 'text-critical' : 'text-warning')} />
        )}
      </div>

      {/* Value */}
      <div className="flex items-baseline gap-1.5">
        {valuePrefix && <span className={cn('text-sm font-semibold', accent ? 'text-accent' : 'text-text-secondary')}>{valuePrefix}</span>}
        <span className={cn('kpi-number text-2xl font-bold', accent ? 'text-accent' : 'text-text-primary')}>
          {value}
        </span>
        {unit && <span className="text-sm text-text-secondary">{unit}</span>}
      </div>

      {/* Delta */}
      {delta !== undefined && (
        <div className={cn('flex items-center gap-1 text-xs font-medium', deltaColor)}>
          {deltaPositive && <TrendingUp className="w-3 h-3" />}
          {deltaNegative && <TrendingDown className="w-3 h-3" />}
          {delta === 0 && <Minus className="w-3 h-3" />}
          <span>{formatDelta(delta)}</span>
          {deltaLabel && <span className="text-text-muted font-normal">{deltaLabel}</span>}
        </div>
      )}

      {sublabel && <p className="text-xs text-text-muted">{sublabel}</p>}

      {/* Sparkline */}
      {sparkData && sparkData.length > 0 && (
        <div className="mt-auto -mx-4 -mb-4">
          <Sparkline data={sparkData} color={sparkColor ?? (accent ? '#06B6D4' : '#475569')} height={44} />
        </div>
      )}

      {/* Accent glow dot */}
      {accent && (
        <div className="absolute top-3 right-3 w-1.5 h-1.5 rounded-full bg-accent" style={{ boxShadow: '0 0 6px #06B6D4' }} />
      )}
    </div>
  )
}

// Compact version for dense grids
export function MetricRow({ label, value, unit, delta, className }: {
  label: string; value: string | number; unit?: string; delta?: number; className?: string
}) {
  const deltaPositive = delta !== undefined && delta > 0
  const deltaNegative = delta !== undefined && delta < 0

  return (
    <div className={cn('flex items-center justify-between py-2 border-b border-border last:border-0', className)}>
      <span className="text-xs text-text-secondary">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold kpi-number text-text-primary">{value}{unit && <span className="text-text-muted text-xs ml-0.5">{unit}</span>}</span>
        {delta !== undefined && (
          <span className={cn('text-xs font-medium', deltaPositive ? 'text-positive' : deltaNegative ? 'text-critical' : 'text-text-muted')}>
            {formatDelta(delta)}
          </span>
        )}
      </div>
    </div>
  )
}

export function formatKPIValue(value: number, type: 'inr' | 'pct' | 'days' | 'count' | 'score' | 'rating'): string {
  switch (type) {
    case 'inr': return formatINR(value, true)
    case 'pct': return `${value.toFixed(1)}`
    case 'days': return value.toFixed(1)
    case 'count': return Math.round(value).toLocaleString('en-IN')
    case 'score': return Math.round(value).toString()
    case 'rating': return value.toFixed(1)
    default: return value.toString()
  }
}
