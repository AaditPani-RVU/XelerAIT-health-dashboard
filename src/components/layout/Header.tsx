import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { Bell, MessageSquare, RefreshCw } from 'lucide-react'
import { useDashboardStore } from '@/store/dashboardStore'
import { useAIStore } from '@/store/aiStore'
import { cn, scoreColor } from '@/lib/utils'

export function Header() {
  const { alerts, hospitalName, lastUpdated, refreshKPIs, todayKPI } = useDashboardStore()
  const { openConcierge, isOpen } = useAIStore()
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const unackCount = alerts.filter(a => !a.acknowledged && !a.resolvedAt).length
  const criticalCount = alerts.filter(a => !a.acknowledged && (a.severity === 'critical' || a.severity === 'emergency')).length
  const healthScore = Math.round(todayKPI.hospitalHealthScore)
  const healthCol = scoreColor(healthScore)

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-surface/80 backdrop-blur-sm shrink-0">
      {/* Left: page context */}
      <div className="flex items-center gap-4">
        <div>
          <p className="text-[10px] text-text-muted uppercase tracking-widest">CEO Intelligence Platform</p>
          <p className="text-sm font-semibold text-text-primary">{hospitalName}</p>
        </div>
        {/* Health score chip */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border" style={{ borderColor: `${healthCol}40`, backgroundColor: `${healthCol}10` }}>
          <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: healthCol }} />
          <span className="text-xs font-semibold" style={{ color: healthCol }}>Health Score: {healthScore}</span>
        </div>
      </div>

      {/* Right: clock, alerts, AI */}
      <div className="flex items-center gap-3">
        {/* Live clock */}
        <div className="text-right hidden sm:block">
          <p className="text-xs font-mono text-text-secondary kpi-number">{format(now, 'HH:mm:ss')}</p>
          <p className="text-[10px] text-text-muted">{format(now, 'dd MMM yyyy')}</p>
        </div>

        {/* Refresh */}
        <button
          onClick={refreshKPIs}
          className="p-2 rounded-lg text-text-muted hover:text-text-secondary hover:bg-elevated transition-colors"
          title={`Last updated: ${format(new Date(lastUpdated), 'HH:mm:ss')}`}
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* Alerts bell */}
        <button className="relative p-2 rounded-lg text-text-muted hover:text-text-secondary hover:bg-elevated transition-colors">
          <Bell className="w-4 h-4" />
          {unackCount > 0 && (
            <span className={cn(
              'absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center',
              criticalCount > 0 ? 'bg-critical text-white' : 'bg-warning text-black',
            )}>
              {unackCount}
            </span>
          )}
        </button>

        {/* AI Concierge button */}
        <button
          onClick={openConcierge}
          className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border',
            isOpen
              ? 'bg-accent/10 border-accent/30 text-accent'
              : 'bg-elevated border-border text-text-secondary hover:text-text-primary hover:border-accent/20',
          )}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Ask AI</span>
          {isOpen && <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />}
        </button>
      </div>
    </header>
  )
}
