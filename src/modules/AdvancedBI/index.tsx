import { useMemo, useState } from 'react'
import { hospitalData } from '@/data/dataEngine'
import { KPICard } from '@/components/cards/KPICard'
import { BaseChart } from '@/components/charts/BaseChart'
import { formatINR, CHART_COLORS, scoreColor, trendColor, cn } from '@/lib/utils'
import {
  TrendingUp, AlertCircle, ChevronDown, ChevronRight,
  Lightbulb, Target, BarChart2, ArrowRight,
} from 'lucide-react'

const NABH_BENCHMARKS = [
  { label: 'Bed Occupancy',      key: 'totalBedOccupancyPct',      ours: 0, nabh: 72,  top: 82,  unit: '%',   higherBetter: true  },
  { label: 'ALOS (days)',        key: 'avgLOSDays',                 ours: 0, nabh: 4.5, top: 3.8, unit: 'd',   higherBetter: false },
  { label: 'Readmission Rate',   key: 'readmissionRatePct',         ours: 0, nabh: 7.0, top: 4.5, unit: '%',   higherBetter: false },
  { label: 'HAI Rate /1000',     key: 'haiRatePer1000Days',         ours: 0, nabh: 2.0, top: 1.0, unit: '',    higherBetter: false },
  { label: 'Claim Approval',     key: 'claimApprovalRatePct',       ours: 0, nabh: 85,  top: 93,  unit: '%',   higherBetter: true  },
  { label: 'Patient Satisfaction',key:'patientSatisfactionScore',   ours: 0, nabh: 4.0, top: 4.5, unit: '/5',  higherBetter: true  },
  { label: 'OT Utilization',     key: 'otUtilizationPct',           ours: 0, nabh: 75,  top: 88,  unit: '%',   higherBetter: true  },
  { label: 'Mortality Rate',     key: 'mortalityRatePct',           ours: 0, nabh: 2.0, top: 1.2, unit: '%',   higherBetter: false },
]

const ROOT_CAUSES = [
  {
    id: 'dengue',
    title: 'Revenue Dip — 3 Weeks Ago',
    severity: 'resolved',
    chain: [
      { label: 'Dengue Seasonal Surge', detail: 'Jul–Sep monsoon spike, 60% above baseline' },
      { label: 'ER Overload (+60%)', detail: '35 → 56 daily ER visits at peak' },
      { label: 'Elective Postponements', detail: '28 elective surgeries deferred' },
      { label: '18% Revenue Dip', detail: '₹75L revenue lost over 6 days' },
      { label: 'Recovery Underway', detail: 'Revenue normalising, back to ₹42L/day' },
    ],
  },
  {
    id: 'claims',
    title: 'New India Assurance Rejection Spike',
    severity: 'active',
    chain: [
      { label: 'Coding Team Turnover', detail: '2 senior coders resigned in April' },
      { label: 'ICD-10 Mismatch in Cardiology', detail: 'New coders unfamiliar with CABG codes' },
      { label: 'Rejection Rate 14% → 23%', detail: 'Spike over past 2 weeks' },
      { label: '₹38.2L at Risk', detail: '89 claims in dispute, avg age 18 days' },
    ],
  },
  {
    id: 'icu',
    title: 'ICU Overcrowding — Ongoing',
    severity: 'active',
    chain: [
      { label: 'Post-Dengue Patients', detail: '6 dengue patients still in ICU recovery' },
      { label: 'Step-Down Delayed', detail: 'HDU capacity at 88%, no room to transfer' },
      { label: 'ICU at 94%', detail: 'Only 4 beds available, all reserved' },
      { label: 'Diversion Risk', detail: '3 ambulances diverted yesterday' },
    ],
  },
]

