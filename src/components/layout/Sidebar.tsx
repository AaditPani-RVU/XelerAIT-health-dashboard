import { cn } from '@/lib/utils'
import { useDashboardStore } from '@/store/dashboardStore'
import { type DashboardModule } from '@/data/schema'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, TrendingUp, BedDouble, ShieldCheck,
  Ambulance, Activity, Cpu, HeartPulse, Settings2,
  BarChart3, Bot, ChevronLeft, ChevronRight, Building2,
} from 'lucide-react'

interface NavItem {
  label: string
  icon: React.ElementType
  path: string
  module: DashboardModule
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Command Center', icon: LayoutDashboard, path: '/', module: 'command_center' },
    ],
  },
  {
    title: 'Financial',
    items: [
      { label: 'Revenue Intelligence', icon: TrendingUp, path: '/revenue', module: 'revenue' },
      { label: 'Insurance & Claims', icon: ShieldCheck, path: '/insurance', module: 'insurance' },
    ],
  },
  {
    title: 'Patient & Ops',
    items: [
      { label: 'Bed Management', icon: BedDouble, path: '/beds', module: 'beds' },
      { label: 'Patient Flow & LOS', icon: Activity, path: '/patient-flow', module: 'patient_flow' },
      { label: 'Emergency (ER/ED)', icon: Ambulance, path: '/emergency', module: 'er' },
      { label: 'Operational Efficiency', icon: Settings2, path: '/operations', module: 'operations' },
    ],
  },
  {
    title: 'Intelligence',
    items: [
      { label: 'Asset Utilization', icon: Cpu, path: '/assets', module: 'assets' },
      { label: 'Patient Safety', icon: HeartPulse, path: '/safety', module: 'safety' },
      { label: 'Predictive Analytics', icon: BarChart3, path: '/predictive', module: 'predictive' },
      { label: 'Advanced BI', icon: Bot, path: '/advanced-bi', module: 'advanced_bi' },
    ],
  },
]

export function Sidebar() {
  const { sidebarCollapsed, setSidebarCollapsed, hospitalName, alerts } = useDashboardStore()
  const unackAlerts = alerts.filter(a => !a.acknowledged && !a.resolvedAt)
  const criticalCount = unackAlerts.filter(a => a.severity === 'critical' || a.severity === 'emergency').length

  return (
    <aside className={cn(
      'flex flex-col h-full bg-surface border-r border-border transition-all duration-300 shrink-0',
      sidebarCollapsed ? 'w-16' : 'w-60',
    )}>
      {/* Logo / Hospital Name */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-border shrink-0">
        <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center shrink-0">
          <Building2 className="w-4 h-4 text-accent" />
        </div>
        {!sidebarCollapsed && (
          <div className="min-w-0">
            <p className="text-xs font-bold text-text-primary truncate leading-tight">Apex Hospitals</p>
            <p className="text-[10px] text-text-muted truncate">CEO Dashboard</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {NAV_GROUPS.map(group => (
          <div key={group.title} className="mb-4">
            {!sidebarCollapsed && (
              <p className="text-[10px] font-semibold text-text-muted uppercase tracking-widest px-2 mb-1.5">{group.title}</p>
            )}
            {group.items.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 px-2 py-2 rounded-lg text-sm transition-all duration-150 mb-0.5 group relative',
                  isActive
                    ? 'bg-accent/10 text-accent border border-accent/20'
                    : 'text-text-secondary hover:text-text-primary hover:bg-elevated',
                  sidebarCollapsed && 'justify-center',
                )}
              >
                {({ isActive }) => (
                  <>
                    <item.icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-accent' : '')} />
                    {!sidebarCollapsed && (
                      <span className="truncate font-medium text-xs">{item.label}</span>
                    )}
                    {sidebarCollapsed && (
                      <div className="absolute left-full ml-2 px-2 py-1 bg-elevated border border-border rounded text-xs text-text-primary whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-50 transition-opacity">
                        {item.label}
                      </div>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Alert count badge at bottom */}
      {criticalCount > 0 && !sidebarCollapsed && (
        <div className="mx-2 mb-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-critical/10 border border-critical/20">
          <div className="w-2 h-2 rounded-full bg-critical animate-pulse" />
          <span className="text-xs text-critical font-medium">{criticalCount} critical alert{criticalCount > 1 ? 's' : ''}</span>
        </div>
      )}

      {/* Collapse toggle */}
      <div className="border-t border-border p-2">
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="w-full flex items-center justify-center py-1.5 rounded-lg text-text-muted hover:text-text-secondary hover:bg-elevated transition-colors"
        >
          {sidebarCollapsed
            ? <ChevronRight className="w-4 h-4" />
            : <ChevronLeft className="w-4 h-4" />
          }
        </button>
      </div>
    </aside>
  )
}
