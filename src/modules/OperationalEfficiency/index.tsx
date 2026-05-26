import { ClipboardCheck, Clock3, FlaskConical, Gauge, Pill, UsersRound } from 'lucide-react'
import { BaseChart } from '@/components/charts/BaseChart'
import { GaugeRing } from '@/components/charts/GaugeRing'
import { KPICard, MetricRow, formatKPIValue } from '@/components/cards/KPICard'
import { hospitalData } from '@/data/dataEngine'
import { CHART_COLORS, cn } from '@/lib/utils'
import type { OperationalMetricRecord, StaffRecord, StaffRole } from '@/data/schema'

const ROLE_LABELS: Record<StaffRole, string> = {
  consultant_doctor: 'Consultants',
  resident_doctor: 'Residents',
  senior_nurse: 'Senior Nurses',
  staff_nurse: 'Staff Nurses',
  technician: 'Technicians',
  housekeeping: 'Housekeeping',
  admin: 'Admin',
}

function avg(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function pct(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0
}

function groupByDate(records: OperationalMetricRecord[]): Record<string, OperationalMetricRecord[]> {
  return records.reduce((acc, record) => {
    acc[record.date] = [...(acc[record.date] ?? []), record]
    return acc
  }, {} as Record<string, OperationalMetricRecord[]>)
}

function groupStaffByRole(records: StaffRecord[]): Record<StaffRole, StaffRecord[]> {
  return records.reduce((acc, record) => {
    acc[record.role] = [...(acc[record.role] ?? []), record]
    return acc
  }, {} as Record<StaffRole, StaffRecord[]>)
}

export default function OperationalEfficiency() {
  const { operationalMetrics, staffRecords, config, todayKPI, kpiTimeline } = hospitalData
  const today = todayKPI.date
  const yesterday = kpiTimeline[1]?.date ?? today
  const todayOps = operationalMetrics.filter(record => record.date === today)
  const previousOps = operationalMetrics.filter(record => record.date === yesterday)
  const surgicalDepartments = config.departments.filter(department => department.category === 'surgical')
  const todaySurgicalOps = todayOps.filter(record => surgicalDepartments.some(department => department.id === record.departmentId))
  const todayStaff = staffRecords.filter(record => record.date === today)

  const labTurnaround = avg(todayOps.map(record => record.labTurnaroundHours))
  const pharmacyQueue = avg(todayOps.map(record => record.pharmacyQueueMinutes))
  const dischargeProcess = avg(todayOps.map(record => record.dischargeProcessHours))
  const staffPresent = pct(sum(todayStaff.map(record => record.present)), sum(todayStaff.map(record => record.rostered)))
  const totalSurgeryDelays = sum(todaySurgicalOps.map(record => record.surgeryDelays))
  const surgeryDelayMinutes = avg(todaySurgicalOps.filter(record => record.surgeryDelays > 0).map(record => record.avgSurgeryDelayMinutes))
  const ambulanceResponse = avg(todayOps.flatMap(record => record.ambulanceResponseMinutes === null ? [] : [record.ambulanceResponseMinutes]))
  const nursePatientRatio = avg(todayOps.map(record => record.nursePatientRatio))
  const overtimeHours = sum(todayStaff.map(record => record.overtime))
  const burnoutRisk = avg(todayStaff.map(record => record.burnoutRiskScore)) * 100

  const opsByDate = groupByDate(operationalMetrics)
  const trend = kpiTimeline.slice(0, 30).reverse().map(snapshot => {
    const dayOps = opsByDate[snapshot.date] ?? []
    return {
      date: snapshot.date.slice(5),
      lab: avg(dayOps.map(record => record.labTurnaroundHours)),
      pharmacy: avg(dayOps.map(record => record.pharmacyQueueMinutes)),
      discharge: avg(dayOps.map(record => record.dischargeProcessHours)),
      attendance: snapshot.staffAttendancePct,
      ot: snapshot.otUtilizationPct,
    }
  })

  const departmentRows = config.departments.map(department => {
    const record = todayOps.find(item => item.departmentId === department.id)
    const departmentStaff = todayStaff.filter(item => item.departmentId === department.id)
    const presentPct = pct(sum(departmentStaff.map(item => item.present)), sum(departmentStaff.map(item => item.rostered)))
    const frictionScore = (record?.labTurnaroundHours ?? 0) * 8 +
      (record?.pharmacyQueueMinutes ?? 0) * 0.7 +
      (record?.dischargeProcessHours ?? 0) * 7 +
      (record?.surgeryDelays ?? 0) * 8 +
      Math.max(0, 90 - presentPct)
    return {
      id: department.id,
      name: department.name,
      category: department.category,
      otUtilizationPct: record?.otUtilizationPct ?? 0,
      surgeryDelays: record?.surgeryDelays ?? 0,
      labTurnaroundHours: record?.labTurnaroundHours ?? 0,
      pharmacyQueueMinutes: record?.pharmacyQueueMinutes ?? 0,
      dischargeProcessHours: record?.dischargeProcessHours ?? 0,
      staffPresentPct: presentPct,
      frictionScore,
    }
  }).sort((a, b) => b.frictionScore - a.frictionScore)

  const staffByRole = groupStaffByRole(todayStaff)
  const roleRows = Object.entries(staffByRole).map(([role, records]) => {
    const rostered = sum(records.map(record => record.rostered))
    const present = sum(records.map(record => record.present))
    return {
      role: role as StaffRole,
      rostered,
      present,
      attendance: pct(present, rostered),
      overtime: sum(records.map(record => record.overtime)),
      burnout: avg(records.map(record => record.burnoutRiskScore)) * 100,
    }
  }).sort((a, b) => b.burnout - a.burnout)

  const trendOption = {
    grid: { top: 16, bottom: 34, left: 42, right: 42 },
    xAxis: {
      type: 'category',
      data: trend.map(day => day.date),
      axisLabel: { color: '#475569', fontSize: 9, interval: 4 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: [
      {
        type: 'value',
        name: 'Hours',
        axisLabel: { color: '#475569', fontSize: 9 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
      },
      {
        type: 'value',
        name: 'Minutes',
        axisLabel: { color: '#475569', fontSize: 9 },
        splitLine: { show: false },
      },
    ],
    series: [
      { name: 'Lab TAT', type: 'line', data: trend.map(day => Number(day.lab.toFixed(2))), smooth: true, symbol: 'none', lineStyle: { color: '#06B6D4', width: 2 } },
      { name: 'Discharge Process', type: 'line', data: trend.map(day => Number(day.discharge.toFixed(2))), smooth: true, symbol: 'none', lineStyle: { color: '#F59E0B', width: 2 } },
      { name: 'Pharmacy Queue', type: 'bar', yAxisIndex: 1, data: trend.map(day => Number(day.pharmacy.toFixed(1))), itemStyle: { color: '#6366F1', borderRadius: [4, 4, 0, 0] }, barMaxWidth: 12 },
    ],
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC', fontSize: 11 } },
    legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 10 }, itemWidth: 12, itemHeight: 8 },
  }

  const surgicalOption = {
    grid: { top: 12, bottom: 60, left: 42, right: 36 },
    xAxis: {
      type: 'category',
      data: todaySurgicalOps.map(record => config.departments.find(department => department.id === record.departmentId)?.name ?? record.departmentId),
      axisLabel: { color: '#94A3B8', fontSize: 9, rotate: 25, interval: 0 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: [
      {
        type: 'value',
        axisLabel: { color: '#475569', fontSize: 9, formatter: (value: number) => `${value}%` },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
      },
      {
        type: 'value',
        axisLabel: { color: '#475569', fontSize: 9 },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: 'OT Utilization',
        type: 'bar',
        data: todaySurgicalOps.map((record, index) => ({
          value: Number(record.otUtilizationPct.toFixed(1)),
          itemStyle: { color: CHART_COLORS[index % CHART_COLORS.length], borderRadius: [4, 4, 0, 0] },
        })),
        barMaxWidth: 20,
      },
      { name: 'Surgery Delays', type: 'line', yAxisIndex: 1, data: todaySurgicalOps.map(record => record.surgeryDelays), symbolSize: 7, lineStyle: { color: '#EF4444', width: 2 } },
    ],
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
    legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 10 }, itemWidth: 12, itemHeight: 8 },
  }

  const staffOption = {
    grid: { top: 8, bottom: 50, left: 38, right: 12 },
    xAxis: {
      type: 'category',
      data: roleRows.map(row => ROLE_LABELS[row.role]),
      axisLabel: { color: '#94A3B8', fontSize: 9, rotate: 25, interval: 0 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#475569', fontSize: 9, formatter: (value: number) => `${value}%` },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
    },
    series: [{
      type: 'bar',
      data: roleRows.map((row, index) => ({
        value: Number(row.attendance.toFixed(1)),
        itemStyle: { color: row.attendance < 85 ? '#EF4444' : CHART_COLORS[index % CHART_COLORS.length], borderRadius: [4, 4, 0, 0] },
      })),
      barMaxWidth: 22,
    }],
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Operational Efficiency</h1>
        <p className="text-xs text-text-muted mt-0.5">OT throughput, diagnostics turnaround, discharge processing, queues, and workforce reliability</p>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <KPICard
          className="col-span-3"
          label="OT Utilization"
          value={formatKPIValue(todayKPI.otUtilizationPct, 'pct')}
          unit="%"
          delta={todayKPI.otUtilizationPct - (kpiTimeline[1]?.otUtilizationPct ?? todayKPI.otUtilizationPct)}
          deltaLabel="vs yesterday"
          sparkData={trend.map(day => day.ot)}
          sparkColor="#06B6D4"
          accent
        />
        <KPICard
          className="col-span-3"
          label="Staff Attendance"
          value={formatKPIValue(staffPresent || todayKPI.staffAttendancePct, 'pct')}
          unit="%"
          delta={(staffPresent || todayKPI.staffAttendancePct) - (kpiTimeline[1]?.staffAttendancePct ?? todayKPI.staffAttendancePct)}
          deltaLabel="vs yesterday"
          alert={(staffPresent || todayKPI.staffAttendancePct) < 85}
          sparkData={trend.map(day => day.attendance)}
          sparkColor="#10B981"
        />
        <KPICard
          className="col-span-3"
          label="Lab Turnaround"
          value={formatKPIValue(labTurnaround, 'pct')}
          unit="hr"
          delta={labTurnaround - avg(previousOps.map(record => record.labTurnaroundHours))}
          deltaLabel="vs yesterday"
          alert={labTurnaround > 4}
        />
        <KPICard
          className="col-span-3"
          label="Surgery Delays"
          value={totalSurgeryDelays}
          sublabel={`${formatKPIValue(surgeryDelayMinutes, 'pct')} min average delay when delayed`}
          alert={totalSurgeryDelays > 5}
          alertLevel={totalSurgeryDelays > 9 ? 'critical' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Throughput Friction - 30 Days</p>
          <BaseChart option={trendOption} height={260} />
        </div>
        <div className="col-span-5 grid grid-cols-2 gap-4">
          <div className="card p-4 flex flex-col items-center justify-center">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Workforce Burnout Risk</p>
            <GaugeRing value={burnoutRisk} color={burnoutRisk > 55 ? '#EF4444' : burnoutRisk > 35 ? '#F59E0B' : '#10B981'} size={150} />
            <p className="text-xs text-text-muted">{overtimeHours} overtime hours today</p>
          </div>
          <div className="card p-4 space-y-1">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Today Controls</p>
            <MetricRow label="Pharmacy queue" value={formatKPIValue(pharmacyQueue, 'pct')} unit=" min" />
            <MetricRow label="Discharge process" value={formatKPIValue(dischargeProcess, 'pct')} unit=" hr" />
            <MetricRow label="Ambulance response" value={formatKPIValue(ambulanceResponse, 'pct')} unit=" min" />
            <MetricRow label="Nurse ratio" value={`1:${nursePatientRatio > 0 ? (1 / nursePatientRatio).toFixed(1) : '0'}`} />
            <MetricRow label="Rostered staff" value={sum(todayStaff.map(record => record.rostered))} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-5 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Surgical OT Utilization and Delays</p>
          <BaseChart option={surgicalOption} height={260} />
        </div>
        <div className="col-span-4 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Attendance by Staff Role</p>
          <BaseChart option={staffOption} height={260} />
        </div>
        <div className="col-span-3 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Highest Burnout Roles</p>
          <div className="space-y-3">
            {roleRows.slice(0, 5).map(row => (
              <div key={row.role}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-text-secondary">{ROLE_LABELS[row.role]}</span>
                  <span className={cn('kpi-number font-semibold', row.burnout > 55 ? 'text-critical' : row.burnout > 35 ? 'text-warning' : 'text-positive')}>
                    {formatKPIValue(row.burnout, 'pct')}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-elevated overflow-hidden">
                  <div className="h-full rounded-full bg-warning" style={{ width: `${row.burnout}%` }} />
                </div>
                <p className="text-[10px] text-text-muted mt-1">{row.overtime} overtime hours</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-8 card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Department Friction Ranking</p>
            <span className="text-[10px] text-text-muted">Computed from operations and staff records</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-elevated/60 text-text-muted uppercase tracking-wider">
                <tr>
                  <th className="px-3 py-2 font-medium">Department</th>
                  <th className="px-3 py-2 font-medium text-right">Lab TAT</th>
                  <th className="px-3 py-2 font-medium text-right">Pharmacy</th>
                  <th className="px-3 py-2 font-medium text-right">Discharge</th>
                  <th className="px-3 py-2 font-medium text-right">Attendance</th>
                  <th className="px-3 py-2 font-medium text-right">Score</th>
                </tr>
              </thead>
              <tbody>
                {departmentRows.slice(0, 8).map(row => (
                  <tr key={row.id} className="border-t border-border">
                    <td className="px-3 py-2 text-text-primary">{row.name}</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-secondary">{formatKPIValue(row.labTurnaroundHours, 'pct')}h</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-secondary">{formatKPIValue(row.pharmacyQueueMinutes, 'pct')}m</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-secondary">{formatKPIValue(row.dischargeProcessHours, 'pct')}h</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-secondary">{formatKPIValue(row.staffPresentPct, 'pct')}%</td>
                    <td className="px-3 py-2 text-right">
                      <span className={cn('kpi-number font-semibold', row.frictionScore > 95 ? 'text-critical' : row.frictionScore > 75 ? 'text-warning' : 'text-positive')}>
                        {Math.round(row.frictionScore)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="col-span-4 grid grid-cols-2 gap-4">
          {[
            { icon: FlaskConical, label: 'Lab TAT', value: `${formatKPIValue(labTurnaround, 'pct')}h`, text: 'Average across departments' },
            { icon: Pill, label: 'Pharmacy Queue', value: `${formatKPIValue(pharmacyQueue, 'pct')}m`, text: 'Average queue time' },
            { icon: Clock3, label: 'Discharge', value: `${formatKPIValue(dischargeProcess, 'pct')}h`, text: 'Processing duration' },
            { icon: UsersRound, label: 'Overtime', value: overtimeHours, text: 'Staff hours today' },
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
        {[
          { icon: Gauge, title: 'OT Utilization Gap', detail: `${formatKPIValue(todayKPI.otUtilizationPct - 75, 'pct')} pts vs 75% operating benchmark` },
          { icon: ClipboardCheck, title: 'Delay Minutes', detail: `${formatKPIValue(surgeryDelayMinutes, 'pct')} min average delayed case impact` },
          { icon: UsersRound, title: 'Staff Coverage', detail: `${formatKPIValue(staffPresent, 'pct')}% attendance from roster records` },
        ].map(item => (
          <div key={item.title} className="card p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
              <item.icon className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="text-xs font-semibold text-text-primary">{item.title}</p>
              <p className="text-xs text-text-secondary">{item.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
