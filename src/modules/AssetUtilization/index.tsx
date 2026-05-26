import { Activity, Cpu, IndianRupee, Timer, TrendingDown, Wrench } from 'lucide-react'
import { BaseChart } from '@/components/charts/BaseChart'
import { GaugeRing } from '@/components/charts/GaugeRing'
import { KPICard, MetricRow, formatKPIValue } from '@/components/cards/KPICard'
import { hospitalData } from '@/data/dataEngine'
import { CHART_COLORS, cn, formatINR } from '@/lib/utils'
import type { AssetConfig, AssetUtilizationRecord } from '@/data/schema'

function avg(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function pct(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0
}

function cleanAssetName(name: string): string {
  return name.replace('â€“', '-')
}

function recordsForAsset(records: AssetUtilizationRecord[], assetId: string): AssetUtilizationRecord[] {
  return records.filter(record => record.assetId === assetId)
}

export default function AssetUtilization() {
  const { assetUtilization, config, todayKPI, alerts } = hospitalData
  const today = todayKPI.date
  const todayRecords = assetUtilization.filter(record => record.date === today)
  const previousDate = [...new Set(assetUtilization.map(record => record.date))].sort((a, b) => b.localeCompare(a))[1] ?? today
  const previousRecords = assetUtilization.filter(record => record.date === previousDate)
  const assetAlerts = alerts.filter(alert => alert.module === 'assets' && !alert.resolvedAt)

  const totalRevenue = sum(todayRecords.map(record => record.revenueGeneratedINR + record.externalRevenueINR))
  const previousRevenue = sum(previousRecords.map(record => record.revenueGeneratedINR + record.externalRevenueINR))
  const averageUtilization = avg(todayRecords.map(record => record.utilizationPct))
  const previousUtilization = avg(previousRecords.map(record => record.utilizationPct))
  const totalProcedures = sum(todayRecords.map(record => record.procedureCount))
  const idleHours = sum(todayRecords.map(record => record.idleHours))
  const maintenanceHours = sum(todayRecords.map(record => record.maintenanceHours))
  const scheduledHours = sum(todayRecords.map(record => record.scheduledHours))
  const availableHours = scheduledHours - maintenanceHours
  const externalRevenue = sum(todayRecords.map(record => record.externalRevenueINR))

  const assetRows = config.assets.map(asset => {
    const records = recordsForAsset(assetUtilization, asset.id)
    const todayRecord = todayRecords.find(record => record.assetId === asset.id)
    const department = config.departments.find(item => item.id === asset.departmentId)
    const revenue30d = sum(records.map(record => record.revenueGeneratedINR + record.externalRevenueINR))
    const procedures30d = sum(records.map(record => record.procedureCount))
    const usedHours30d = sum(records.map(record => record.actualUsedHours))
    const idleHours30d = sum(records.map(record => record.idleHours))
    const revenuePerUsedHour = usedHours30d > 0 ? revenue30d / usedHours30d : 0
    return {
      asset,
      name: cleanAssetName(asset.name),
      departmentName: department?.name ?? asset.departmentId,
      todayUtilization: todayRecord?.utilizationPct ?? 0,
      todayRevenue: (todayRecord?.revenueGeneratedINR ?? 0) + (todayRecord?.externalRevenueINR ?? 0),
      todayProcedures: todayRecord?.procedureCount ?? 0,
      todayIdleHours: todayRecord?.idleHours ?? 0,
      todayMaintenanceHours: todayRecord?.maintenanceHours ?? 0,
      revenue30d,
      procedures30d,
      idleHours30d,
      revenuePerUsedHour,
      roi30dPct: pct(revenue30d, asset.purchaseValueINR),
      opportunityINR: (todayRecord?.idleHours ?? 0) * revenuePerUsedHour,
    }
  }).sort((a, b) => a.todayUtilization - b.todayUtilization)

  const dates = [...new Set(assetUtilization.map(record => record.date))].sort().slice(-30)
  const trendOption = {
    grid: { top: 22, bottom: 42, left: 42, right: 16 },
    xAxis: {
      type: 'category',
      data: dates.map(date => date.slice(5)),
      axisLabel: { color: '#475569', fontSize: 9, interval: 4 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#475569', fontSize: 9, formatter: (value: number) => `${value}%` },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
    },
    series: config.assets.slice(0, 5).map((asset, index) => ({
      name: cleanAssetName(asset.name),
      type: 'line',
      data: dates.map(date => assetUtilization.find(record => record.assetId === asset.id && record.date === date)?.utilizationPct ?? 0),
      smooth: true,
      symbol: 'none',
      lineStyle: { color: CHART_COLORS[index % CHART_COLORS.length], width: 2 },
    })),
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC', fontSize: 11 } },
    legend: { bottom: 0, textStyle: { color: '#475569', fontSize: 10 }, itemWidth: 12, itemHeight: 8 },
  }

  const utilizationBarOption = {
    grid: { top: 8, bottom: 84, left: 42, right: 12 },
    xAxis: {
      type: 'category',
      data: assetRows.map(row => row.name),
      axisLabel: { color: '#94A3B8', fontSize: 9, rotate: 35, interval: 0 },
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
      data: assetRows.map(row => ({
        value: row.todayUtilization,
        itemStyle: { color: row.todayUtilization < 55 ? '#EF4444' : row.todayUtilization < 70 ? '#F59E0B' : '#10B981', borderRadius: [4, 4, 0, 0] },
      })),
      barMaxWidth: 20,
      label: { show: true, position: 'top', color: '#94A3B8', fontSize: 9, formatter: '{c}%' },
    }],
    tooltip: { trigger: 'axis', backgroundColor: '#0D1117', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#F8FAFC' } },
  }

  const revenueOption = {
    grid: { top: 8, bottom: 72, left: 54, right: 12 },
    xAxis: {
      type: 'category',
      data: assetRows.map(row => row.name),
      axisLabel: { color: '#94A3B8', fontSize: 9, rotate: 35, interval: 0 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#475569', fontSize: 9, formatter: (value: number) => `INR ${(value / 100000).toFixed(1)}L` },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
    },
    series: [{
      type: 'bar',
      data: assetRows.map((row, index) => ({
        value: row.todayRevenue,
        itemStyle: { color: CHART_COLORS[index % CHART_COLORS.length], borderRadius: [4, 4, 0, 0] },
      })),
      barMaxWidth: 20,
    }],
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#0D1117',
      borderColor: 'rgba(255,255,255,0.1)',
      textStyle: { color: '#F8FAFC' },
      formatter: (params: Array<{ name: string; value: number }>) => `${params[0].name}<br/>Revenue: ${formatINR(params[0].value, true)}`,
    },
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Asset Utilization</h1>
          <p className="text-xs text-text-muted mt-0.5">Diagnostic and procedural equipment utilization, idle capacity, maintenance, and revenue yield</p>
        </div>
        <div className={cn('flex items-center gap-2 rounded-lg border px-3 py-2 text-xs', assetAlerts.length ? 'border-warning/30 bg-warning/5 text-warning' : 'border-positive/30 bg-positive/5 text-positive')}>
          <Cpu className="w-4 h-4" />
          <span>{assetAlerts.length ? `${assetAlerts.length} active asset alert` : `${config.assets.length} tracked assets`}</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <KPICard
          className="col-span-3"
          label="Average Utilization"
          value={formatKPIValue(averageUtilization, 'pct')}
          unit="%"
          delta={averageUtilization - previousUtilization}
          deltaLabel="vs yesterday"
          sparkData={dates.map(date => avg(assetUtilization.filter(record => record.date === date).map(record => record.utilizationPct)))}
          sparkColor="#06B6D4"
          accent
        />
        <KPICard
          className="col-span-3"
          label="Asset Revenue Today"
          value={formatINR(totalRevenue, true)}
          delta={previousRevenue ? pct(totalRevenue - previousRevenue, previousRevenue) : 0}
          deltaLabel="vs yesterday"
          sublabel={`${formatINR(externalRevenue, true)} external referrals`}
        />
        <KPICard
          className="col-span-3"
          label="Procedures Today"
          value={totalProcedures}
          sublabel={`${formatKPIValue(pct(totalProcedures, sum(config.assets.map(asset => asset.peakCapacityPerDay))), 'pct')}% of peak daily capacity`}
        />
        <KPICard
          className="col-span-3"
          label="Idle Hours"
          value={idleHours}
          sublabel={`${maintenanceHours} maintenance hours, ${availableHours} available hours`}
          alert={idleHours > scheduledHours * 0.25}
          alertLevel={idleHours > scheduledHours * 0.35 ? 'critical' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Asset Utilization Trend - 30 Days</p>
          <BaseChart option={trendOption} height={270} />
        </div>
        <div className="col-span-5 grid grid-cols-2 gap-4">
          <div className="card p-4 flex flex-col items-center justify-center">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Capacity Used</p>
            <GaugeRing value={pct(sum(todayRecords.map(record => record.actualUsedHours)), scheduledHours)} autoColor size={150} />
            <p className="text-xs text-text-muted">{sum(todayRecords.map(record => record.actualUsedHours))} used of {scheduledHours} scheduled hours</p>
          </div>
          <div className="card p-4 space-y-1">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Today Asset Controls</p>
            <MetricRow label="Maintenance share" value={formatKPIValue(pct(maintenanceHours, scheduledHours), 'pct')} unit="%" />
            <MetricRow label="External revenue" value={formatINR(externalRevenue, true)} />
            <MetricRow label="Idle capacity" value={formatKPIValue(pct(idleHours, scheduledHours), 'pct')} unit="%" />
            <MetricRow label="Avg revenue/asset" value={formatINR(totalRevenue / Math.max(config.assets.length, 1), true)} />
            <MetricRow label="Peak capacity" value={sum(config.assets.map(asset => asset.peakCapacityPerDay))} unit=" procedures" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-5 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Today Utilization by Asset</p>
          <BaseChart option={utilizationBarOption} height={290} />
        </div>
        <div className="col-span-4 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Today Revenue by Asset</p>
          <BaseChart option={revenueOption} height={290} />
        </div>
        <div className="col-span-3 card p-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">Lowest Utilized Assets</p>
          <div className="space-y-3">
            {assetRows.slice(0, 5).map(row => (
              <div key={row.asset.id}>
                <div className="flex items-center justify-between gap-3 text-xs mb-1">
                  <span className="text-text-secondary truncate">{row.name}</span>
                  <span className={cn('kpi-number font-semibold', row.todayUtilization < 55 ? 'text-critical' : row.todayUtilization < 70 ? 'text-warning' : 'text-positive')}>
                    {row.todayUtilization}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-elevated overflow-hidden">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${row.todayUtilization}%` }} />
                </div>
                <p className="text-[10px] text-text-muted mt-1">{formatINR(row.opportunityINR, true)} idle-hour opportunity</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-8 card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Asset Performance Register</p>
            <span className="text-[10px] text-text-muted">Today plus rolling 30-day records</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-elevated/60 text-text-muted uppercase tracking-wider">
                <tr>
                  <th className="px-3 py-2 font-medium">Asset</th>
                  <th className="px-3 py-2 font-medium">Department</th>
                  <th className="px-3 py-2 font-medium text-right">Util</th>
                  <th className="px-3 py-2 font-medium text-right">Procedures</th>
                  <th className="px-3 py-2 font-medium text-right">Revenue</th>
                  <th className="px-3 py-2 font-medium text-right">30d ROI</th>
                </tr>
              </thead>
              <tbody>
                {assetRows.map(row => (
                  <tr key={row.asset.id} className="border-t border-border">
                    <td className="px-3 py-2 text-text-primary">{row.name}</td>
                    <td className="px-3 py-2 text-text-secondary">{row.departmentName}</td>
                    <td className="px-3 py-2 text-right">
                      <span className={cn('kpi-number font-semibold', row.todayUtilization < 55 ? 'text-critical' : row.todayUtilization < 70 ? 'text-warning' : 'text-positive')}>
                        {row.todayUtilization}%
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right kpi-number text-text-secondary">{row.todayProcedures}</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-primary">{formatINR(row.todayRevenue, true)}</td>
                    <td className="px-3 py-2 text-right kpi-number text-text-secondary">{formatKPIValue(row.roi30dPct, 'pct')}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col-span-4 grid grid-cols-2 gap-4">
          {[
            { icon: Activity, label: 'Used Hours', value: sum(todayRecords.map(record => record.actualUsedHours)), text: `${formatKPIValue(pct(sum(todayRecords.map(record => record.actualUsedHours)), scheduledHours), 'pct')}% scheduled` },
            { icon: Timer, label: 'Idle Hours', value: idleHours, text: `${formatKPIValue(pct(idleHours, scheduledHours), 'pct')}% scheduled` },
            { icon: Wrench, label: 'Maintenance', value: maintenanceHours, text: `${formatKPIValue(pct(maintenanceHours, scheduledHours), 'pct')}% scheduled` },
            { icon: IndianRupee, label: '30d Revenue', value: formatINR(sum(assetRows.map(row => row.revenue30d)), true), text: `${sum(assetRows.map(row => row.procedures30d))} procedures` },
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
        {assetRows.slice(0, 3).map(row => (
          <div key={row.asset.id} className="card p-4 flex items-center gap-4">
            <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center border', row.todayUtilization < 55 ? 'bg-critical/10 border-critical/20' : 'bg-warning/10 border-warning/20')}>
              <TrendingDown className={cn('w-5 h-5', row.todayUtilization < 55 ? 'text-critical' : 'text-warning')} />
            </div>
            <div>
              <p className="text-xs font-semibold text-text-primary">{row.name}</p>
              <p className="text-xs text-text-secondary">{row.todayIdleHours} idle hours, {row.todayMaintenanceHours} maintenance hours today</p>
              <p className="text-[10px] text-text-muted">{formatINR(row.opportunityINR, true)} estimated idle-hour revenue opportunity</p>
            </div>
          </div>
        ))}
        <div className="card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
            <Cpu className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-xs font-semibold text-text-primary">Capital Base</p>
            <p className="text-xs text-text-secondary">{formatINR(sum(config.assets.map((asset: AssetConfig) => asset.purchaseValueINR)), true)} purchase value tracked</p>
            <p className="text-[10px] text-text-muted">Across {config.assets.length} configured assets</p>
          </div>
        </div>
      </div>
    </div>
  )
}
