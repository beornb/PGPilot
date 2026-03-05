import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { TopMenu } from '../features/layout/components/TopMenu'
import { ServerExplorer } from '../features/explorer/components/ServerExplorer'

const RootLayout = () => {
  return (
    <div className="flex flex-col h-screen w-screen bg-neutral-900 text-neutral-100 overflow-hidden font-sans">
      
      {/* 1. Top Bar */}
      <header className="h-14 border-b border-neutral-700 bg-neutral-900 shrink-0">
        <TopMenu />
      </header>
      
      {/* Main App Body */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* 2. Left Sidebar (Server Explorer) */}
        <aside className="w-64 border-r border-neutral-700 shrink-0 flex flex-col bg-neutral-800/50">
          <ServerExplorer />
        </aside>
        
        {/* 3. Main Content Area */}
        <main className="flex-1 flex flex-col min-w-0 bg-neutral-950">
          <Outlet />
        </main>
      </div>

      <TanStackRouterDevtools position="bottom-right" />
      <ReactQueryDevtools position="bottom" buttonPosition="bottom-left" />
    </div>
  )
}

export const Route = createRootRoute({ component: RootLayout })