import { useMemo } from 'react'
import { AlertTriangle, Bed, ClipboardCheck, MoveRight, Stethoscope } from 'lucide-react'
import { BaseChart } from '@/components/charts/BaseChart'
import { GaugeRing } from '@/components/charts/GaugeRing'
import { KPICard } from '@/components/cards/KPICard'
import { hospitalData } from '@/data/dataEngine'
import { CHART_COLORS, cn } from '@/lib/utils'
import type { BedStatus } from '@/data/schema'

const tooltip = {
  backgroundColor: '#0D1117',
  borderColor: 'rgba(255,255,255,0.1)',
  textStyle: { color: '#F8FAFC' },
}

function pct(numerator: number, denominator: number) {
  return denominator > 0 ? (numerator / denominator) * 100 : 0
}

function formatStatus(value: string) {
  return value.split('_').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}

function wardColor(occupancyPct: number) {
  if (occupancyPct > 90) return '#EF4444'
  if (occupancyPct >= 75) return '#F59E0B'
  return '#10B981'
}

function expectedDelayReason(status: BedStatus) {
  if (status === 'blocked_discharge_pending') return 'Discharge clearance pending'
  return 'Clinical review pending'
}

export default function BedManagement() {
  const {
    kpi,
    availableBeds,
    wardOccupancy,
    bedStatusData,
    delayedDischarges,
    totalBeds,
  } = useMemo(() => {
    const wardMap = hospitalData.bedRecords.reduce<Record<string, { total: number; occupied: number }>>((acc, bed) => {
      acc[bed.ward] = acc[bed.ward] ?? { total: 0, occupied: 0 }
      acc[bed.ward].total += 1
      if (bed.status === 'occupied' || bed.status === 'blocked_discharge_pending') acc[bed.ward].occupied += 1
      return acc
    }, {})

    const statusCounts = hospitalData.bedRecords.reduce<Record<BedStatus, number>>((acc, bed) => {
      acc[bed.status] = (acc[bed.status] ?? 0) + 1
      return acc
    }, {
      occupied: 0,
      available: 0,
      maintenance: 0,
      reserved: 0,
      blocked_discharge_pending: 0,
    })

    const departmentsByPrefix = new Map(
      hospitalData.config.departments.map(department => [department.id.slice(0, 3).toUpperCase(), department.name]),
    )

    const today = new Date()
    const dischargeRows = hospitalData.bedRecords
      .filter(bed => bed.status === 'blocked_discharge_pending')
      .slice(0, 8)
      .map(bed => {
        const deptPrefix = bed.ward.replace('Ward-', '')
        const expectedDate = bed.expectedDischarge ? new Date(bed.expectedDischarge) : today
        const daysOverdue = Math.max(0, Math.floor((today.getTime() - expectedDate.getTime()) / 86400000))
        return {
          ...bed,
          departmentName: departmentsByPrefix.get(deptPrefix) ?? 'Unassigned',
          delayReason: expectedDelayReason(bed.status),
          daysOverdue,
        }
      })

    return {
      kpi: hospitalData.todayKPI,
      availableBeds: statusCounts.available,
      totalBeds: hospitalData.bedRecords.length,
      wardOccupancy: Object.entries(wardMap).map(([ward, values]) => ({
        ward,
        total: values.total,
        occupied: values.occupied,
        occupancyPct: pct(values.occupied, values.total),
      })).sort((a, b) => b.occupancyPct - a.occupancyPct),
      bedStatusData: Object.entries(statusCounts).map(([status, count]) => ({
        name: formatStatus(status),
        value: count,
      })),
      delayedDischarges: dischargeRows,
    }
  }, [])

  const statusDonutOption = useMemo(() => ({
    color: CHART_COLORS,
    tooltip: {
      ...tooltip,
      trigger: 'item' as const,
      formatter: (params: { name: string; value: number }) => `${params.name}<br/>${params.value.toLocaleString('en-IN')} beds`,
    },
    legend: { bottom: 0, textStyle: { color: '#94A3B8', fontSize: 11 }, itemWidth: 10, itemHeight: 10 },
    series: [{
      type: 'pie' as const,
      radius: ['52%', '74%'],
      center: ['50%', '42%'],
      label: { color: '#F8FAFC', formatter: (params: { value: number }) => `${params.value}` },
      labelLine: { lineStyle: { color: 'rgba(255,255,255,0.16)' } },
      data: bedStatusData,
    }],
  }), [bedStatusData])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-4 gap-4">
        <KPICard
          label="Overall Occupancy"
          value={kpi.totalBedOccupancyPct.toFixed(1)}
          unit="%"
          delta={kpi.totalBedOccupancyPct - 75}
          deltaLabel="vs threshold"
          alert={kpi.totalBedOccupancyPct > 90}
          alertLevel={kpi.totalBedOccupancyPct > 95 ? 'critical' : 'warning'}
        />
        <KPICard
          label="ICU Occupancy"
          value={kpi.icuOccupancyPct.toFixed(1)}
          unit="%"
          alert={kpi.icuOccupancyPct > 88}
          alertLevel={kpi.icuOccupancyPct > 95 ? 'critical' : 'warning'}
          accent={kpi.icuOccupancyPct <= 88}
        />
        <KPICard
          label="Available Beds"
          value={availableBeds.toLocaleString('en-IN')}
          sublabel={`${totalBeds.toLocaleString('en-IN')} total beds in current census`}
        />
        <KPICard
          label="Delayed Discharges"
          value={kpi.delayedDischargeCount.toLocaleString('en-IN')}
          alert={kpi.delayedDischargeCount > 0}
          alertLevel={kpi.delayedDischargeCount > 18 ? 'critical' : 'warning'}
          sublabel={`${delayedDischarges.length} bed-level cases listed`}
        />
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">Ward Occupancy Heatmap</p>
          <div className="grid grid-cols-3 gap-3">
            {wardOccupancy.map(ward => {
              const color = wardColor(ward.occupancyPct)
              return (
                <div key={ward.ward} className="rounded-xl border border-[rgba(255,255,255,0.06)] bg-[linear-gradient(135deg,#0D1117_0%,#131B2E_100%)] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-text-primary">{ward.ward}</p>
                      <p className="mt-1 text-xs text-text-muted">{ward.occupied}/{ward.total} beds occupied</p>
                    </div>
                    <span className="kpi-number text-lg font-bold" style={{ color }}>{ward.occupancyPct.toFixed(0)}%</span>
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, ward.occupancyPct)}%`, backgroundColor: color }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="col-span-5 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">Bed Status Breakdown</p>
          <BaseChart option={statusDonutOption} height={310} />
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-5 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">ICU vs General Occupancy</p>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col items-center rounded-xl border border-[rgba(255,255,255,0.06)] p-4">
              <GaugeRing value={kpi.icuOccupancyPct} color={wardColor(kpi.icuOccupancyPct)} size={165} />
              <p className="text-sm font-semibold text-text-primary">ICU</p>
              <p className="text-xs text-text-muted">{hospitalData.config.icuBeds} configured ICU beds</p>
            </div>
            <div className="flex flex-col items-center rounded-xl border border-[rgba(255,255,255,0.06)] p-4">
              <GaugeRing value={kpi.generalWardOccupancyPct} color={wardColor(kpi.generalWardOccupancyPct)} size={165} />
              <p className="text-sm font-semibold text-text-primary">General</p>
              <p className="text-xs text-text-muted">{hospitalData.config.totalBeds - hospitalData.config.icuBeds} non-ICU beds</p>
            </div>
          </div>
        </div>

        <div className="col-span-7 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">AI Recommendations</p>
          <div className="grid gap-3">
            <div className="flex gap-3 rounded-xl border border-cyan-400/25 bg-cyan-400/[0.04] p-4">
              <Stethoscope className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <p className="text-sm font-semibold text-text-primary">ICU step-down review</p>
                <p className="mt-1 text-xs leading-5 text-text-secondary">Prioritize stable ICU patients for HDU transfer before evening ER peak to protect emergency admission capacity.</p>
              </div>
            </div>
            <div className="flex gap-3 rounded-xl border border-cyan-400/25 bg-cyan-400/[0.04] p-4">
              <MoveRight className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <p className="text-sm font-semibold text-text-primary">Ward transfer balancing</p>
                <p className="mt-1 text-xs leading-5 text-text-secondary">Shift eligible admissions toward wards below 75% occupancy and hold high-acuity wards for overnight inflow.</p>
              </div>
            </div>
            <div className="flex gap-3 rounded-xl border border-yellow-400/25 bg-yellow-400/[0.04] p-4">
              <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
              <div>
                <p className="text-sm font-semibold text-text-primary">Pharmacy clearance queue</p>
                <p className="mt-1 text-xs leading-5 text-text-secondary">Route discharge prescriptions for blocked cases to a dedicated pharmacist to release beds before noon.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[rgba(255,255,255,0.06)]">
        <table className="w-full text-xs">
          <thead className="bg-white/[0.03] text-text-muted">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Patient ID</th>
              <th className="px-4 py-3 text-left font-medium">Department</th>
              <th className="px-4 py-3 text-left font-medium">Delay Reason</th>
              <th className="px-4 py-3 text-left font-medium">Expected Discharge</th>
              <th className="px-4 py-3 text-right font-medium">Days Overdue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgba(255,255,255,0.06)] bg-[#0D1117]">
            {delayedDischarges.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-text-muted">No delayed discharge beds in the current census.</td>
              </tr>
            ) : delayedDischarges.map(bed => (
              <tr key={bed.id} className="text-text-secondary">
                <td className="kpi-number px-4 py-3 text-text-primary">{bed.patientId ?? 'Unassigned'}</td>
                <td className="px-4 py-3">{bed.departmentName}</td>
                <td className="px-4 py-3">
                  <span className={cn('inline-flex items-center gap-1.5 text-warning', bed.daysOverdue > 0 && 'text-critical')}>
                    {bed.daysOverdue > 0 ? <AlertTriangle className="h-3.5 w-3.5" /> : <Bed className="h-3.5 w-3.5" />}
                    {bed.delayReason}
                  </span>
                </td>
                <td className="kpi-number px-4 py-3">{bed.expectedDischarge ?? 'Not set'}</td>
                <td className={cn('kpi-number px-4 py-3 text-right font-semibold', bed.daysOverdue > 0 ? 'text-critical' : 'text-text-secondary')}>
                  {bed.daysOverdue}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
