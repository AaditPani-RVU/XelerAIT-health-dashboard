import { Activity, AlertTriangle, Ambulance, Clock, Stethoscope, TimerReset } from 'lucide-react'
import { BaseChart } from '@/components/charts/BaseChart'
import { GaugeRing } from '@/components/charts/GaugeRing'
import { KPICard, MetricRow, formatKPIValue } from '@/components/cards/KPICard'
import { hospitalData } from '@/data/dataEngine'
import { CHART_COLORS, cn } from '@/lib/utils'
import type { ERDisposition, ERRecord, TriageLevel } from '@/data/schema'

const TRIAGE_LEVELS: TriageLevel[] = ['P1_resuscitation', 'P2_emergent', 'P3_urgent', 'P4_less_urgent', 'P5_non_urgent']

const TRIAGE_LABELS: Record<TriageLevel, string> = {
  P1_resuscitation: 'P1 Resus',
  P2_emergent: 'P2 Emergent',
  P3_urgent: 'P3 Urgent',
  P4_less_urgent: 'P4 Less Urgent',
  P5_non_urgent: 'P5 Non Urgent',
}

const DISPOSITION_LABELS: Record<ERDisposition, string> = {
  admitted_ward: 'Ward Admit',
  admitted_icu: 'ICU Admit',
  discharged: 'Discharged',
  transferred_out: 'Transferred',
  left_without_being_seen: 'LWBS',
  died_in_er: 'Died in ER',
  observation: 'Observation',
}

function avg(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
}

function pct(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0
}

function countBy<T extends string>(records: ERRecord[], getKey: (record: ERRecord) => T): Record<T, number> {
  return records.reduce((acc, record) => {
    const key = getKey(record)
    acc[key] = (acc[key] ?? 0) + 1
    return acc
  }, {} as Record<T, number>)
}

