import { BaseChart } from './BaseChart'

interface SparklineProps {
  data: number[]
  color?: string
  height?: number
  showArea?: boolean
}

export function Sparkline({ data, color = '#06B6D4', height = 48, showArea = true }: SparklineProps) {
  const option = {
    grid: { top: 2, bottom: 2, left: 2, right: 2 },
    xAxis: { type: 'category', show: false, data: data.map((_, i) => i) },
    yAxis: { type: 'value', show: false, min: Math.min(...data) * 0.95, max: Math.max(...data) * 1.05 },
    series: [{
      type: 'line',
      data,
      smooth: true,
      symbol: 'none',
      lineStyle: { color, width: 2 },
      areaStyle: showArea ? {
        color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
          { offset: 0, color: `${color}40` },
          { offset: 1, color: `${color}00` },
        ]},
      } : undefined,
    }],
    tooltip: { show: false },
  }

  return <BaseChart option={option} height={height} />
}
