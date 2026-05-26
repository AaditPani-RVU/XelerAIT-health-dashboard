import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import {
  type PatientRecord, type BedRecord, type ERRecord,
  type OperationalMetricRecord, type StaffRecord,
} from '@/data/schema'
import { hospitalData } from '@/data/dataEngine'

interface PatientState {
  patientRecords: PatientRecord[]
  bedRecords: BedRecord[]
  erRecords: ERRecord[]
  operationalMetrics: OperationalMetricRecord[]
  staffRecords: StaffRecord[]

  // Derived selectors
  getActivePatients: () => PatientRecord[]
  getDelayedDischarges: () => PatientRecord[]
  getBedOccupancyByWard: () => { ward: string; total: number; occupied: number; pct: number }[]
  getERTrend: (days: number) => { date: string; count: number; avgWait: number }[]
  getOverstayPatients: () => PatientRecord[]
}

export const usePatientStore = create<PatientState>()(
  immer((_set, get) => ({
    patientRecords: hospitalData.patientRecords,
    bedRecords: hospitalData.bedRecords,
    erRecords: hospitalData.erRecords,
    operationalMetrics: hospitalData.operationalMetrics,
    staffRecords: hospitalData.staffRecords,

    getActivePatients: () => get().patientRecords.filter(p => !p.dischargeDate),

    getDelayedDischarges: () => get().patientRecords.filter(p => p.dischargeDelayed && !p.dischargeDate),

    getBedOccupancyByWard: () => {
      const beds = get().bedRecords
      const wardMap: Record<string, { total: number; occupied: number }> = {}
      beds.forEach(b => {
        if (!wardMap[b.ward]) wardMap[b.ward] = { total: 0, occupied: 0 }
        wardMap[b.ward].total++
        if (b.status === 'occupied' || b.status === 'blocked_discharge_pending') wardMap[b.ward].occupied++
      })
      return Object.entries(wardMap).map(([ward, v]) => ({
        ward,
        total: v.total,
        occupied: v.occupied,
        pct: Math.round((v.occupied / v.total) * 100),
      }))
    },

    getERTrend: (days) => {
      const er = get().erRecords
      const byDate: Record<string, { count: number; totalWait: number }> = {}
      er.forEach(r => {
        if (!byDate[r.arrivalDate]) byDate[r.arrivalDate] = { count: 0, totalWait: 0 }
        byDate[r.arrivalDate].count++
        byDate[r.arrivalDate].totalWait += r.waitTimeMinutes
      })
      return Object.entries(byDate)
        .slice(0, days)
        .map(([date, v]) => ({ date, count: v.count, avgWait: Math.round(v.totalWait / v.count) }))
    },

    getOverstayPatients: () =>
      get().patientRecords.filter(p => p.losVarianceDays !== null && p.losVarianceDays > 2 && !p.dischargeDate),
  }))
)