const OPPORTUNITIES = [
  {
    title: 'Cardiology OT Expansion',
    detail: 'Add 1 elective slot on Tuesdays — 4 additional CABG/PTCA per month',
    impact: 1800000,
    period: '/month',
    icon: '🫀',
  },
  {
    title: 'PET-CT External Referrals',
    detail: '3 idle slots/day → partner with 2 oncology clinics at ₹55,000/scan',
    impact: 5400000,
    period: '/year',
    icon: '🔬',
  },
  {
    title: 'Nephrology Evening Dialysis',
    detail: 'Expand to evening shift — 6 additional sessions/day at ₹2,800/session',
    impact: 840000,
    period: '/month',
    icon: '💧',
  },
  {
    title: 'Orthopaedics Day-Care Procedures',
    detail: 'Convert 4 minor ortho cases/week to day-care — reduce bed pressure',
    impact: 600000,
    period: '/month',
    icon: '🦴',
  },
]

export default function AdvancedBI() {
  const kpi = hospitalData.todayKPI
  const depts = hospitalData.departmentSummaries
  const timeline = hospitalData.kpiTimeline

  const [expandedRoot, setExpandedRoot] = useState<string | null>(null)

  // MoM revenue growth
  const momGrowth = useMemo(() => {
    const last30 = timeline.slice(0, 30).reduce((s, k) => s + k.revenueMTDinr, 0)
    const prev30 = timeline.slice(30, 60).reduce((s, k) => s + k.revenueMTDinr, 0)
    return prev30 > 0 ? ((last30 - prev30) / prev30) * 100 : 0
  }, [timeline])

  const topMargin   = useMemo(() => Math.max(...depts.map(d => d.grossMarginPct)), [depts])
  const needsAction = useMemo(() => depts.filter(d => d.performanceScore < 55 || d.trend === 'declining').length, [depts])

  // Scatter / performance matrix
  const scatterOption = useMemo(() => {
    const maxRev = Math.max(...depts.map(d => d.revenueINR))
    const data = depts.map(d => ({
      name: d.departmentName,
      value: [d.revenueINR / 100000, d.grossMarginPct, d.patientCount],
      itemStyle: { color: trendColor(d.trend) },
    }))
    return {
      grid: { top: 32, bottom: 40, left: 56, right: 24 },
      xAxis: {
        type: 'value', name: 'Revenue (₹L)', nameTextStyle: { color: '#475569', fontSize: 10 },
        axisLabel: { color: '#475569', fontSize: 10, formatter: (v: number) => `₹${v}L` },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
      },
      yAxis: {
        type: 'value', name: 'Margin %', nameTextStyle: { color: '#475569', fontSize: 10 },
        axisLabel: { color: '#475569', fontSize: 10, formatter: (v: number) => `${v}%` },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
      },
      tooltip: {
        backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)',
        textStyle: { color: '#F8FAFC', fontSize: 11 },
        formatter: (p: { name: string; value: number[] }) =>
          `<b>${p.name}</b><br/>Revenue: ₹${p.value[0].toFixed(0)}L<br/>Margin: ${p.value[1].toFixed(1)}%<br/>Patients: ${p.value[2]}`,
      },
      series: [{
        type: 'scatter',
        data,
        symbolSize: (val: number[]) => Math.max(12, Math.min(40, val[2] / 8)),
        label: { show: true, formatter: '{b}', position: 'top', color: '#94A3B8', fontSize: 9 },
      }],
      graphic: [
        { type: 'text', left: '52%', top: 32, style: { text: 'Stars ★', fill: 'rgba(16,185,129,0.4)', fontSize: 10 } },
        { type: 'text', left: 56, top: 32, style: { text: '? Marks', fill: 'rgba(99,102,241,0.4)', fontSize: 10 } },
        { type: 'text', left: '52%', bottom: 48, style: { text: 'Cash Cows', fill: 'rgba(245,158,11,0.4)', fontSize: 10 } },
        { type: 'text', left: 56, bottom: 48, style: { text: 'Dogs', fill: 'rgba(239,68,68,0.3)', fontSize: 10 } },
      ],
      markLine: {
        silent: true,
        lineStyle: { color: 'rgba(255,255,255,0.08)', type: 'dashed' },
        data: [
          { xAxis: maxRev / 200000 },
          { yAxis: 25 },
        ],
      },
    }
  }, [depts])

  // Dept intervention table
  const interventions = useMemo(() =>
    depts
      .filter(d => d.performanceScore < 70 || d.trend === 'declining' || d.avgLOSVsBenchmarkDays > 0.5)
      .map(d => {
        let issue = ''
        let action = ''
        let impact = 0
        if (d.avgLOSVsBenchmarkDays > 0.5) {
          issue = `LOS ${d.avgLOSVsBenchmarkDays.toFixed(1)}d above benchmark`
          action = 'Expedite physio & discharge planning review'
          impact = Math.round(d.avgLOSVsBenchmarkDays * d.patientCount * 12000)
        } else if (d.trend === 'declining') {
          issue = `Revenue trend declining (${d.revenueVsPrevPeriodPct.toFixed(1)}% MoM)`
          action = 'Schedule department head review — identify volume drop root cause'
          impact = Math.abs(Math.round(d.revenueINR * 0.08))
        } else if (d.claimApprovalRatePct < 82) {
          issue = `Claim approval at ${d.claimApprovalRatePct.toFixed(1)}% — below 82% threshold`
          action = 'Coding audit + documentation training for billing team'
          impact = Math.round(d.revenueINR * 0.04)
        } else {
          issue = `Performance score ${Math.round(d.performanceScore)} — below threshold`
          action = 'Review occupancy & referral pipeline with HOD'
          impact = Math.round(d.revenueINR * 0.05)
        }
        return { dept: d.departmentName, trend: d.trend, score: d.performanceScore, issue, action, impact }
      })
  , [depts])

  // Benchmark data
  const benchmarkRows = useMemo(() =>
    NABH_BENCHMARKS.map(b => {
      const actual = kpi[b.key as keyof typeof kpi] as number ?? 0
      const aboveAvg = b.higherBetter ? actual >= b.nabh : actual <= b.nabh
      const isTop    = b.higherBetter ? actual >= b.top  : actual <= b.top
      return { ...b, actual, aboveAvg, isTop }
    })
  , [kpi])

  // AI bullet points computed from data
  const topDept = [...depts].sort((a, b) => b.revenueINR - a.revenueINR)[0]
  const decliningDepts = depts.filter(d => d.trend === 'declining').map(d => d.departmentName)
  const blockedClaims  = formatINR(kpi.revenueBlockedInClaimsINR, true)
  const revForecast    = formatINR(kpi.revenueTargetMTDinr * 1.015, true)

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Advanced Business Intelligence</h1>
        <p className="text-xs text-text-muted mt-0.5">Root cause analysis · Growth opportunities · Strategic benchmarking</p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-4 gap-4">
        <KPICard label="Hospital Health Score" value={Math.round(kpi.hospitalHealthScore)} unit="/ 100" accent={kpi.hospitalHealthScore >= 75} sublabel={kpi.hospitalHealthScore >= 75 ? 'Healthy' : kpi.hospitalHealthScore >= 55 ? 'Attention needed' : 'Review required'} />
        <KPICard label="Revenue Growth MoM" value={momGrowth.toFixed(1)} unit="%" delta={momGrowth} deltaLabel="vs prev month" accent={momGrowth > 0} />
        <KPICard label="Best Dept Margin" value={topMargin.toFixed(1)} unit="%" sublabel={depts.find(d => d.grossMarginPct === topMargin)?.departmentName} accent />
        <KPICard label="Needs Intervention" value={needsAction} unit="depts" alert={needsAction > 2} alertLevel={needsAction > 4 ? 'critical' : 'warning'} sublabel="Score < 55 or declining" />
      </div>

      {/* Performance matrix + Root cause */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-6 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">Department Performance Matrix</p>
          <p className="text-[10px] text-text-muted mb-3">X = Revenue · Y = Margin % · Size = Patient Volume · Color = Trend</p>
          <BaseChart option={scatterOption} height={280} />
          <div className="flex gap-4 mt-2 justify-center">
            {[{ color: '#10B981', label: 'Improving' }, { color: '#F59E0B', label: 'Stable' }, { color: '#EF4444', label: 'Declining' }].map(l => (
              <div key={l.label} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: l.color }} />
                <span className="text-[10px] text-text-muted">{l.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="col-span-6 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Root Cause Analysis</p>
          <div className="space-y-2">
            {ROOT_CAUSES.map(rc => (
              <div key={rc.id} className={cn('rounded-xl border overflow-hidden', rc.severity === 'active' ? 'border-critical/20' : 'border-positive/20')}>
                <button
                  className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-[rgba(255,255,255,0.02)] transition-colors"
                  onClick={() => setExpandedRoot(expandedRoot === rc.id ? null : rc.id)}
                >
                  <div className="flex items-center gap-2">
                    <div className={cn('w-1.5 h-1.5 rounded-full', rc.severity === 'active' ? 'bg-critical animate-pulse' : 'bg-positive')} />
                    <span className="text-xs font-semibold text-text-primary">{rc.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-medium', rc.severity === 'active' ? 'bg-critical/10 text-critical border border-critical/20' : 'bg-positive/10 text-positive border border-positive/20')}>
                      {rc.severity === 'active' ? 'Active' : 'Resolved'}
                    </span>
                    {expandedRoot === rc.id ? <ChevronDown className="w-3.5 h-3.5 text-text-muted" /> : <ChevronRight className="w-3.5 h-3.5 text-text-muted" />}
                  </div>
                </button>
                {expandedRoot === rc.id && (
                  <div className="px-4 pb-3 pt-1">
                    <div className="flex items-start gap-0 overflow-x-auto pb-1">
                      {rc.chain.map((step, i) => (
                        <div key={i} className="flex items-center shrink-0">
                          <div className="text-center max-w-[110px]">
                            <div className="px-2 py-1.5 rounded-lg border border-[rgba(255,255,255,0.08)] bg-elevated text-center">
                              <p className="text-[10px] font-semibold text-text-primary leading-tight">{step.label}</p>
                              <p className="text-[9px] text-text-muted mt-0.5 leading-tight">{step.detail}</p>
                            </div>
                          </div>
                          {i < rc.chain.length - 1 && <ArrowRight className="w-3 h-3 text-text-muted mx-1 shrink-0" />}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Growth Opportunities */}
      <div>
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Growth Opportunity Scanner</p>
        <div className="grid grid-cols-4 gap-4">
          {OPPORTUNITIES.map(opp => (
            <div key={opp.title} className="card p-4 border border-accent/20 space-y-3">
              <div className="flex items-start gap-2">
                <span className="text-lg">{opp.icon}</span>
                <div>
                  <p className="text-xs font-semibold text-text-primary">{opp.title}</p>
                  <p className="text-[10px] text-text-muted mt-0.5 leading-tight">{opp.detail}</p>
                </div>
              </div>
              <div className="flex items-baseline gap-1 pt-1 border-t border-[rgba(255,255,255,0.06)]">
                <TrendingUp className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="text-base font-bold text-accent kpi-number">{formatINR(opp.impact, true)}</span>
                <span className="text-[10px] text-text-muted">{opp.period}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Intervention recommender + NABH benchmark */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Department Intervention Recommender</p>
          <div className="overflow-hidden rounded-xl border border-[rgba(255,255,255,0.06)]">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.02)]">
                  {['Department', 'Issue', 'Recommended Action', 'Est. Impact'].map(h => (
                    <th key={h} className="text-left px-3 py-2.5 text-text-muted font-medium uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {interventions.map(row => (
                  <tr key={row.dept} className="border-b border-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.02)]">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: trendColor(row.trend) }} />
                        <span className="text-text-primary font-medium">{row.dept}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-text-muted max-w-[140px]">{row.issue}</td>
                    <td className="px-3 py-2.5 text-text-secondary max-w-[160px]">{row.action}</td>
                    <td className="px-3 py-2.5 text-positive kpi-number font-semibold">+{formatINR(row.impact, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col-span-5 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">NABH Benchmarking</p>
          <div className="space-y-2.5">
            {benchmarkRows.map(row => {
              const statusColor = row.isTop ? '#10B981' : row.aboveAvg ? '#06B6D4' : '#F59E0B'
              const statusLabel = row.isTop ? 'Top Quartile' : row.aboveAvg ? 'Above Avg' : 'Below Avg'
              return (
                <div key={row.key} className="flex items-center gap-2">
                  <span className="text-[10px] text-text-muted w-28 shrink-0">{row.label}</span>
                  <div className="flex-1 h-1.5 rounded-full bg-elevated overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${row.higherBetter ? (row.actual / row.top) * 100 : (1 - (row.actual - row.top) / (row.nabh - row.top + 1)) * 100}%`,
                        backgroundColor: statusColor,
                        maxWidth: '100%',
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold kpi-number w-12 text-right" style={{ color: statusColor }}>
                    {row.actual.toFixed(row.unit === '/5' ? 1 : 1)}{row.unit}
                  </span>
                  <span className="text-[9px] font-medium w-20 shrink-0" style={{ color: statusColor }}>{statusLabel}</span>
                </div>
              )
            })}
            <div className="pt-2 border-t border-[rgba(255,255,255,0.06)] flex gap-4">
              {[{ c: '#10B981', l: 'Top Quartile' }, { c: '#06B6D4', l: 'Above Avg' }, { c: '#F59E0B', l: 'Below Avg' }].map(x => (
                <div key={x.l} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: x.c }} />
                  <span className="text-[9px] text-text-muted">{x.l}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* AI Strategic Summary */}
      <div className="card p-5 border-l-4" style={{ borderLeftColor: '#06B6D4' }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 rounded-lg bg-accent/10 border border-accent/20">
            <Lightbulb className="w-4 h-4 text-accent" />
          </div>
          <div>
            <p className="text-sm font-bold text-text-primary">AI Executive Briefing — Strategic Priorities</p>
            <p className="text-[10px] text-text-muted">AI-generated from live hospital data · {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
        </div>
        <div className="space-y-3">
          {[
            {
              icon: <BarChart2 className="w-4 h-4 shrink-0" style={{ color: '#10B981' }} />,
              text: `${topDept?.departmentName} is the strongest value driver at ${topDept?.grossMarginPct.toFixed(1)}% gross margin — prioritize OT slot expansion and senior consultant retention for Q3.`,
            },
            {
              icon: <AlertCircle className="w-4 h-4 shrink-0" style={{ color: '#EF4444' }} />,
              text: `${blockedClaims} blocked in insurance claims — New India Assurance coding errors in Cardiology are the primary root cause. Escalate to Medical Director and schedule coder training this week.`,
            },
            {
              icon: <AlertCircle className="w-4 h-4 shrink-0" style={{ color: '#F59E0B' }} />,
              text: `ICU at ${kpi.icuOccupancyPct.toFixed(0)}% — 4 step-down decisions needed today. Failure to act risks ambulance diversions and ₹8.4L/day revenue loss.`,
            },
            {
              icon: <TrendingUp className="w-4 h-4 shrink-0" style={{ color: '#06B6D4' }} />,
              text: `Post-dengue recovery on track — daily revenue trending toward ${revForecast} monthly target. Elective backlog clearance is ahead of schedule.`,
            },
            {
              icon: <Target className="w-4 h-4 shrink-0" style={{ color: '#8B5CF6' }} />,
              text: decliningDepts.length > 0
                ? `${decliningDepts.slice(0, 3).join(', ')} show declining performance trend — schedule department head reviews before end of week to prevent Q3 shortfall.`
                : `All departments showing stable or improving trends — focus on growth opportunities in Cardiology and PET-CT monetization to exceed Q3 revenue target.`,
            },
          ].map((item, i) => (
            <div key={i} className="flex gap-3 items-start p-3 rounded-lg bg-elevated/60 border border-[rgba(255,255,255,0.04)]">
              {item.icon}
              <p className="text-xs text-text-secondary leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
