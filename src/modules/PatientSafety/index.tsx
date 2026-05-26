import { useMemo, useState } from 'react'
import { hospitalData } from '@/data/dataEngine'
import { KPICard } from '@/components/cards/KPICard'
import { BaseChart } from '@/components/charts/BaseChart'
import { formatINR, CHART_COLORS, cn } from '@/lib/utils'
import { ShieldAlert, TrendingDown, TrendingUp, Minus, AlertTriangle, CheckCircle } from 'lucide-react'
import { format, subDays } from 'date-fns'

const TYPE_LABELS: Record<string, string> = {
  hospital_acquired_infection: 'Hospital-Acquired Infection',
  medication_error: 'Medication Error',
  fall: 'Patient Fall',
  pressure_ulcer: 'Pressure Ulcer',
  surgical_complication: 'Surgical Complication',
  wrong_patient_procedure: 'Wrong Patient/Procedure',
  equipment_failure: 'Equipment Failure',
  documentation_error: 'Documentation Error',
  delayed_diagnosis: 'Delayed Diagnosis',
}

const SEV_COLORS: Record<string, string> = {
  near_miss: '#6366F1',
  minor: '#10B981',
  moderate: '#F59E0B',
  major: '#F97316',
  sentinel: '#EF4444',
}

const NABH_BENCHMARKS = {
  mortalityRatePct:        { avg: 2.0,  top: 1.2,  label: 'Mortality Rate',       unit: '%'  },
  haiRatePer1000Days:      { avg: 2.0,  top: 1.0,  label: 'HAI Rate /1000 days',  unit: ''   },
  readmissionRatePct:      { avg: 6.5,  top: 4.0,  label: 'Readmission Rate',     unit: '%'  },
  patientSatisfactionScore:{ avg: 4.0,  top: 4.5,  label: 'Patient Satisfaction', unit: '/5' },
}

