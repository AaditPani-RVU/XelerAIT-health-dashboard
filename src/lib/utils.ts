import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatINR(amount: number, compact = false): string {
  if (compact) {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)} L`
    if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}K`
    return `₹${amount.toFixed(0)}`
  }
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
}

export function formatPct(value: number, decimals = 1): string {
  return `${value >= 0 ? '' : ''}${value.toFixed(decimals)}%`
}

export function formatDelta(value: number, unit = '%'): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}${unit}`
}

export function severityColor(severity: string): string {
  switch (severity) {
    case 'emergency': return '#EF4444'
    case 'critical':  return '#EF4444'
    case 'warning':   return '#F59E0B'
    case 'info':      return '#06B6D4'
    default:          return '#94A3B8'
  }
}

export function trendColor(trend: string): string {
  switch (trend) {
    case 'improving': return '#10B981'
    case 'declining': return '#EF4444'
    default:          return '#F59E0B'
  }
}

export function scoreColor(score: number): string {
  if (score >= 75) return '#10B981'
  if (score >= 55) return '#F59E0B'
  return '#EF4444'
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

// CHART PALETTE — used across all ECharts instances
export const CHART_COLORS = [
  '#06B6D4', '#10B981', '#6366F1', '#F59E0B',
  '#EC4899', '#8B5CF6', '#14B8A6', '#F97316',
]

export const ECHARTS_THEME = {
  backgroundColor: 'transparent',
  textStyle: { color: '#94A3B8', fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12 },
  axisLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } },
  axisTick: { lineStyle: { color: 'rgba(255,255,255,0.06)' } },
  splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)', type: 'dashed' } },
  tooltip: {
    backgroundColor: '#0D1117',
    borderColor: 'rgba(255,255,255,0.1)',
    textStyle: { color: '#F8FAFC' },
  },
}
