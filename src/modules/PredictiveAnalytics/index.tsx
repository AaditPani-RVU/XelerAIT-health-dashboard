import { BarChart3, BrainCircuit, CalendarClock, CircleGauge, IndianRupee, ShieldAlert, TrendingUp } from 'lucide-react'
import { BaseChart } from '@/components/charts/BaseChart'
import { GaugeRing } from '@/components/charts/GaugeRing'
import { KPICard, MetricRow, formatKPIValue } from '@/components/cards/KPICard'
import { hospitalData } from '@/data/dataEngine'
import { cn, formatINR } from '@/lib/utils'
import type { ForecastMetric, ForecastRecord } from '@/data/schema'

const METRIC_LABELS: Record<ForecastMetric, string> = {
  daily_revenue_inr: 'Daily Revenue',
  bed_occupancy_pct: 'Bed Occupancy',
  icu_occupancy_pct: 'ICU Occupancy',
  er_volume: 'ER Volume',
  claim_rejection_rate: 'Claim Rejection',
  staff_burnout_risk: 'Staff Burnout',
  disease_surge_index: 'Disease Surge',
}

function avg(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
}

function max(values: number[]): number {
  return values.length ? Math.max(...values) : 0
}

function min(values: number[]): number {
  return values.length ? Math.min(...values) : 0
}

function pct(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0
}

function recordsForMetric(records: ForecastRecord[], metric: ForecastMetric): ForecastRecord[] {
  return records.filter(record => record.metric === metric).sort((a, b) => a.date.localeCompare(b.date))
}

function formatMetricValue(metric: ForecastMetric, value: number): string {
  if (metric === 'daily_revenue_inr') return formatINR(value, true)
  if (metric === 'staff_burnout_risk' || metric === 'disease_surge_index') return value.toFixed(2)
  if (metric === 'er_volume') return Math.round(value).toLocaleString('en-IN')
  return `${value.toFixed(1)}%`
}

function currentValue(metric: ForecastMetric): number {
  const { todayKPI } = hospitalData
  if (metric === 'daily_revenue_inr') return todayKPI.revenueMTDinr
  if (metric === 'bed_occupancy_pct') return todayKPI.totalBedOccupancyPct
  if (metric === 'icu_occupancy_pct') return todayKPI.icuOccupancyPct
  if (metric === 'claim_rejection_rate') return todayKPI.claimRejectionRatePct
  if (metric === 'er_volume') return todayKPI.erOccupancyPct
  if (metric === 'staff_burnout_risk') return 0
  return 0
}

