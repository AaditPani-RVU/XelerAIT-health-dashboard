import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { ConciergePanel } from '@/components/ai/ConciergePanel'
import { useAIStore } from '@/store/aiStore'

export function AppLayout() {
  const { isOpen } = useAIStore()

  return (
    <div className="flex h-full bg-base overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header />
        <main
          className="flex-1 overflow-y-auto p-6 transition-all duration-300"
          style={{ paddingRight: isOpen ? '25rem' : undefined }}
        >
          <Outlet />
        </main>
      </div>
      <ConciergePanel />
    </div>
  )
}
