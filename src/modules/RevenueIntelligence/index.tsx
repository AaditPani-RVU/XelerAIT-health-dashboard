import { useMemo } from 'react'
import { BaseChart } from '@/components/charts/BaseChart'
import { KPICard } from '@/components/cards/KPICard'
import { hospitalData } from '@/data/dataEngine'
import { CHART_COLORS, cn, formatINR, scoreColor, trendColor } from '@/lib/utils'
import type { PayerType } from '@/data/schema'

const tooltip = {
  backgroundColor: '#0D1117',
  borderColor: 'rgba(255,255,255,0.1)',
  textStyle: { color: '#F8FAFC' },
}

const splitLine = { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' as const } }
const axisLine = { lineStyle: { color: 'rgba(255,255,255,0.06)' } }
const axisLabel = { color: '#475569', fontSize: 11 }

function pct(numerator: number, denominator: number) {
  return denominator > 0 ? (numerator / denominator) * 100 : 0
}

function titleCase(value: string) {
  return value.split('_').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}

export default function RevenueIntelligence() {
  const {
    kpi,
    sparkData,
    revenueTrend,
    departmentRevenue,
    payerMix,
    blockedClaims,
    blockedClaimCount,
    cashCollectionGapPct,
    topRejection,
  } = useMemo(() => {
    const timeline = hospitalData.kpiTimeline.slice(0, 30).reverse()
    const pendingStatuses = new Set(['submitted', 'pre_auth_pending', 'under_review', 'approved', 'appeal_filed'])
    const rejectedClaims = hospitalData.claims.filter(claim => claim.status === 'rejected')

    const blockedClaimsValue = hospitalData.claims
      .filter(claim => pendingStatuses.has(claim.status))
      .reduce((sum, claim) => sum + claim.claimedAmountINR, 0)

    const netRevenue = hospitalData.revenueRecords.reduce((sum, record) => sum + record.netAmountINR, 0)
    const collectedRevenue = hospitalData.revenueRecords.reduce((sum, record) => sum + record.collectedAmountINR, 0)

    const rejectionMap = rejectedClaims.reduce<Record<string, { count: number; amount: number }>>((acc, claim) => {
      const reason = claim.rejectionReason ?? 'unknown'
      acc[reason] = acc[reason] ?? { count: 0, amount: 0 }
      acc[reason].count += 1
      acc[reason].amount += claim.claimedAmountINR
      return acc
    }, {})

    const payerRevenueByType = hospitalData.payerSummaries.reduce<Record<PayerType, number>>((acc, payer) => {
      acc[payer.payerType] = (acc[payer.payerType] ?? 0) + payer.totalClaimAmountINR
      return acc
    }, {
      private_insurance: 0,
      government_scheme: 0,
      self_pay: 0,
      corporate_tpa: 0,
    })

    return {
      kpi: hospitalData.todayKPI,
      sparkData: timeline.map(item => item.revenueMTDinr),
      revenueTrend: timeline.map(item => ({
        date: item.date.slice(5),
        revenueLakhs: item.revenueMTDinr / 100000,
        targetLakhs: item.revenueTargetMTDinr / 30 / 100000,
      })),
      departmentRevenue: [...hospitalData.departmentSummaries].sort((a, b) => b.revenueINR - a.revenueINR),
      payerMix: (Object.entries(payerRevenueByType) as Array<[PayerType, number]>).map(([type, value]) => ({
        name: titleCase(type),
        value,
      })).filter(item => item.value > 0),
      blockedClaims: blockedClaimsValue,
      blockedClaimCount: hospitalData.claims.filter(claim => pendingStatuses.has(claim.status)).length,
      cashCollectionGapPct: 100 - pct(collectedRevenue, netRevenue),
      topRejection: Object.entries(rejectionMap).sort((a, b) => b[1].amount - a[1].amount)[0] ?? null,
    }
  }, [])

  const revenueTrendOption = useMemo(() => ({
    grid: { top: 18, bottom: 34, left: 52, right: 18 },
    xAxis: {
      type: 'category' as const,
      data: revenueTrend.map(item => item.date),
      axisLabel: { ...axisLabel, interval: 5 },
      axisLine,
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { ...axisLabel, formatter: (value: number) => `${value.toFixed(0)}L` },
      axisLine,
      splitLine,
    },
    tooltip: {
      ...tooltip,
      trigger: 'axis' as const,
      formatter: (params: Array<{ seriesName: string; value: number }>) => params
        .map(item => `${item.seriesName}: ${item.value.toFixed(1)} L`)
        .join('<br/>'),
    },
    legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 11 }, itemWidth: 14, itemHeight: 3 },
    series: [
      {
        name: 'Revenue',
        type: 'line' as const,
        data: revenueTrend.map(item => item.revenueLakhs),
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#06B6D4', width: 2 },
        areaStyle: {
          color: {
            type: 'linear' as const,
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(6,182,212,0.25)' },
              { offset: 1, color: 'rgba(6,182,212,0)' },
            ],
          },
        },
      },
      {
        name: 'Target',
        type: 'line' as const,
        data: revenueTrend.map(item => item.targetLakhs),
        symbol: 'none',
        lineStyle: { color: '#F59E0B', width: 1.5, type: 'dashed' as const },
      },
    ],
  }), [revenueTrend])

  const departmentBarOption = useMemo(() => {
    const sortedAsc = [...departmentRevenue].sort((a, b) => a.revenueINR - b.revenueINR)
    return {
      grid: { top: 8, bottom: 18, left: 120, right: 56 },
      xAxis: {
        type: 'value' as const,
        axisLabel: { ...axisLabel, formatter: (value: number) => `${(value / 100000).toFixed(0)}L` },
        axisLine,
        splitLine,
      },
      yAxis: {
        type: 'category' as const,
        data: sortedAsc.map(item => item.departmentName),
        axisLabel: { color: '#94A3B8', fontSize: 11 },
        axisLine,
        axisTick: { show: false },
      },
      tooltip: {
        ...tooltip,
        trigger: 'axis' as const,
        formatter: (params: Array<{ name: string; value: number }>) => {
          const item = params[0]
          return `${item.name}<br/>Revenue: ${formatINR(item.value, true)}`
        },
      },
      series: [{
        type: 'bar' as const,
        data: sortedAsc.map((item, index) => ({
          value: item.revenueINR,
          itemStyle: { color: CHART_COLORS[index % CHART_COLORS.length], borderRadius: [0, 5, 5, 0] },
        })),
        barMaxWidth: 18,
        label: {
          show: true,
          position: 'right' as const,
          color: '#94A3B8',
          fontSize: 11,
          formatter: (params: { value: number }) => `${(params.value / 100000).toFixed(1)}L`,
        },
      }],
    }
  }, [departmentRevenue])

  const payerMixOption = useMemo(() => {
    const total = payerMix.reduce((sum, item) => sum + item.value, 0)
    return {
      color: CHART_COLORS,
      tooltip: {
        ...tooltip,
        trigger: 'item' as const,
        formatter: (params: { name: string; value: number }) => (
          `${params.name}<br/>${formatINR(params.value, true)} (${pct(params.value, total).toFixed(1)}%)`
        ),
      },
      legend: { bottom: 0, textStyle: { color: '#94A3B8', fontSize: 11 }, itemWidth: 10, itemHeight: 10 },
      series: [{
        type: 'pie' as const,
        radius: ['52%', '74%'],
        center: ['50%', '43%'],
        avoidLabelOverlap: true,
        label: {
          color: '#F8FAFC',
          formatter: (params: { value: number }) => `${pct(params.value, total).toFixed(1)}%`,
        },
        labelLine: { lineStyle: { color: 'rgba(255,255,255,0.16)' } },
        data: payerMix,
      }],
    }
  }, [payerMix])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-4 gap-4">
        <KPICard
          label="Revenue MTD"
          value={formatINR(kpi.revenueMTDinr, true)}
          delta={kpi.revenueMTDvTargetPct}
          deltaLabel="vs target"
          sparkData={sparkData}
          sparkColor="#06B6D4"
          accent
        />
        <KPICard
          label="Gross Margin"
          value={kpi.grossMarginPct.toFixed(1)}
          unit="%"
          delta={kpi.grossMarginPct - 28}
          deltaLabel="vs baseline"
        />
        <KPICard
          label="Avg Revenue / Patient"
          value={formatINR(kpi.avgRevenuePerPatientINR, true)}
          sublabel={`${kpi.cashCollectionEfficiencyPct.toFixed(1)}% collection efficiency`}
        />
        <KPICard
          label="Revenue Blocked in Claims"
          value={formatINR(blockedClaims, true)}
          sublabel={`${blockedClaimCount.toLocaleString('en-IN')} pending claims`}
          alert={blockedClaims > 20000000}
          alertLevel={blockedClaims > 35000000 ? 'critical' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">30-day Revenue Trend</p>
          <BaseChart option={revenueTrendOption} height={280} />
        </div>
        <div className="col-span-5 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">Payer Mix</p>
          <BaseChart option={payerMixOption} height={280} />
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">Department Revenue</p>
          <BaseChart option={departmentBarOption} height={330} />
        </div>
        <div className="col-span-5 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">Revenue Leakage</p>
          <div className="grid gap-3">
            <div className="rounded-xl border border-[rgba(255,255,255,0.06)] bg-[linear-gradient(135deg,#0D1117_0%,#131B2E_100%)] p-4">
              <p className="text-xs text-text-muted">Blocked claims</p>
              <p className="kpi-number mt-2 text-2xl font-bold text-warning">{formatINR(blockedClaims, true)}</p>
              <p className="mt-1 text-xs text-text-secondary">{blockedClaimCount.toLocaleString('en-IN')} claims awaiting cash conversion</p>
            </div>
            <div className="rounded-xl border border-[rgba(255,255,255,0.06)] bg-[linear-gradient(135deg,#0D1117_0%,#131B2E_100%)] p-4">
              <p className="text-xs text-text-muted">Cash collection gap</p>
              <p className="kpi-number mt-2 text-2xl font-bold text-critical">{Math.max(0, cashCollectionGapPct).toFixed(1)}%</p>
              <p className="mt-1 text-xs text-text-secondary">Net billing not yet collected across revenue records</p>
            </div>
            <div className="rounded-xl border border-[rgba(255,255,255,0.06)] bg-[linear-gradient(135deg,#0D1117_0%,#131B2E_100%)] p-4">
              <p className="text-xs text-text-muted">Top rejection reason</p>
              <p className="mt-2 text-sm font-semibold text-text-primary">{topRejection ? titleCase(topRejection[0]) : 'No rejected claims'}</p>
              <p className="kpi-number mt-1 text-lg font-bold text-critical">
                {topRejection ? formatINR(topRejection[1].amount, true) : formatINR(0, true)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[rgba(255,255,255,0.06)]">
        <table className="w-full text-xs">
          <thead className="bg-white/[0.03] text-text-muted">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Department</th>
              <th className="px-4 py-3 text-right font-medium">Revenue</th>
              <th className="px-4 py-3 text-right font-medium">vs Target</th>
              <th className="px-4 py-3 text-right font-medium">Margin</th>
              <th className="px-4 py-3 text-right font-medium">LOS vs Benchmark</th>
              <th className="px-4 py-3 text-left font-medium">Trend</th>
              <th className="px-4 py-3 text-right font-medium">Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgba(255,255,255,0.06)] bg-[#0D1117]">
            {departmentRevenue.map(department => (
              <tr key={department.departmentId} className="text-text-secondary">
                <td className="px-4 py-3 font-medium text-text-primary">{department.departmentName}</td>
                <td className="kpi-number px-4 py-3 text-right">{formatINR(department.revenueINR, true)}</td>
                <td className={cn('kpi-number px-4 py-3 text-right', department.revenueVsTargetPct >= 0 ? 'text-positive' : 'text-critical')}>
                  {department.revenueVsTargetPct.toFixed(1)}%
                </td>
                <td className="kpi-number px-4 py-3 text-right">{department.grossMarginPct.toFixed(1)}%</td>
                <td className={cn('kpi-number px-4 py-3 text-right', department.avgLOSVsBenchmarkDays <= 0 ? 'text-positive' : 'text-warning')}>
                  {department.avgLOSVsBenchmarkDays > 0 ? '+' : ''}{department.avgLOSVsBenchmarkDays.toFixed(1)}d
                </td>
                <td className="px-4 py-3" style={{ color: trendColor(department.trend) }}>{titleCase(department.trend)}</td>
                <td className="kpi-number px-4 py-3 text-right font-semibold" style={{ color: scoreColor(department.performanceScore) }}>
                  {Math.round(department.performanceScore)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
