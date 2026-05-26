import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'

const CommandCenter         = lazy(() => import('@/modules/CommandCenter'))
const RevenueIntelligence   = lazy(() => import('@/modules/RevenueIntelligence'))
const BedManagement         = lazy(() => import('@/modules/BedManagement'))
const InsuranceClaims       = lazy(() => import('@/modules/InsuranceClaims'))
const ERIntelligence        = lazy(() => import('@/modules/ERIntelligence'))
const PatientFlow           = lazy(() => import('@/modules/PatientFlow'))
const AssetUtilization      = lazy(() => import('@/modules/AssetUtilization'))
const PatientSafety         = lazy(() => import('@/modules/PatientSafety'))
const OperationalEfficiency = lazy(() => import('@/modules/OperationalEfficiency'))
const PredictiveAnalytics   = lazy(() => import('@/modules/PredictiveAnalytics'))
const AdvancedBI            = lazy(() => import('@/modules/AdvancedBI'))

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Suspense fallback={<PageLoader />}><CommandCenter /></Suspense>} />
          <Route path="revenue"       element={<Suspense fallback={<PageLoader />}><RevenueIntelligence /></Suspense>} />
          <Route path="beds"          element={<Suspense fallback={<PageLoader />}><BedManagement /></Suspense>} />
          <Route path="insurance"     element={<Suspense fallback={<PageLoader />}><InsuranceClaims /></Suspense>} />
          <Route path="emergency"     element={<Suspense fallback={<PageLoader />}><ERIntelligence /></Suspense>} />
          <Route path="patient-flow"  element={<Suspense fallback={<PageLoader />}><PatientFlow /></Suspense>} />
          <Route path="assets"        element={<Suspense fallback={<PageLoader />}><AssetUtilization /></Suspense>} />
          <Route path="safety"        element={<Suspense fallback={<PageLoader />}><PatientSafety /></Suspense>} />
          <Route path="operations"    element={<Suspense fallback={<PageLoader />}><OperationalEfficiency /></Suspense>} />
          <Route path="predictive"    element={<Suspense fallback={<PageLoader />}><PredictiveAnalytics /></Suspense>} />
          <Route path="advanced-bi"   element={<Suspense fallback={<PageLoader />}><AdvancedBI /></Suspense>} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
