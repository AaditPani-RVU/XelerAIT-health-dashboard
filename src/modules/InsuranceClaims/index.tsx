import { useMemo } from 'react'
import { AlertOctagon, Clock, FileWarning } from 'lucide-react'
import { BaseChart } from '@/components/charts/BaseChart'
import { KPICard } from '@/components/cards/KPICard'
import { hospitalData } from '@/data/dataEngine'
import { CHART_COLORS, cn, formatINR } from '@/lib/utils'
import type { ClaimStatus } from '@/data/schema'

const tooltip = {
  backgroundColor: '#0D1117',
  borderColor: 'rgba(255,255,255,0.1)',
  textStyle: { color: '#F8FAFC' },
}

const splitLine = { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' as const } }
const axisLine = { lineStyle: { color: 'rgba(255,255,255,0.06)' } }
const axisLabel = { color: '#475569', fontSize: 11 }

function titleCase(value: string) {
  return value.split('_').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}

function riskClass(risk: 'low' | 'medium' | 'high') {
  if (risk === 'high') return 'text-critical'
  if (risk === 'medium') return 'text-warning'
  return 'text-positive'
}

function rejectionClass(rate: number) {
  if (rate > 12) return 'text-critical'
  if (rate > 8) return 'text-warning'
  return 'text-positive'
}

export default function InsuranceClaims() {
  const {
    kpi,
    settlementTrend,
    funnel,
    rejectionReasons,
    pendingClaimsAmount,
    pendingClaimsCount,
    agingOver45Amount,
    agingOver45Count,
    highestRiskPayer,
  } = useMemo(() => {
    const pendingStatuses = new Set<ClaimStatus>(['submitted', 'pre_auth_pending', 'under_review', 'approved', 'appeal_filed'])
    const funnelStages: ClaimStatus[] = ['submitted', 'under_review', 'approved', 'settled']

    const groupedByStatus = hospitalData.claims.reduce<Record<ClaimStatus, { count: number; amount: number }>>((acc, claim) => {
      acc[claim.status] = acc[claim.status] ?? { count: 0, amount: 0 }
      acc[claim.status].count += 1
      acc[claim.status].amount += claim.claimedAmountINR
      return acc
    }, {} as Record<ClaimStatus, { count: number; amount: number }>)

    const rejectedReasons = hospitalData.claims
      .filter(claim => claim.status === 'rejected' && claim.rejectionReason)
      .reduce<Record<string, number>>((acc, claim) => {
        const reason = claim.rejectionReason ?? 'unknown'
        acc[reason] = (acc[reason] ?? 0) + 1
        return acc
      }, {})

    const pendingClaims = hospitalData.claims.filter(claim => pendingStatuses.has(claim.status))
    const agingOver45 = pendingClaims.filter(claim => claim.agingDays > 45)
    const highRiskPayer = [...hospitalData.payerSummaries].sort((a, b) => {
      if (a.cashFlowRisk !== b.cashFlowRisk) {
        const order = { high: 0, medium: 1, low: 2 }
        return order[a.cashFlowRisk] - order[b.cashFlowRisk]
      }
      return b.rejectionRatePct - a.rejectionRatePct
    })[0] ?? null

    return {
      kpi: hospitalData.todayKPI,
      settlementTrend: hospitalData.kpiTimeline.slice(0, 30).reverse().map(item => ({
        date: item.date.slice(5),
        avgSettlementDays: item.avgSettlementDays,
      })),
      funnel: funnelStages.map(status => ({
        status,
        label: titleCase(status),
        count: groupedByStatus[status]?.count ?? 0,
        amount: groupedByStatus[status]?.amount ?? 0,
      })),
      rejectionReasons: Object.entries(rejectedReasons)
        .map(([reason, count]) => ({ reason: titleCase(reason), count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      pendingClaimsAmount: pendingClaims.reduce((sum, claim) => sum + claim.claimedAmountINR, 0),
      pendingClaimsCount: pendingClaims.length,
      agingOver45Amount: agingOver45.reduce((sum, claim) => sum + claim.claimedAmountINR, 0),
      agingOver45Count: agingOver45.length,
      highestRiskPayer: highRiskPayer,
    }
  }, [])

  const funnelOption = useMemo(() => ({
    grid: { top: 10, bottom: 20, left: 104, right: 94 },
    xAxis: {
      type: 'value' as const,
      axisLabel: { ...axisLabel, formatter: (value: number) => `${(value / 100000).toFixed(0)}L` },
      axisLine,
      splitLine,
    },
    yAxis: {
      type: 'category' as const,
      data: funnel.map(item => item.label).reverse(),
      axisLabel: { color: '#94A3B8', fontSize: 11 },
      axisLine,
      axisTick: { show: false },
    },
    tooltip: {
      ...tooltip,
      trigger: 'axis' as const,
      formatter: (params: Array<{ dataIndex: number; value: number }>) => {
        const row = [...funnel].reverse()[params[0].dataIndex]
        return `${row.label}<br/>${row.count.toLocaleString('en-IN')} claims<br/>${formatINR(row.amount, true)}`
      },
    },
    series: [{
      type: 'bar' as const,
      data: [...funnel].reverse().map((item, index) => ({
        value: item.amount,
        itemStyle: { color: CHART_COLORS[index % CHART_COLORS.length], borderRadius: [0, 5, 5, 0] },
      })),
      barMaxWidth: 22,
      label: {
        show: true,
        position: 'right' as const,
        color: '#94A3B8',
        fontSize: 11,
        formatter: (params: { dataIndex: number }) => `${[...funnel].reverse()[params.dataIndex].count} | ${formatINR([...funnel].reverse()[params.dataIndex].amount, true)}`,
      },
    }],
  }), [funnel])

  const rejectionOption = useMemo(() => ({
    grid: { top: 10, bottom: 20, left: 132, right: 36 },
    xAxis: {
      type: 'value' as const,
      axisLabel,
      axisLine,
      splitLine,
    },
    yAxis: {
      type: 'category' as const,
      data: rejectionReasons.map(item => item.reason).reverse(),
      axisLabel: { color: '#94A3B8', fontSize: 11 },
      axisLine,
      axisTick: { show: false },
    },
    tooltip: {
      ...tooltip,
      trigger: 'axis' as const,
      formatter: (params: Array<{ name: string; value: number }>) => `${params[0].name}<br/>${params[0].value} rejected claims`,
    },
    series: [{
      type: 'bar' as const,
      data: [...rejectionReasons].reverse().map((item, index) => ({
        value: item.count,
        itemStyle: { color: CHART_COLORS[(index + 3) % CHART_COLORS.length], borderRadius: [0, 5, 5, 0] },
      })),
      barMaxWidth: 20,
      label: { show: true, position: 'right' as const, color: '#94A3B8', fontSize: 11 },
    }],
  }), [rejectionReasons])

  const settlementOption = useMemo(() => ({
    grid: { top: 18, bottom: 34, left: 44, right: 18 },
    xAxis: {
      type: 'category' as const,
      data: settlementTrend.map(item => item.date),
      axisLabel: { ...axisLabel, interval: 5 },
      axisLine,
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { ...axisLabel, formatter: (value: number) => `${value.toFixed(0)}d` },
      axisLine,
      splitLine,
    },
    tooltip: {
      ...tooltip,
      trigger: 'axis' as const,
      formatter: (params: Array<{ seriesName: string; value: number }>) => params
        .map(item => `${item.seriesName}: ${item.value.toFixed(1)} days`)
        .join('<br/>'),
    },
    legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 11 }, itemWidth: 14, itemHeight: 3 },
    series: [
      {
        name: 'Settlement Days',
        type: 'line' as const,
        data: settlementTrend.map(item => item.avgSettlementDays),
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
        data: settlementTrend.map(() => 30),
        symbol: 'none',
        lineStyle: { color: '#F59E0B', width: 1.5, type: 'dashed' as const },
      },
    ],
  }), [settlementTrend])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-4 gap-4">
        <KPICard
          label="Claim Approval Rate"
          value={kpi.claimApprovalRatePct.toFixed(1)}
          unit="%"
          accent={kpi.claimApprovalRatePct > 90}
          alert={kpi.claimApprovalRatePct < 80}
          alertLevel="critical"
          delta={kpi.claimApprovalRatePct - 87}
          deltaLabel="vs baseline"
        />
        <KPICard
          label="Avg Settlement Days"
          value={kpi.avgSettlementDays.toFixed(1)}
          unit="days"
          alert={kpi.avgSettlementDays > 35}
          alertLevel={kpi.avgSettlementDays > 45 ? 'critical' : 'warning'}
        />
        <KPICard
          label="Revenue in Pending Claims"
          value={formatINR(pendingClaimsAmount, true)}
          alert={pendingClaimsAmount > 20000000}
          alertLevel={pendingClaimsAmount > 35000000 ? 'critical' : 'warning'}
          sublabel={`${pendingClaimsCount.toLocaleString('en-IN')} pending claims`}
        />
        <KPICard
          label="Rejection Rate"
          value={kpi.claimRejectionRatePct.toFixed(1)}
          unit="%"
          alert={kpi.claimRejectionRatePct > 12}
          alertLevel={kpi.claimRejectionRatePct > 18 ? 'critical' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">Claims Funnel</p>
          <BaseChart option={funnelOption} height={280} />
        </div>
        <div className="col-span-5 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">Rejection Reasons</p>
          <BaseChart option={rejectionOption} height={280} />
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">Settlement Timeline</p>
          <BaseChart option={settlementOption} height={280} />
        </div>
        <div className="col-span-5 card p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">Cash Flow Risk</p>
          <div className="grid gap-3">
            <div className="flex gap-3 rounded-xl border border-[rgba(255,255,255,0.06)] bg-[linear-gradient(135deg,#0D1117_0%,#131B2E_100%)] p-4">
              <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
              <div>
                <p className="text-xs text-text-muted">Total pending</p>
                <p className="kpi-number mt-1 text-2xl font-bold text-warning">{formatINR(pendingClaimsAmount, true)}</p>
                <p className="mt-1 text-xs text-text-secondary">{pendingClaimsCount.toLocaleString('en-IN')} claims in active pipeline</p>
              </div>
            </div>
            <div className="flex gap-3 rounded-xl border border-[rgba(255,255,255,0.06)] bg-[linear-gradient(135deg,#0D1117_0%,#131B2E_100%)] p-4">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-critical" />
              <div>
                <p className="text-xs text-text-muted">Aging over 45 days</p>
                <p className="kpi-number mt-1 text-2xl font-bold text-critical">{formatINR(agingOver45Amount, true)}</p>
                <p className="mt-1 text-xs text-text-secondary">{agingOver45Count.toLocaleString('en-IN')} claims beyond settlement SLA</p>
              </div>
            </div>
            <div className="flex gap-3 rounded-xl border border-[rgba(255,255,255,0.06)] bg-[linear-gradient(135deg,#0D1117_0%,#131B2E_100%)] p-4">
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-critical" />
              <div>
                <p className="text-xs text-text-muted">Highest risk payer</p>
                <p className="mt-1 text-sm font-semibold text-text-primary">{highestRiskPayer?.payerName ?? 'No payer risk detected'}</p>
                <p className="kpi-number mt-1 text-lg font-bold text-critical">
                  {highestRiskPayer ? `${highestRiskPayer.rejectionRatePct.toFixed(1)}% rejection` : '0.0% rejection'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[rgba(255,255,255,0.06)]">
        <table className="w-full text-xs">
          <thead className="bg-white/[0.03] text-text-muted">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Payer</th>
              <th className="px-4 py-3 text-right font-medium">Claims</th>
              <th className="px-4 py-3 text-right font-medium">Approval %</th>
              <th className="px-4 py-3 text-right font-medium">Rejection %</th>
              <th className="px-4 py-3 text-right font-medium">Avg Settlement Days</th>
              <th className="px-4 py-3 text-right font-medium">Pending INR</th>
              <th className="px-4 py-3 text-left font-medium">Risk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgba(255,255,255,0.06)] bg-[#0D1117]">
            {[...hospitalData.payerSummaries].sort((a, b) => b.pendingAmountINR - a.pendingAmountINR).map(payer => (
              <tr key={payer.payerId} className="text-text-secondary">
                <td className="px-4 py-3 font-medium text-text-primary">{payer.payerName}</td>
                <td className="kpi-number px-4 py-3 text-right">{payer.totalClaimsSubmitted.toLocaleString('en-IN')}</td>
                <td className="kpi-number px-4 py-3 text-right text-positive">{payer.approvalRatePct.toFixed(1)}%</td>
                <td className={cn('kpi-number px-4 py-3 text-right', rejectionClass(payer.rejectionRatePct))}>{payer.rejectionRatePct.toFixed(1)}%</td>
                <td className={cn('kpi-number px-4 py-3 text-right', payer.avgSettlementDays > 35 ? 'text-warning' : 'text-text-secondary')}>
                  {payer.avgSettlementDays.toFixed(1)}
                </td>
                <td className="kpi-number px-4 py-3 text-right">{formatINR(payer.pendingAmountINR, true)}</td>
                <td className={cn('px-4 py-3 font-semibold', riskClass(payer.cashFlowRisk))}>{titleCase(payer.cashFlowRisk)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
