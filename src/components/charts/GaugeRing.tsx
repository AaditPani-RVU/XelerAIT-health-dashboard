import { BaseChart } from './BaseChart'
import { scoreColor } from '@/lib/utils'

interface GaugeRingProps {
  value: number
  max?: number
  color?: string
  label?: string
  size?: number
  autoColor?: boolean
}

export function GaugeRing({ value, max = 100, color, label, size = 160, autoColor = false }: GaugeRingProps) {
  const resolvedColor = color ?? (autoColor ? scoreColor(value) : '#06B6D4')
  const pct = (value / max) * 100

  const option = {
    series: [{
      type: 'gauge',
      startAngle: 90,
      endAngle: -270,
      pointer: { show: false },
      progress: {
        show: true,
        overlap: false,
        roundCap: true,
        clip: false,
        itemStyle: { color: resolvedColor },
      },
      axisLine: {
        lineStyle: { width: 12, color: [[1, 'rgba(255,255,255,0.06)']] },
      },
      splitLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      data: [{ value: Math.round(pct), name: label ?? '' }],
      title: { show: false },
      detail: {
        valueAnimation: true,
        fontSize: size * 0.18,
        fontWeight: 700,
        color: '#F8FAFC',
        offsetCenter: [0, 0],
        formatter: (val: number) => `${Math.round(val)}${max === 100 ? '%' : ''}`,
        fontFamily: 'Inter, system-ui, sans-serif',
      },
    }],
  }

  return <BaseChart option={option} height={size} />
}
