import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { type KPISnapshot, type AlertRecord, type DashboardModule } from '@/data/schema'
import { hospitalData } from '@/data/dataEngine'

interface DashboardState {
  todayKPI: KPISnapshot
  kpiTimeline: KPISnapshot[]
  alerts: AlertRecord[]
  activeModule: DashboardModule
  lastUpdated: string
  hospitalName: string
  sidebarCollapsed: boolean

  setActiveModule: (module: DashboardModule) => void
  acknowledgeAlert: (id: string, by: string) => void
  resolveAlert: (id: string) => void
  setSidebarCollapsed: (collapsed: boolean) => void
  refreshKPIs: () => void
}

export const useDashboardStore = create<DashboardState>()(
  immer((set) => ({
    todayKPI: hospitalData.todayKPI,
    kpiTimeline: hospitalData.kpiTimeline,
    alerts: hospitalData.alerts,
    activeModule: 'command_center',
    lastUpdated: new Date().toISOString(),
    hospitalName: hospitalData.config.name,
    sidebarCollapsed: false,

    setActiveModule: (module) => set((state) => { state.activeModule = module }),

    acknowledgeAlert: (id, by) => set((state) => {
      const alert = state.alerts.find(a => a.id === id)
      if (alert) { alert.acknowledged = true; alert.acknowledgedBy = by }
    }),

    resolveAlert: (id) => set((state) => {
      const alert = state.alerts.find(a => a.id === id)
      if (alert) { alert.resolvedAt = new Date().toISOString() }
    }),

    setSidebarCollapsed: (collapsed) => set((state) => { state.sidebarCollapsed = collapsed }),

    refreshKPIs: () => set((state) => { state.lastUpdated = new Date().toISOString() }),
  }))
)
