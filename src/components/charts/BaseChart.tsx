import { useRef, useEffect } from 'react'
import * as echarts from 'echarts'
import { cn } from '@/lib/utils'

interface BaseChartProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  option: Record<string, any>
  height?: number | string
  className?: string
  loading?: boolean
}

export function BaseChart({ option, height = 220, className, loading = false }: BaseChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    chartRef.current = echarts.init(containerRef.current, undefined, { renderer: 'canvas' })
    return () => { chartRef.current?.dispose() }
  }, [])

  useEffect(() => {
    if (!chartRef.current) return
    const merged = {
      backgroundColor: 'transparent',
      textStyle: { color: '#94A3B8', fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12 },
      ...option,
    }
    chartRef.current.setOption(merged, false)
    if (loading) chartRef.current.showLoading({ color: '#06B6D4', backgroundColor: 'transparent', textColor: '#94A3B8' })
    else chartRef.current.hideLoading()
  }, [option, loading])

  useEffect(() => {
    const handleResize = () => chartRef.current?.resize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const h = typeof height === 'number' ? `${height}px` : height

  return <div ref={containerRef} className={cn('w-full', className)} style={{ height: h }} />
}
