import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import {
  type RevenueRecord, type InsuranceClaim,
  type DepartmentPerformanceSummary, type PayerPerformanceSummary,
  type ForecastRecord,
} from '@/data/schema'
import { hospitalData } from '@/data/dataEngine'

interface FinancialState {
  revenueRecords: RevenueRecord[]
  claims: InsuranceClaim[]
  departmentSummaries: DepartmentPerformanceSummary[]
  payerSummaries: PayerPerformanceSummary[]
  forecasts: ForecastRecord[]
  selectedPeriod: 'daily' | 'weekly' | 'monthly' | 'ytd'

  setSelectedPeriod: (period: 'daily' | 'weekly' | 'monthly' | 'ytd') => void

  // Derived selectors
  getRevenueByDepartment: () => { name: string; revenue: number; margin: number }[]
  getRevenueTimeline: (days: number) => { date: string; revenue: number; target: number }[]
  getTotalPendingClaims: () => number
  getClaimsByStatus: () => Record<string, number>
}

export const useFinancialStore = create<FinancialState>()(
  immer((set, get) => ({
    revenueRecords: hospitalData.revenueRecords,
    claims: hospitalData.claims,
    departmentSummaries: hospitalData.departmentSummaries,
    payerSummaries: hospitalData.payerSummaries,
    forecasts: hospitalData.forecasts,
    selectedPeriod: 'monthly',

    setSelectedPeriod: (period) => set((state) => { state.selectedPeriod = period }),

    getRevenueByDepartment: () => {
      return get().departmentSummaries.map(d => ({
        name: d.departmentName,
        revenue: d.revenueINR,
        margin: d.grossMarginPct,
      })).sort((a, b) => b.revenue - a.revenue)
    },

    getRevenueTimeline: (days) => {
      const kpi = hospitalData.kpiTimeline.slice(0, days).reverse()
      return kpi.map(k => ({
        date: k.date,
        revenue: k.revenueMTDinr,
        target: k.revenueTargetMTDinr / 30,
      }))
    },

    getTotalPendingClaims: () => {
      return get().claims
        .filter(c => ['submitted','pre_auth_pending','under_review','approved'].includes(c.status))
        .reduce((s, c) => s + c.claimedAmountINR, 0)
    },

    getClaimsByStatus: () => {
      const counts: Record<string, number> = {}
      get().claims.forEach(c => { counts[c.status] = (counts[c.status] ?? 0) + 1 })
      return counts
    },
  }))
)