export default function PredictiveAnalytics() {
  const { forecasts, todayKPI, kpiTimeline, alerts } = hospitalData
  const revenueForecast = recordsForMetric(forecasts, 'daily_revenue_inr')
  const bedForecast = recordsForMetric(forecasts, 'bed_occupancy_pct')
  const icuForecast = recordsForMetric(forecasts, 'icu_occupancy_pct')
  const rejectionForecast = recordsForMetric(forecasts, 'claim_rejection_rate')
  const next7Revenue = revenueForecast.slice(0, 7)
  const next7Bed = bedForecast.slice(0, 7)
  const next7Icu = icuForecast.slice(0, 7)
  const next7Rejection = rejectionForecast.slice(0, 7)
  const predictiveAlerts = alerts.filter(alert => ['er', 'beds', 'insurance', 'operations'].includes(alert.module) && !alert.resolvedAt)

  const projected7DayRevenue = next7Revenue.reduce((sum, record) => sum + record.predictedValue, 0)
  const averageForecastConfidence = avg(forecasts.map(record => record.confidencePct))
  const highestIcuForecast = max(next7Icu.map(record => record.predictedValue))
  const highestBedForecast = max(next7Bed.map(record => record.predictedValue))
  const averageRejectionForecast = avg(next7Rejection.map(record => record.predictedValue))
  const revenueVolatility = pct(max(next7Revenue.map(record => record.upperBound)) - min(next7Revenue.map(record => record.lowerBound)), projected7DayRevenue || 1)
  const healthTrend = kpiTimeline.slice(0, 14).reverse()

  const forecastSummary = (['daily_revenue_inr', 'bed_occupancy_pct', 'icu_occupancy_pct', 'claim_rejection_rate'] as ForecastMetric[]).map(metric => {
    const metricRecords = recordsForMetric(forecasts, metric)
    const first = metricRecords[0]
    const sevenDay = metricRecords.slice(0, 7)
    const thirtyDay = metricRecords.slice(0, 30)
    return {
      metric,
      nextValue: first?.predictedValue ?? 0,
      sevenDayAvg: avg(sevenDay.map(record => record.predictedValue)),
      thirtyDayMax: max(thirtyDay.map(record => record.predictedValue)),
      confidence: avg(thirtyDay.map(record => record.confidencePct)),
      rangeLow: min(thirtyDay.map(record => record.lowerBound)),
      rangeHigh: max(thirtyDay.map(record => record.upperBound)),
      current: currentValue(metric),
    }
  })

  const revenueOption = {
    grid: { top: 14, bottom: 34, left: 58, right: 18 },
    xAxis: {
      type: 'category',
      data: revenueForecast.map(record => record.date.slice(5)),
      axisLabel: { color: '#475569', fontSize: 9, interval: 4 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#475569', fontSize: 9, formatter: (value: number) => `INR ${(value / 100000).toFixed(0)}L` },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
    },
    series: [
      { name: 'Upper Bound', type: 'line', data: revenueForecast.map(record => Math.round(record.upperBound)), symbol: 'none', lineStyle: { color: 'rgba(6,182,212,0.22)', width: 1 } },
      { name: 'Forecast', type: 'line', data: revenueForecast.map(record => Math.round(record.predictedValue)), smooth: true, symbol: 'none', lineStyle: { color: '#06B6D4', width: 2 } },
      { name: 'Lower Bound', type: 'line', data: revenueForecast.map(record => Math.round(record.lowerBound)), symbol: 'none', lineStyle: { color: 'rgba(6,182,212,0.22)', width: 1 } },
    ],
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#0D1117',
      borderColor: 'rgba(255,255,255,0.1)',
      textStyle: { color: '#F8FAFC', fontSize: 11 },
    },
    legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 10 }, itemWidth: 12, itemHeight: 8 },
  }

  const occupancyOption = {
    grid: { top: 14, bottom: 34, left: 42, right: 16 },
    xAxis: {
      type: 'category',
      data: bedForecast.map(record => record.date.slice(5)),
      axisLabel: { color: '#475569', fontSize: 9, interval: 4 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      min: 50,
      max: 105,
      axisLabel: { color: '#475569', fontSize: 9, formatter: (value: number) => `${value}%` },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
    },
    series: [
      { name: 'Bed Occupancy', type: 'line', data: bedForecast.map(record => Number(record.predictedValue.toFixed(1))), smooth: true, symbol: 'none', lineStyle: { color: '#10B981', width: 2 } },
      { name: 'ICU Occupancy', type: 'line', data: icuForecast.map(record => Number(record.predictedValue.toFixed(1))), smooth: true, symbol: 'none', lineStyle: { color: '#EF4444', width: 2 } },
      { name: '90% Threshold', type: 'line', data: bedForecast.map(() => 90), symbol: 'none', lineStyle: { color: '#F59E0B', width: 1, type: 'dashed' } },
    ],
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC', fontSize: 11 } },
    legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 10 }, itemWidth: 12, itemHeight: 8 },
  }

  const rejectionOption = {
    grid: { top: 12, bottom: 34, left: 42, right: 16 },
    xAxis: {
      type: 'category',
      data: rejectionForecast.map(record => record.date.slice(5)),
      axisLabel: { color: '#475569', fontSize: 9, interval: 4 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#475569', fontSize: 9, formatter: (value: number) => `${value}%` },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
    },
    series: [
      {
        name: 'Claim Rejection Forecast',
        type: 'bar',
        data: rejectionForecast.map(record => ({
          value: Number(record.predictedValue.toFixed(1)),
          itemStyle: { color: record.predictedValue > 15 ? '#EF4444' : record.predictedValue > 11 ? '#F59E0B' : '#10B981', borderRadius: [4, 4, 0, 0] },
        })),
        barMaxWidth: 14,
      },
    ],
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
  }

  const healthOption = {
    grid: { top: 8, bottom: 28, left: 36, right: 12 },
    xAxis: {
      type: 'category',
      data: healthTrend.map(snapshot => snapshot.date.slice(5)),
      axisLabel: { color: '#475569', fontSize: 9, interval: 2 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#475569', fontSize: 9 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
    },
    series: [
      { name: 'Health Score', type: 'line', data: healthTrend.map(snapshot => Number(snapshot.hospitalHealthScore.toFixed(1))), smooth: true, symbol: 'none', lineStyle: { color: '#6366F1', width: 2 } },
    ],
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Predictive Analytics</h1>
          <p className="text-xs text-text-muted mt-0.5">AI composite forecasts for revenue, occupancy, ICU load, claims, and executive risk triggers</p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-xs text-accent">
          <BrainCircuit className="w-4 h-4" />
          <span>{forecasts.length} forecast records, {formatKPIValue(averageForecastConfidence, 'pct')}% avg confidence</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <KPICard
          className="col-span-3"
          label="7-Day Revenue Forecast"
          value={formatINR(projected7DayRevenue, true)}
          delta={pct(avg(next7Revenue.map(record => record.predictedValue)) - todayKPI.revenueMTDinr, todayKPI.revenueMTDinr)}
          deltaLabel="avg vs today"
          sparkData={revenueForecast.map(record => record.predictedValue)}
          sparkColor="#06B6D4"
          accent
        />
        <KPICard
          className="col-span-3"
          label="Peak ICU Forecast"
          value={formatKPIValue(highestIcuForecast, 'pct')}
          unit="%"
          delta={highestIcuForecast - todayKPI.icuOccupancyPct}
          deltaLabel="vs today"
          alert={highestIcuForecast > 90}
          alertLevel={highestIcuForecast > 95 ? 'critical' : 'warning'}
          sparkData={icuForecast.map(record => record.predictedValue)}
          sparkColor="#EF4444"
        />
        <KPICard
          className="col-span-3"
          label="Peak Bed Occupancy"
          value={formatKPIValue(highestBedForecast, 'pct')}
          unit="%"
          delta={highestBedForecast - todayKPI.totalBedOccupancyPct}
          deltaLabel="vs today"
          alert={highestBedForecast > 88}
          sparkData={bedForecast.map(record => record.predictedValue)}
          sparkColor="#10B981"
        />
        <KPICard
          className="col-span-3"
          label="Claim Rejection Forecast"
          value={formatKPIValue(averageRejectionForecast, 'pct')}
          unit="%"
          delta={averageRejectionForecast - todayKPI.claimRejectionRatePct}
          deltaLabel="7d avg vs today"
          alert={averageRejectionForecast > 13}
          alertLevel={averageRejectionForecast > 16 ? 'critical' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Daily Revenue Forecast with Bounds</p>
          <BaseChart option={revenueOption} height={270} />
        </div>
        <div className="col-span-5 grid grid-cols-2 gap-4">
          <div className="card p-4 flex flex-col items-center justify-center">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Forecast Confidence</p>
            <GaugeRing value={averageForecastConfidence} autoColor size={150} />
            <p className="text-xs text-text-muted">AI composite model average</p>
          </div>
          <div className="card p-4 space-y-1">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Forecast Controls</p>
            <MetricRow label="Revenue volatility band" value={formatKPIValue(revenueVolatility, 'pct')} unit="%" />
            <MetricRow label="Max ICU upper bound" value={formatKPIValue(max(next7Icu.map(record => record.upperBound)), 'pct')} unit="%" />
            <MetricRow label="Max bed upper bound" value={formatKPIValue(max(next7Bed.map(record => record.upperBound)), 'pct')} unit="%" />
            <MetricRow label="Open risk alerts" value={predictiveAlerts.length} />
            <MetricRow label="Horizon" value={forecasts.length / 4} unit=" days" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-5 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Bed and ICU Occupancy Forecast</p>
          <BaseChart option={occupancyOption} height={270} />
        </div>
        <div className="col-span-4 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Claim Rejection Forecast</p>
          <BaseChart option={rejectionOption} height={270} />
        </div>
        <div className="col-span-3 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Hospital Health Momentum</p>
          <BaseChart option={healthOption} height={170} />
          <div className="mt-3 space-y-1">
            <MetricRow label="Current health score" value={formatKPIValue(todayKPI.hospitalHealthScore, 'score')} />
            <MetricRow label="14d low" value={formatKPIValue(min(healthTrend.map(snapshot => snapshot.hospitalHealthScore)), 'score')} />
            <MetricRow label="14d high" value={formatKPIValue(max(healthTrend.map(snapshot => snapshot.hospitalHealthScore)), 'score')} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-8 card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Forecast Register</p>
            <span className="text-[10px] text-text-muted">Current value compared with next forecast horizon</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-elevated/60 text-text-muted uppercase tracking-wider">
                <tr>
                  <th className="px-3 py-2 font-medium">Metric</th>
                  <th className="px-3 py-2 font-medium text-right">Current</th>
                  <th className="px-3 py-2 font-medium text-right">Next</th>
                  <th className="px-3 py-2 font-medium text-right">7d Avg</th>
                  <th className="px-3 py-2 font-medium text-right">30d Max</th>
                  <th className="px-3 py-2 font-medium text-right">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {forecastSummary.map(row => (
                  <tr key={row.metric} className="border-t border-border">
                    <td className="px-3 py-2 text-text-primary">{METRIC_LABELS[row.metric]}</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-secondary">{formatMetricValue(row.metric, row.current)}</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-primary">{formatMetricValue(row.metric, row.nextValue)}</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-secondary">{formatMetricValue(row.metric, row.sevenDayAvg)}</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-secondary">{formatMetricValue(row.metric, row.thirtyDayMax)}</td>
                    <td className="px-3 py-2 text-right">
                      <span className={cn('kpi-number font-semibold', row.confidence >= 85 ? 'text-positive' : row.confidence >= 75 ? 'text-warning' : 'text-critical')}>
                        {formatKPIValue(row.confidence, 'pct')}%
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
            { icon: IndianRupee, label: 'Next Revenue', value: formatMetricValue('daily_revenue_inr', revenueForecast[0]?.predictedValue ?? 0), text: `${formatKPIValue(revenueForecast[0]?.confidencePct ?? 0, 'pct')}% confidence` },
            { icon: CircleGauge, label: 'Next ICU', value: formatMetricValue('icu_occupancy_pct', icuForecast[0]?.predictedValue ?? 0), text: `${formatMetricValue('icu_occupancy_pct', icuForecast[0]?.upperBound ?? 0)} upper` },
            { icon: ShieldAlert, label: 'Claims Risk', value: formatMetricValue('claim_rejection_rate', rejectionForecast[0]?.predictedValue ?? 0), text: `${formatMetricValue('claim_rejection_rate', rejectionForecast[0]?.upperBound ?? 0)} upper` },
            { icon: CalendarClock, label: 'Generated', value: forecasts[0]?.generatedAt.slice(11, 16) ?? 'N/A', text: forecasts[0]?.generatedAt.slice(0, 10) ?? 'No forecast date' },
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
          { icon: TrendingUp, title: 'Revenue Range', detail: `${formatINR(min(next7Revenue.map(record => record.lowerBound)), true)} to ${formatINR(max(next7Revenue.map(record => record.upperBound)), true)} in next 7 days` },
          { icon: CircleGauge, title: 'Occupancy Risk', detail: `${next7Icu.filter(record => record.upperBound >= 90).length} ICU forecast days have upper bound at or above 90%` },
          { icon: BarChart3, title: 'Claims Variance', detail: `${formatKPIValue(min(next7Rejection.map(record => record.lowerBound)), 'pct')}% to ${formatKPIValue(max(next7Rejection.map(record => record.upperBound)), 'pct')}% rejection range` },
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
