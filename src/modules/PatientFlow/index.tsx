import { ArrowDownToLine, ArrowUpFromLine, BedDouble, Clock, Route, Users } from 'lucide-react'
import { BaseChart } from '@/components/charts/BaseChart'
import { GaugeRing } from '@/components/charts/GaugeRing'
import { KPICard, MetricRow, formatKPIValue } from '@/components/cards/KPICard'
import { hospitalData } from '@/data/dataEngine'
import { CHART_COLORS, cn, formatINR } from '@/lib/utils'
import type { DischargeDelayReason, PatientRecord } from '@/data/schema'

const DELAY_REASON_LABELS: Record<DischargeDelayReason, string> = {
  awaiting_insurance_approval: 'Insurance approval',
  patient_not_ready: 'Patient not ready',
  family_not_available: 'Family unavailable',
  awaiting_test_results: 'Awaiting tests',
  doctor_unavailable: 'Doctor unavailable',
  bed_transfer_pending: 'Bed transfer pending',
  social_issues: 'Social issues',
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

function avg(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
}

function pct(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0
}

function dayDiff(fromDate: string, toDate: string): number {
  return Math.max(0, Math.ceil((new Date(toDate).getTime() - new Date(fromDate).getTime()) / MS_PER_DAY))
}

function countBy<T extends string>(records: PatientRecord[], getKey: (record: PatientRecord) => T | null): Record<T, number> {
  return records.reduce((acc, record) => {
    const key = getKey(record)
    if (key) acc[key] = (acc[key] ?? 0) + 1
    return acc
  }, {} as Record<T, number>)
}

export default function PatientFlow() {
  const { patientRecords, bedRecords, config, todayKPI, kpiTimeline, departmentSummaries } = hospitalData
  const today = todayKPI.date
  const previous = kpiTimeline[1] ?? todayKPI

  const activePatients = patientRecords.filter(patient => !patient.dischargeDate)
  const dischargedPatients = patientRecords.filter(patient => patient.dischargeDate !== null)
  const todayDischarges = patientRecords.filter(patient => patient.dischargeDate === today)
  const expectedToday = activePatients.filter(patient => patient.expectedDischargeDate <= today)
  const currentOverstays = expectedToday.filter(patient => dayDiff(patient.expectedDischargeDate, today) > 0)
  const blockedBeds = bedRecords.filter(bed => bed.status === 'blocked_discharge_pending')
  const readmissions = patientRecords.filter(patient => patient.readmissionWithin30Days)
  const delayedRecords = patientRecords.filter(patient => patient.dischargeDelayed)

  const activeLOSDays = activePatients.map(patient => dayDiff(patient.admissionDate, today))
  const closedLOS = dischargedPatients.flatMap(patient => patient.losActualDays === null ? [] : [patient.losActualDays])
  const avgActiveLOS = avg(activeLOSDays)
  const avgClosedLOS = avg(closedLOS)
  const dischargeYield = pct(todayDischarges.length, expectedToday.length || todayKPI.dischargesToday)

  const flowTrend = kpiTimeline.slice(0, 30).reverse().map(snapshot => ({
    date: snapshot.date.slice(5),
    admissions: snapshot.admissionsToday,
    discharges: snapshot.dischargesToday,
    delayed: snapshot.delayedDischargeCount,
    los: snapshot.avgLOSDays,
  }))

  const departmentLOS = config.departments.map(department => {
    const departmentPatients = dischargedPatients.filter(patient => patient.departmentId === department.id && patient.losActualDays !== null)
    const actualLOS = avg(departmentPatients.map(patient => patient.losActualDays ?? 0))
    return {
      id: department.id,
      name: department.name,
      actualLOS,
      benchmarkLOS: department.benchmarkLOSDays,
      variance: actualLOS - department.benchmarkLOSDays,
      active: activePatients.filter(patient => patient.departmentId === department.id).length,
    }
  }).sort((a, b) => b.variance - a.variance)

  const delayCounts = countBy(delayedRecords, patient => patient.dischargeDelayReasonCode)
  const severityCounts = countBy(activePatients, patient => patient.severity)
  const highRevenueOverstay = currentOverstays
    .map(patient => {
      const department = config.departments.find(item => item.id === patient.departmentId)
      return { patient, departmentName: department?.name ?? patient.departmentId }
    })
    .sort((a, b) => b.patient.totalBilledINR - a.patient.totalBilledINR)
    .slice(0, 7)

  const trendOption = {
    grid: { top: 18, bottom: 32, left: 42, right: 44 },
    xAxis: {
      type: 'category',
      data: flowTrend.map(day => day.date),
      axisLabel: { color: '#475569', fontSize: 9, interval: 4 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: [
      {
        type: 'value',
        axisLabel: { color: '#475569', fontSize: 9 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
      },
      {
        type: 'value',
        axisLabel: { color: '#475569', fontSize: 9 },
        splitLine: { show: false },
      },
    ],
    series: [
      { name: 'Admissions', type: 'bar', data: flowTrend.map(day => day.admissions), itemStyle: { color: '#06B6D4', borderRadius: [4, 4, 0, 0] }, barMaxWidth: 12 },
      { name: 'Discharges', type: 'bar', data: flowTrend.map(day => day.discharges), itemStyle: { color: '#10B981', borderRadius: [4, 4, 0, 0] }, barMaxWidth: 12 },
      { name: 'Avg LOS', type: 'line', yAxisIndex: 1, data: flowTrend.map(day => Number(day.los.toFixed(2))), smooth: true, symbol: 'none', lineStyle: { color: '#F59E0B', width: 2 } },
    ],
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC', fontSize: 11 } },
    legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 10 }, itemWidth: 12, itemHeight: 8 },
  }

  const losOption = {
    grid: { top: 10, bottom: 78, left: 42, right: 12 },
    xAxis: {
      type: 'category',
      data: departmentLOS.map(department => department.name),
      axisLabel: { color: '#94A3B8', fontSize: 9, rotate: 35, interval: 0 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#475569', fontSize: 9, formatter: (value: number) => `${value}d` },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
    },
    series: [
      {
        name: 'Actual LOS',
        type: 'bar',
        data: departmentLOS.map((department, index) => ({
          value: Number(department.actualLOS.toFixed(2)),
          itemStyle: { color: department.variance > 0.5 ? '#EF4444' : CHART_COLORS[index % CHART_COLORS.length], borderRadius: [4, 4, 0, 0] },
        })),
        barMaxWidth: 18,
      },
      { name: 'Benchmark', type: 'line', data: departmentLOS.map(department => department.benchmarkLOS), symbol: 'none', lineStyle: { color: '#94A3B8', width: 1, type: 'dashed' } },
    ],
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
    legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 10 }, itemWidth: 12, itemHeight: 8 },
  }

  const delayOption = {
    tooltip: { trigger: 'item', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
    series: [{
      type: 'pie',
      radius: ['46%', '72%'],
      center: ['50%', '52%'],
      label: { color: '#94A3B8', fontSize: 10, formatter: '{b}: {c}' },
      labelLine: { lineStyle: { color: '#475569' } },
      data: Object.entries(delayCounts).map(([reason, count], index) => ({
        name: DELAY_REASON_LABELS[reason as DischargeDelayReason],
        value: count,
        itemStyle: { color: CHART_COLORS[index % CHART_COLORS.length] },
      })),
    }],
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Patient Flow and LOS</h1>
        <p className="text-xs text-text-muted mt-0.5">Admissions, discharge throughput, length-of-stay variance, and blocked-bed pressure</p>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <KPICard
          className="col-span-3"
          label="Active Inpatients"
          value={todayKPI.activeInpatients}
          delta={todayKPI.activeInpatients - previous.activeInpatients}
          deltaLabel="vs yesterday"
          sparkData={kpiTimeline.slice(0, 30).reverse().map(snapshot => snapshot.activeInpatients)}
          sparkColor="#06B6D4"
          accent
        />
        <KPICard
          className="col-span-3"
          label="Admissions Today"
          value={todayKPI.admissionsToday}
          delta={todayKPI.admissionsToday - previous.admissionsToday}
          deltaLabel="vs yesterday"
          sublabel={`${patientRecords.filter(patient => patient.admissionDate === today).length} patient records admitted today`}
        />
        <KPICard
          className="col-span-3"
          label="Discharges Today"
          value={todayKPI.dischargesToday}
          delta={todayKPI.dischargesToday - previous.dischargesToday}
          deltaLabel="vs yesterday"
          sublabel={`${todayDischarges.length} completed discharge records`}
        />
        <KPICard
          className="col-span-3"
          label="Delayed Discharges"
          value={todayKPI.delayedDischargeCount}
          sublabel={`${blockedBeds.length} beds blocked in bed snapshot`}
          alert={todayKPI.delayedDischargeCount > 12}
          alertLevel={todayKPI.delayedDischargeCount > 18 ? 'critical' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Admissions, Discharges, and LOS - 30 Days</p>
          <BaseChart option={trendOption} height={260} />
        </div>
        <div className="col-span-5 grid grid-cols-2 gap-4">
          <div className="card p-4 flex flex-col items-center justify-center">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Discharge Yield</p>
            <GaugeRing value={dischargeYield} autoColor size={150} />
            <p className="text-xs text-text-muted">{todayDischarges.length} completed against {expectedToday.length || todayKPI.dischargesToday} due</p>
          </div>
          <div className="card p-4 space-y-1">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Flow Metrics</p>
            <MetricRow label="Avg active LOS" value={formatKPIValue(avgActiveLOS, 'days')} unit=" d" />
            <MetricRow label="Avg closed LOS" value={formatKPIValue(avgClosedLOS, 'days')} unit=" d" />
            <MetricRow label="Readmission rate" value={formatKPIValue(pct(readmissions.length, patientRecords.length), 'pct')} unit="%" />
            <MetricRow label="Overstay patients" value={currentOverstays.length} />
            <MetricRow label="Blocked beds" value={blockedBeds.length} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-5 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">LOS by Department vs Benchmark</p>
          <BaseChart option={losOption} height={280} />
        </div>
        <div className="col-span-3 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Delay Reasons</p>
          <BaseChart option={delayOption} height={260} />
        </div>
        <div className="col-span-4 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Active Patient Severity</p>
          <div className="space-y-3">
            {Object.entries(severityCounts).sort((a, b) => b[1] - a[1]).map(([severity, count], index) => (
              <div key={severity}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-text-secondary capitalize">{severity}</span>
                  <span className="kpi-number font-semibold text-text-primary">{count}</span>
                </div>
                <div className="h-1.5 rounded-full bg-elevated overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct(count, activePatients.length)}%`, backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-8 card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Highest Billed Current Overstays</p>
            <span className="text-[10px] text-text-muted">{currentOverstays.length} active overstays</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-elevated/60 text-text-muted uppercase tracking-wider">
                <tr>
                  <th className="px-3 py-2 font-medium">Patient</th>
                  <th className="px-3 py-2 font-medium">Department</th>
                  <th className="px-3 py-2 font-medium">Severity</th>
                  <th className="px-3 py-2 font-medium text-right">Overstay</th>
                  <th className="px-3 py-2 font-medium text-right">Billed</th>
                </tr>
              </thead>
              <tbody>
                {highRevenueOverstay.map(({ patient, departmentName }) => (
                  <tr key={patient.id} className="border-t border-border">
                    <td className="px-3 py-2 text-text-primary">{patient.id}</td>
                    <td className="px-3 py-2 text-text-secondary">{departmentName}</td>
                    <td className="px-3 py-2">
                      <span className={cn('rounded px-2 py-0.5 capitalize', patient.severity === 'critical' ? 'bg-critical/10 text-critical' : patient.severity === 'severe' ? 'bg-warning/10 text-warning' : 'bg-accent/10 text-accent')}>
                        {patient.severity}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right kpi-number text-text-secondary">{dayDiff(patient.expectedDischargeDate, today)}d</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-primary">{formatINR(patient.totalBilledINR, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col-span-4 grid grid-cols-2 gap-4">
          {[
            { icon: ArrowUpFromLine, label: 'Admission Load', value: todayKPI.admissionsToday, text: `${formatKPIValue(pct(todayKPI.admissionsToday, todayKPI.activeInpatients), 'pct')}% of census` },
            { icon: ArrowDownToLine, label: 'Discharge Load', value: todayKPI.dischargesToday, text: `${formatKPIValue(pct(todayKPI.dischargesToday, todayKPI.activeInpatients), 'pct')}% of census` },
            { icon: BedDouble, label: 'Ward Occupancy', value: `${formatKPIValue(todayKPI.generalWardOccupancyPct, 'pct')}%`, text: 'General ward KPI' },
            { icon: Users, label: 'Patient Records', value: patientRecords.length, text: `${departmentSummaries.reduce((sum, department) => sum + department.patientCount, 0)} monthly dept records` },
          ].map(item => (
            <div key={item.label} className="card p-4">
              <item.icon className="w-5 h-5 text-accent mb-3" />
              <p className="text-[10px] text-text-muted uppercase tracking-wider">{item.label}</p>
              <p className="text-xl font-bold kpi-number text-text-primary">{item.value}</p>
              <p className="text-xs text-text-secondary mt-1">{item.text}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {departmentLOS.slice(0, 3).map(department => (
          <div key={department.id} className="card p-4 flex items-center gap-4">
            <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center border', department.variance > 0.5 ? 'bg-critical/10 border-critical/20' : 'bg-positive/10 border-positive/20')}>
              <Clock className={cn('w-5 h-5', department.variance > 0.5 ? 'text-critical' : 'text-positive')} />
            </div>
            <div>
              <p className="text-xs font-semibold text-text-primary">{department.name}</p>
              <p className="text-xs text-text-secondary">{formatKPIValue(department.actualLOS, 'days')}d LOS vs {formatKPIValue(department.benchmarkLOS, 'days')}d benchmark</p>
              <p className="text-[10px] text-text-muted">{department.active} active inpatients</p>
            </div>
          </div>
        ))}
        <div className="card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
            <Route className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-xs font-semibold text-text-primary">Flow Balance</p>
            <p className="text-xs text-text-secondary">{todayKPI.admissionsToday - todayKPI.dischargesToday >= 0 ? '+' : ''}{todayKPI.admissionsToday - todayKPI.dischargesToday} net census change today</p>
            <p className="text-[10px] text-text-muted">Admissions minus discharges from KPI snapshot</p>
          </div>
        </div>
      </div>
    </div>
  )
}