export default function ERIntelligence() {
  const { erRecords, kpiTimeline, todayKPI, alerts } = hospitalData
  const today = todayKPI.date
  const yesterday = kpiTimeline[1]?.date ?? today
  const todayRecords = erRecords.filter(record => record.arrivalDate === today)
  const previousRecords = erRecords.filter(record => record.arrivalDate === yesterday)
  const erAlerts = alerts.filter(alert => alert.module === 'er' && !alert.resolvedAt)

  const todayVolume = todayRecords.length
  const previousVolume = previousRecords.length
  const averageWait = avg(todayRecords.map(record => record.waitTimeMinutes))
  const averageDoorToExit = avg(todayRecords.map(record => record.totalERTimeMinutes))
  const criticalArrivals = todayRecords.filter(record => record.triageLevel === 'P1_resuscitation' || record.triageLevel === 'P2_emergent').length
  const ambulanceArrivals = todayRecords.filter(record => record.arrivalMode === 'ambulance').length
  const admitted = todayRecords.filter(record => record.disposition === 'admitted_ward' || record.disposition === 'admitted_icu').length
  const transferDelays = todayRecords.filter(record => record.transferDelay).length
  const icuAdmits = todayRecords.filter(record => record.icuAdmitted).length

  const recordsByDate = erRecords.reduce<Record<string, ERRecord[]>>((acc, record) => {
    acc[record.arrivalDate] = [...(acc[record.arrivalDate] ?? []), record]
    return acc
  }, {})

  const trend = kpiTimeline.slice(0, 30).reverse().map(snapshot => {
    const dayRecords = recordsByDate[snapshot.date] ?? []
    return {
      date: snapshot.date.slice(5),
      volume: dayRecords.length,
      wait: avg(dayRecords.map(record => record.waitTimeMinutes)),
      occupancy: snapshot.erOccupancyPct,
    }
  })

  const triageCounts = countBy(todayRecords, record => record.triageLevel)
  const dispositionCounts = countBy(todayRecords, record => record.disposition)
  const complaintCounts = countBy(todayRecords, record => record.chiefComplaint)
  const topComplaints = Object.entries(complaintCounts).sort((a, b) => b[1] - a[1]).slice(0, 6)

  const trendOption = {
    grid: { top: 16, bottom: 30, left: 42, right: 42 },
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
        name: 'Cases',
        axisLabel: { color: '#475569', fontSize: 9 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
      },
      {
        type: 'value',
        name: 'Min',
        axisLabel: { color: '#475569', fontSize: 9 },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: 'ER Volume',
        type: 'bar',
        data: trend.map(day => day.volume),
        itemStyle: { color: '#06B6D4', borderRadius: [4, 4, 0, 0] },
        barMaxWidth: 14,
      },
      {
        name: 'Avg Wait',
        type: 'line',
        yAxisIndex: 1,
        data: trend.map(day => Math.round(day.wait)),
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#EF4444', width: 2 },
      },
    ],
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#0D1117',
      borderColor: 'rgba(255,255,255,0.1)',
      textStyle: { color: '#F8FAFC', fontSize: 11 },
    },
    legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 10 }, itemWidth: 12, itemHeight: 8 },
  }

  const triageOption = {
    tooltip: { trigger: 'item', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
    series: [{
      type: 'pie',
      radius: ['48%', '72%'],
      center: ['50%', '52%'],
      avoidLabelOverlap: true,
      label: { color: '#94A3B8', fontSize: 10, formatter: '{b}: {c}' },
      labelLine: { lineStyle: { color: '#475569' } },
      data: TRIAGE_LEVELS.map((level, index) => ({
        name: TRIAGE_LABELS[level],
        value: triageCounts[level] ?? 0,
        itemStyle: { color: CHART_COLORS[index % CHART_COLORS.length] },
      })),
    }],
  }

  const dispositionOption = {
    grid: { top: 8, bottom: 48, left: 34, right: 10 },
    xAxis: {
      type: 'category',
      data: Object.entries(dispositionCounts).map(([key]) => DISPOSITION_LABELS[key as ERDisposition]),
      axisLabel: { color: '#94A3B8', fontSize: 9, interval: 0, rotate: 25 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#475569', fontSize: 9 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
    },
    series: [{
      type: 'bar',
      data: Object.entries(dispositionCounts).map(([, value], index) => ({
        value,
        itemStyle: { color: CHART_COLORS[index % CHART_COLORS.length], borderRadius: [4, 4, 0, 0] },
      })),
      barMaxWidth: 22,
    }],
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">ER Intelligence</h1>
          <p className="text-xs text-text-muted mt-0.5">Emergency demand, triage pressure, ambulance arrivals, and admission conversion</p>
        </div>
        <div className={cn('flex items-center gap-2 rounded-lg border px-3 py-2 text-xs', erAlerts.length ? 'border-critical/30 bg-critical/5 text-critical' : 'border-positive/30 bg-positive/5 text-positive')}>
          {erAlerts.length ? <AlertTriangle className="w-4 h-4" /> : <Activity className="w-4 h-4" />}
          <span>{erAlerts.length ? `${erAlerts.length} active ER alert` : 'No unresolved ER alert'}</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <KPICard
          className="col-span-3"
          label="ER Arrivals Today"
          value={todayVolume}
          delta={previousVolume ? pct(todayVolume - previousVolume, previousVolume) : 0}
          deltaLabel="vs yesterday"
          sparkData={trend.map(day => day.volume)}
          sparkColor="#06B6D4"
          accent
        />
        <KPICard
          className="col-span-3"
          label="Average Wait"
          value={formatKPIValue(averageWait, 'pct')}
          unit="min"
          delta={averageWait - avg(previousRecords.map(record => record.waitTimeMinutes))}
          deltaLabel="vs yesterday"
          alert={averageWait > 30}
          alertLevel={averageWait > 45 ? 'critical' : 'warning'}
          sparkData={trend.map(day => day.wait)}
          sparkColor="#EF4444"
        />
        <KPICard
          className="col-span-3"
          label="Admission Conversion"
          value={formatKPIValue(pct(admitted, todayVolume), 'pct')}
          unit="%"
          sublabel={`${admitted} admitted from ER`}
        />
        <KPICard
          className="col-span-3"
          label="Transfer Delays"
          value={transferDelays}
          sublabel={`${icuAdmits} ICU admissions today`}
          alert={transferDelays > 4}
          alertLevel={transferDelays > 8 ? 'critical' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">ER Volume and Wait Time - 30 Days</p>
          <BaseChart option={trendOption} height={250} />
        </div>
        <div className="col-span-5 grid grid-cols-2 gap-4">
          <div className="card p-4 flex flex-col items-center justify-center">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">ER Occupancy</p>
            <GaugeRing value={todayKPI.erOccupancyPct} autoColor size={150} />
            <p className="text-xs text-text-muted">Live from CEO KPI snapshot</p>
          </div>
          <div className="card p-4 space-y-1">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Flow Control</p>
            <MetricRow label="P1/P2 arrivals" value={criticalArrivals} unit={` (${formatKPIValue(pct(criticalArrivals, todayVolume), 'pct')}%)`} />
            <MetricRow label="Ambulance arrivals" value={ambulanceArrivals} unit={` (${formatKPIValue(pct(ambulanceArrivals, todayVolume), 'pct')}%)`} />
            <MetricRow label="Door to exit" value={formatKPIValue(averageDoorToExit, 'pct')} unit=" min" />
            <MetricRow label="ER admit rate" value={formatKPIValue(todayKPI.erAdmissionRatePct, 'pct')} unit="%" />
            <MetricRow label="KPI wait time" value={formatKPIValue(todayKPI.erWaitTimeMinutes, 'pct')} unit=" min" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-4 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Triage Mix Today</p>
          <BaseChart option={triageOption} height={230} />
        </div>
        <div className="col-span-4 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Disposition Outcome</p>
          <BaseChart option={dispositionOption} height={230} />
        </div>
        <div className="col-span-4 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Top Chief Complaints</p>
          <div className="space-y-3">
            {topComplaints.map(([complaint, count]) => (
              <div key={complaint}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-text-secondary">{complaint}</span>
                  <span className="kpi-number font-semibold text-text-primary">{count}</span>
                </div>
                <div className="h-1.5 rounded-full bg-elevated overflow-hidden">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${pct(count, todayVolume)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { icon: Ambulance, label: 'Ambulance Load', value: `${formatKPIValue(pct(ambulanceArrivals, todayVolume), 'pct')}%`, text: `${ambulanceArrivals} of ${todayVolume} arrivals` },
          { icon: Clock, label: 'Treatment Time', value: `${formatKPIValue(avg(todayRecords.map(record => record.treatmentTimeMinutes)), 'pct')} min`, text: 'Average active treatment duration' },
          { icon: Stethoscope, label: 'ICU Conversion', value: `${formatKPIValue(pct(icuAdmits, todayVolume), 'pct')}%`, text: `${icuAdmits} ER cases escalated to ICU` },
        ].map(item => (
          <div key={item.label} className="card p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
              <item.icon className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="text-[10px] text-text-muted uppercase tracking-wider">{item.label}</p>
              <p className="text-lg font-bold kpi-number text-text-primary">{item.value}</p>
              <p className="text-xs text-text-secondary">{item.text}</p>
            </div>
          </div>
        ))}
        <div className="card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-warning/10 border border-warning/20 flex items-center justify-center">
            <TimerReset className="w-5 h-5 text-warning" />
          </div>
          <div>
            <p className="text-[10px] text-text-muted uppercase tracking-wider">Delay Risk</p>
            <p className="text-lg font-bold kpi-number text-text-primary">{transferDelays}</p>
            <p className="text-xs text-text-secondary">Transfer-delay records today</p>
          </div>
        </div>
      </div>
    </div>
  )
}