export default function PatientSafety() {
  const kpi = hospitalData.todayKPI
  const safety = hospitalData.safetyRecords
  const ops    = hospitalData.operationalMetrics
  const depts  = hospitalData.config.departments

  const [expandedDept, setExpandedDept] = useState<string | null>(null)

  const last30 = useMemo(() => {
    const cutoff = format(subDays(new Date(), 30), 'yyyy-MM-dd')
    return safety.filter(s => s.date >= cutoff)
  }, [safety])

  // --- By type ---
  const byType = useMemo(() => {
    const map: Record<string, number> = {}
    last30.forEach(s => { map[s.type] = (map[s.type] ?? 0) + 1 })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [last30])

  // --- By severity ---
  const bySeverity = useMemo(() => {
    const map: Record<string, number> = {}
    last30.forEach(s => { map[s.severity] = (map[s.severity] ?? 0) + 1 })
    return map
  }, [last30])

  // --- Daily trend (30 days) ---
  const dailyTrend = useMemo(() => {
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = format(subDays(new Date(), 29 - i), 'yyyy-MM-dd')
      return { date: d, count: safety.filter(s => s.date === d).length }
    })
    // 7-day rolling avg
    return days.map((d, i) => ({
      ...d,
      rolling: i >= 6
        ? days.slice(i - 6, i + 1).reduce((s, x) => s + x.count, 0) / 7
        : null,
    }))
  }, [safety])

  // --- Dept safety scorecard ---
  const deptScorecard = useMemo(() =>
    depts.map(dept => {
      const records = last30.filter(s => s.departmentId === dept.id)
      const major   = records.filter(s => s.severity === 'major' || s.severity === 'sentinel').length
      const nearMiss = records.filter(s => s.severity === 'near_miss').length
      const unresolved = records.filter(s => !s.resolved).length
      const resolutionRate = records.length > 0
        ? Math.round(((records.length - unresolved) / records.length) * 100)
        : 100
      return { dept, total: records.length, major, nearMiss, unresolved, resolutionRate }
    }).sort((a, b) => b.total - a.total)
  , [depts, last30])

  // --- Nurse/patient ratio by dept ---
  const nurseRatios = useMemo(() => {
    const latestDate = ops[0]?.date
    return depts.map(dept => {
      const rec = ops.find(o => o.departmentId === dept.id && o.date === latestDate)
      const ratio = rec?.nursePatientRatio ?? 0.2
      return { name: dept.name, ratio, label: `1:${Math.round(1 / ratio)}` }
    })
  }, [depts, ops])

  // ─── Charts ───────────────────────────────────────────────

  const typeChartOption = {
    grid: { top: 4, bottom: 4, left: 200, right: 60 },
    xAxis: { type: 'value', axisLabel: { color: '#475569', fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } } },
    yAxis: { type: 'category', data: byType.map(([t]) => TYPE_LABELS[t] ?? t), axisLabel: { color: '#94A3B8', fontSize: 10 }, axisLine: { show: false }, axisTick: { show: false } },
    series: [{
      type: 'bar', barMaxWidth: 16,
      data: byType.map(([, v], i) => ({ value: v, itemStyle: { color: CHART_COLORS[i % CHART_COLORS.length], borderRadius: [0, 4, 4, 0] } })),
      label: { show: true, position: 'right', color: '#94A3B8', fontSize: 10, formatter: '{c}' },
    }],
    tooltip: { backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
  }

  const sevDonutOption = {
    tooltip: { trigger: 'item', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
    legend: { bottom: 0, textStyle: { color: '#94A3B8', fontSize: 10 }, itemWidth: 10, itemHeight: 10 },
    series: [{
      type: 'pie', radius: ['50%', '75%'], center: ['50%', '45%'],
      label: { show: false },
      data: Object.entries(bySeverity).map(([k, v]) => ({
        name: k.replace('_', ' '),
        value: v,
        itemStyle: { color: SEV_COLORS[k] ?? '#94A3B8' },
      })),
    }],
  }

  const trendChartOption = {
    grid: { top: 8, bottom: 28, left: 36, right: 16 },
    xAxis: { type: 'category', data: dailyTrend.map(d => d.date.slice(5)), axisLabel: { color: '#475569', fontSize: 9, interval: 6 }, axisLine: { show: false }, axisTick: { show: false } },
    yAxis: { type: 'value', axisLabel: { color: '#475569', fontSize: 9 }, splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } }, minInterval: 1 },
    series: [
      {
        name: 'Daily', type: 'bar', data: dailyTrend.map(d => d.count), barMaxWidth: 10,
        itemStyle: { color: 'rgba(239,68,68,0.5)', borderRadius: [2, 2, 0, 0] },
      },
      {
        name: '7-Day Avg', type: 'line', data: dailyTrend.map(d => d.rolling ? +d.rolling.toFixed(1) : null),
        smooth: true, symbol: 'none', connectNulls: true,
        lineStyle: { color: '#F59E0B', width: 2 },
      },
    ],
    legend: { bottom: 0, textStyle: { color: '#94A3B8', fontSize: 10 }, itemWidth: 10, itemHeight: 2 },
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Patient Safety & Care Quality</h1>
        <p className="text-xs text-text-muted mt-0.5">Clinical quality indicators, safety incidents, and NABH benchmarking</p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-4 gap-4">
        <KPICard
          label="HAI Rate / 1000 Days"
          value={kpi.haiRatePer1000Days.toFixed(2)}
          sublabel="NABH benchmark: 2.0"
          alert={kpi.haiRatePer1000Days > 2.5}
          alertLevel="warning"
          accent={kpi.haiRatePer1000Days <= 2.0}
        />
        <KPICard
          label="Readmission Rate"
          value={kpi.readmissionRatePct.toFixed(1)}
          unit="%"
          sublabel="Benchmark: 6.5%"
          alert={kpi.readmissionRatePct > 7}
          alertLevel={kpi.readmissionRatePct > 9 ? 'critical' : 'warning'}
          delta={kpi.readmissionRatePct - 6.5}
          deltaLabel="vs benchmark"
        />
        <KPICard
          label="Safety Incidents (30d)"
          value={last30.length}
          sublabel={`${last30.filter(s => s.severity === 'major' || s.severity === 'sentinel').length} major / sentinel`}
          alert={last30.filter(s => s.severity === 'major' || s.severity === 'sentinel').length > 2}
          alertLevel="critical"
        />
        <KPICard
          label="Patient Satisfaction"
          value={kpi.patientSatisfactionScore.toFixed(1)}
          unit="/ 5"
          sublabel="NABH benchmark: 4.0"
          delta={kpi.patientSatisfactionScore - 4.0}
          deltaLabel="vs benchmark"
          accent={kpi.patientSatisfactionScore >= 4.0}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-5 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Incidents by Type — Last 30 Days</p>
          <BaseChart option={typeChartOption} height={byType.length * 32 + 24} />
        </div>
        <div className="col-span-3 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Severity Distribution</p>
          <BaseChart option={sevDonutOption} height={220} />
          <div className="mt-2 space-y-1">
            {Object.entries(bySeverity).map(([sev, count]) => (
              <div key={sev} className="flex justify-between text-xs">
                <span style={{ color: SEV_COLORS[sev] }} className="capitalize">{sev.replace('_', ' ')}</span>
                <span className="text-text-secondary kpi-number">{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="col-span-4 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Daily Incident Trend</p>
          <BaseChart option={trendChartOption} height={220} />
        </div>
      </div>

      {/* NABH Quality Indicators */}
      <div>
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">NABH Quality Benchmarking</p>
        <div className="grid grid-cols-4 gap-4">
          {(Object.entries(NABH_BENCHMARKS) as [keyof typeof NABH_BENCHMARKS, typeof NABH_BENCHMARKS[keyof typeof NABH_BENCHMARKS]][]).map(([key, bench]) => {
            const actual = kpi[key as keyof typeof kpi] as number
            const isGood = key === 'patientSatisfactionScore'
              ? actual >= bench.avg
              : actual <= bench.avg
            const isTop = key === 'patientSatisfactionScore'
              ? actual >= bench.top
              : actual <= bench.top
            const delta = key === 'patientSatisfactionScore'
              ? actual - bench.avg
              : bench.avg - actual
            return (
              <div key={key} className={cn('card p-4 border', isTop ? 'border-positive/30' : isGood ? 'border-accent/20' : 'border-warning/30')}>
                <p className="text-[10px] text-text-muted uppercase tracking-wider mb-2">{bench.label}</p>
                <p className="text-2xl font-bold kpi-number" style={{ color: isTop ? '#10B981' : isGood ? '#06B6D4' : '#F59E0B' }}>
                  {typeof actual === 'number' ? actual.toFixed(key === 'patientSatisfactionScore' ? 1 : 2) : actual}{bench.unit}
                </p>
                <div className="mt-2 space-y-1 text-xs">
                  <div className="flex justify-between text-text-muted">
                    <span>NABH Avg</span><span className="kpi-number">{bench.avg}{bench.unit}</span>
                  </div>
                  <div className="flex justify-between text-text-muted">
                    <span>Top Quartile</span><span className="kpi-number">{bench.top}{bench.unit}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    {delta >= 0
                      ? <TrendingUp className="w-3 h-3" style={{ color: '#10B981' }} />
                      : <TrendingDown className="w-3 h-3" style={{ color: '#EF4444' }} />}
                    <span style={{ color: delta >= 0 ? '#10B981' : '#EF4444' }} className="font-medium">
                      {isTop ? 'Top Quartile' : isGood ? 'Above Average' : 'Below Average'}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Dept scorecard + Nurse ratios */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Department Safety Scorecard</p>
          <div className="overflow-hidden rounded-xl border border-[rgba(255,255,255,0.06)]">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.02)]">
                  {['Department', 'Total', 'Major/Sentinel', 'Near Miss', 'Unresolved', 'Resolution %'].map(h => (
                    <th key={h} className="text-left px-3 py-2.5 text-text-muted font-medium uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {deptScorecard.map(({ dept, total, major, nearMiss, unresolved, resolutionRate }) => (
                  <tr
                    key={dept.id}
                    className="border-b border-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.02)] cursor-pointer"
                    onClick={() => setExpandedDept(expandedDept === dept.id ? null : dept.id)}
                  >
                    <td className="px-3 py-2.5 text-text-primary font-medium">{dept.name}</td>
                    <td className="px-3 py-2.5 kpi-number font-semibold" style={{ color: total > 5 ? '#EF4444' : total >= 3 ? '#F59E0B' : '#10B981' }}>{total}</td>
                    <td className="px-3 py-2.5 kpi-number" style={{ color: major > 0 ? '#EF4444' : '#94A3B8' }}>{major}</td>
                    <td className="px-3 py-2.5 text-text-secondary kpi-number">{nearMiss}</td>
                    <td className="px-3 py-2.5 kpi-number" style={{ color: unresolved > 2 ? '#F59E0B' : '#94A3B8' }}>{unresolved}</td>
                    <td className="px-3 py-2.5 kpi-number font-semibold" style={{ color: resolutionRate >= 90 ? '#10B981' : resolutionRate >= 70 ? '#F59E0B' : '#EF4444' }}>
                      {resolutionRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col-span-5 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Nurse-to-Patient Ratio by Department</p>
          <div className="space-y-3">
            {nurseRatios.slice(0, 8).map(({ name, ratio, label }) => {
              const color = ratio > 0.25 ? '#10B981' : ratio > 0.16 ? '#F59E0B' : '#EF4444'
              const pct = Math.min(100, ratio * 400)
              return (
                <div key={name}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-text-secondary truncate max-w-[140px]">{name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs kpi-number font-semibold" style={{ color }}>{label}</span>
                      {ratio > 0.25
                        ? <CheckCircle className="w-3 h-3" style={{ color: '#10B981' }} />
                        : <AlertTriangle className="w-3 h-3" style={{ color }} />}
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-elevated overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                  </div>
                </div>
              )
            })}
            <p className="text-[10px] text-text-muted pt-1">Target: ≥ 1:4 ratio (green). 1:5–1:6 (amber). Below 1:6 (red).</p>
          </div>
        </div>
      </div>

      {/* Unresolved critical incidents */}
      {last30.filter(s => (s.severity === 'major' || s.severity === 'sentinel') && !s.resolved).length > 0 && (
        <div>
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">
            Unresolved Major / Sentinel Events
          </p>
          <div className="grid grid-cols-3 gap-3">
            {last30.filter(s => (s.severity === 'major' || s.severity === 'sentinel') && !s.resolved).slice(0, 6).map(ev => (
              <div key={ev.id} className="card p-3 border border-critical/20 bg-critical/5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" style={{ color: SEV_COLORS[ev.severity] }} />
                  <span className="text-xs font-semibold text-text-primary capitalize">{ev.severity}</span>
                  <span className="ml-auto text-[10px] text-text-muted">{ev.date}</span>
                </div>
                <p className="text-xs text-text-secondary">{TYPE_LABELS[ev.type] ?? ev.type}</p>
                <p className="text-[10px] text-text-muted">{hospitalData.config.departments.find(d => d.id === ev.departmentId)?.name}</p>
                {ev.rootCause && <p className="text-[10px] text-text-muted italic">Root: {ev.rootCause}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
