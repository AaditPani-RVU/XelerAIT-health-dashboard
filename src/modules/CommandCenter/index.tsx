import { useDashboardStore } from '@/store/dashboardStore'
import { useFinancialStore } from '@/store/financialStore'
import { usePatientStore } from '@/store/patientStore'
import { KPICard, formatKPIValue } from '@/components/cards/KPICard'
import { AlertCard } from '@/components/cards/AlertCard'
import { GaugeRing } from '@/components/charts/GaugeRing'
import { BaseChart } from '@/components/charts/BaseChart'
import { formatINR, CHART_COLORS } from '@/lib/utils'
import { hospitalData } from '@/data/dataEngine'

function getSparkData(metric: 'revenue' | 'occupancy' | 'er' | 'satisfaction') {
  return hospitalData.kpiTimeline.slice(0, 30).reverse().map(k => {
    if (metric === 'revenue') return k.revenueMTDinr
    if (metric === 'occupancy') return k.totalBedOccupancyPct
    if (metric === 'er') return k.erWaitTimeMinutes
    return k.patientSatisfactionScore
  })
}

export default function CommandCenter() {
  const { todayKPI, alerts } = useDashboardStore()
  const { departmentSummaries } = useFinancialStore()
  const { getBedOccupancyByWard } = usePatientStore()

  const kpi = todayKPI
  const unresolved = alerts.filter(a => !a.resolvedAt).sort((a, b) => {
    const order = { emergency: 0, critical: 1, warning: 2, info: 3 }
    return order[a.severity] - order[b.severity]
  })

  const wardOccupancy = getBedOccupancyByWard()

  // Department revenue bar chart
  const deptChartOption = {
    grid: { top: 8, bottom: 60, left: 60, right: 16 },
    xAxis: {
      type: 'value' as const,
      axisLabel: { color: '#475569', fontSize: 10, formatter: (v: number) => `₹${(v / 1000000).toFixed(0)}L` },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' as const } },
    },
    yAxis: {
      type: 'category' as const,
      data: [...departmentSummaries].sort((a, b) => a.revenueINR - b.revenueINR).map(d => d.departmentName),
      axisLabel: { color: '#94A3B8', fontSize: 10 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    series: [{
      type: 'bar' as const,
      data: [...departmentSummaries].sort((a, b) => a.revenueINR - b.revenueINR).map((d, i) => ({
        value: d.revenueINR,
        itemStyle: { color: CHART_COLORS[i % CHART_COLORS.length], borderRadius: [0, 4, 4, 0] },
      })),
      barMaxWidth: 18,
      label: {
        show: true, position: 'right' as const, color: '#94A3B8', fontSize: 10,
        formatter: (p: { value: number }) => `₹${(p.value / 1000000).toFixed(1)}L`,
      },
    }],
    tooltip: {
      trigger: 'axis' as const,
      backgroundColor: '#0D1117',
      borderColor: 'rgba(255,255,255,0.1)',
      textStyle: { color: '#F8FAFC', fontSize: 12 },
      formatter: ((params: unknown) => { const p = params as { name: string; value: number }[]; return `${p[0].name}<br/>Revenue: ${formatINR(p[0].value, true)}` }) as unknown as string,
    },
  }

  // Revenue trend line
  const revTimeline = hospitalData.kpiTimeline.slice(0, 30).reverse()
  const revChartOption = {
    grid: { top: 8, bottom: 28, left: 48, right: 16 },
    xAxis: {
      type: 'category' as const,
      data: revTimeline.map(k => k.date.slice(5)),
      axisLabel: { color: '#475569', fontSize: 9, interval: 6 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { color: '#475569', fontSize: 9, formatter: (v: number) => `₹${(v / 1000000).toFixed(0)}L` },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' as const } },
    },
    series: [
      {
        name: 'Revenue',
        type: 'line' as const,
        data: revTimeline.map(k => k.revenueMTDinr),
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#06B6D4', width: 2 },
        areaStyle: {
          color: { type: 'linear' as const, x: 0, y: 0, x2: 0, y2: 1, colorStops: [
            { offset: 0, color: 'rgba(6,182,212,0.25)' },
            { offset: 1, color: 'rgba(6,182,212,0)' },
          ]},
        },
      },
      {
        name: 'Target',
        type: 'line' as const,
        data: revTimeline.map(k => k.revenueTargetMTDinr / 30),
        smooth: false,
        symbol: 'none',
        lineStyle: { color: '#475569', width: 1, type: 'dashed' as const },
      },
    ],
    tooltip: {
      trigger: 'axis' as const,
      backgroundColor: '#0D1117',
      borderColor: 'rgba(255,255,255,0.1)',
      textStyle: { color: '#F8FAFC', fontSize: 11 },
    },
    legend: {
      bottom: 0,
      textStyle: { color: '#475569', fontSize: 10 },
      itemWidth: 12,
      itemHeight: 2,
    },
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page title */}
      <div>
        <h1 className="text-xl font-bold text-text-primary">Command Center</h1>
        <p className="text-xs text-text-muted mt-0.5">Hospital-wide operational & financial pulse · Live</p>
      </div>

      {/* Top row: Health score + KPIs */}
      <div className="grid grid-cols-12 gap-4">
        {/* Health Score */}
        <div className="col-span-2 card p-4 flex flex-col items-center justify-center gap-2">
          <p className="text-[10px] text-text-muted uppercase tracking-widest font-medium">Health Score</p>
          <GaugeRing value={kpi.hospitalHealthScore} autoColor size={130} />
          <p className="text-xs text-text-secondary text-center leading-tight">
            {kpi.hospitalHealthScore >= 75 ? 'Operations Healthy' : kpi.hospitalHealthScore >= 55 ? 'Attention Needed' : 'Critical Review Required'}
          </p>
        </div>

        {/* KPI Grid */}
        <div className="col-span-10 grid grid-cols-4 gap-4">
          <KPICard
            label="Revenue MTD"
            value={formatINR(kpi.revenueMTDinr, true)}
            delta={kpi.revenueMTDvTargetPct}
            deltaLabel="vs target"
            sparkData={getSparkData('revenue')}
            sparkColor="#06B6D4"
            accent
          />
          <KPICard
            label="Bed Occupancy"
            value={formatKPIValue(kpi.totalBedOccupancyPct, 'pct')}
            unit="%"
            delta={kpi.totalBedOccupancyPct - 74}
            deltaLabel="vs avg"
            sparkData={getSparkData('occupancy')}
            sparkColor="#10B981"
            alert={kpi.totalBedOccupancyPct > 90}
            alertLevel="warning"
          />
          <KPICard
            label="ICU Occupancy"
            value={formatKPIValue(kpi.icuOccupancyPct, 'pct')}
            unit="%"
            alert={kpi.icuOccupancyPct > 90}
            alertLevel={kpi.icuOccupancyPct > 95 ? 'critical' : 'warning'}
            sublabel={`${kpi.delayedDischargeCount} delayed discharges`}
          />
          <KPICard
            label="Claim Approval Rate"
            value={formatKPIValue(kpi.claimApprovalRatePct, 'pct')}
            unit="%"
            delta={kpi.claimApprovalRatePct - 87}
            deltaLabel="vs baseline"
            alert={kpi.claimApprovalRatePct < 80}
            alertLevel="warning"
          />
          <KPICard
            label="ER Wait Time"
            value={formatKPIValue(kpi.erWaitTimeMinutes, 'pct')}
            unit="min"
            sparkData={getSparkData('er')}
            sparkColor="#EF4444"
            alert={kpi.erWaitTimeMinutes > 30}
            alertLevel={kpi.erWaitTimeMinutes > 45 ? 'critical' : 'warning'}
          />
          <KPICard
            label="Patient Satisfaction"
            value={formatKPIValue(kpi.patientSatisfactionScore, 'rating')}
            unit="/ 5"
            sparkData={getSparkData('satisfaction')}
            sparkColor="#10B981"
            delta={kpi.patientSatisfactionScore - 4.0}
            deltaLabel="vs baseline"
          />
          <KPICard
            label="Avg Revenue / Patient"
            value={formatINR(kpi.avgRevenuePerPatientINR, true)}
            sublabel={`${kpi.cashCollectionEfficiencyPct.toFixed(1)}% collection efficiency`}
          />
          <KPICard
            label="Claims Blocked"
            value={formatINR(kpi.revenueBlockedInClaimsINR, true)}
            sublabel={`${kpi.pendingClaimsCount} pending claims`}
            alert={kpi.revenueBlockedInClaimsINR > 20000000}
            alertLevel="warning"
          />
        </div>
      </div>

      {/* Middle row */}
      <div className="grid grid-cols-12 gap-4">
        {/* Revenue trend */}
        <div className="col-span-5 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Revenue vs Target — 30 Days</p>
          <BaseChart option={revChartOption} height={200} />
        </div>

        {/* Department revenue */}
        <div className="col-span-4 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Revenue by Department</p>
          <BaseChart option={deptChartOption} height={200} />
        </div>

        {/* Ward occupancy */}
        <div className="col-span-3 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Ward Occupancy</p>
          <div className="space-y-2.5">
            {wardOccupancy.slice(0, 6).map(ward => (
              <div key={ward.ward}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs text-text-secondary truncate">{ward.ward}</span>
                  <span className={`text-xs font-semibold kpi-number ${ward.pct > 90 ? 'text-critical' : ward.pct > 75 ? 'text-warning' : 'text-positive'}`}>
                    {ward.pct}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${ward.pct}%`,
                      backgroundColor: ward.pct > 90 ? '#EF4444' : ward.pct > 75 ? '#F59E0B' : '#10B981',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row: alerts */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Active Alerts & AI Recommendations</p>
          <span className="text-[10px] text-text-muted">{unresolved.length} unresolved</span>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {unresolved.slice(0, 3).map(alert => (
            <AlertCard key={alert.id} alert={alert} />
          ))}
        </div>
      </div>

      {/* ICU gauges row */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'OT Utilization', value: kpi.otUtilizationPct, color: '#6366F1' },
          { label: 'Staff Attendance', value: kpi.staffAttendancePct, color: '#10B981' },
          { label: 'Cash Collection', value: kpi.cashCollectionEfficiencyPct, color: '#F59E0B' },
          { label: 'Readmission Rate', value: kpi.readmissionRatePct * 10, color: kpi.readmissionRatePct > 7 ? '#EF4444' : '#10B981' },
        ].map(g => (
          <div key={g.label} className="card p-4 flex flex-col items-center gap-1">
            <p className="text-[10px] text-text-muted uppercase tracking-wider font-medium">{g.label}</p>
            <GaugeRing value={g.value} color={g.color} size={110} />
            <p className="text-xs text-text-secondary">{g.label === 'Readmission Rate' ? `${kpi.readmissionRatePct.toFixed(1)}%` : `${g.value.toFixed(1)}%`}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
