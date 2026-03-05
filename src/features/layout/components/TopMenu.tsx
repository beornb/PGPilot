import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { connectionsQueryOptions } from '../../connections/api/queries'
import { analyzeDatabasesQuery } from '../../explorer/api/queries'
import { useExecuteQuery } from '../../editor/api/queries'
import { useIdeStore } from '../../../store/ideStore'
import { ConnectionManagerModal } from '../../connections/components/ConnectionManagerModal'

export const TopMenu = () => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  
  const { activeConnectionId, activeDatabase, setActiveConnection, setActiveDatabase, queryTabs, setTabExecuting, setTabResult, setTabError } = useIdeStore()
  const activeTab = queryTabs.find(t => t.isActive)

  // Fetch all connections from state
  const { data: connections = [] } = useQuery(connectionsQueryOptions)
  
  // Fetch databases for active connection
  const { data: databases = [] } = useQuery(analyzeDatabasesQuery(activeConnectionId))
  
  const executeQueryMutation = useExecuteQuery()

  const handleExecute = () => {
    if (!activeTab || !activeConnectionId) return

    const queryToRun = activeTab.selection?.trim() || activeTab.content.trim()
    if (!queryToRun) return
    
    setTabExecuting(activeTab.id, true)
    
    executeQueryMutation.mutate({
      connection_id: activeConnectionId,
      database: activeDatabase || '',
      query: queryToRun
    }, {
      onSuccess: (data) => setTabResult(activeTab.id, data),
      onError: (err: Error | string | unknown) => {
        const msg = typeof err === 'string' ? err : (err as Error)?.message || 'Execution failed'
        setTabError(activeTab.id, msg)
      }
    })
  }

  // Auto-select DB if only one exists or when lists change
  useEffect(() => {
    if (databases.length > 0 && !activeDatabase) {
      setActiveDatabase(databases[0].name)
    }
  }, [databases, activeDatabase, setActiveDatabase])

  return (
    <>
      <div className="flex items-center px-4 h-full gap-4 text-sm font-medium">
        <div className="font-bold text-lg text-emerald-400 mr-4">PGPilot</div>
        
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded flex items-center gap-2 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
          New Connection
        </button>

        <div className="h-6 w-px bg-neutral-700 mx-2" />

        {/* Connection Selector */}
        <select 
          className="bg-neutral-800 border gap-2 border-neutral-700 text-neutral-300 rounded px-3 py-1.5 w-48 outline-none focus:border-emerald-500"
          value={activeConnectionId || ''}
          onChange={(e) => setActiveConnection(e.target.value || null)}
        >
          <option value="">Select Connection...</option>
          {connections.map(c => (
            <option key={c.id} value={c.id}>{c.config.name} ({c.config.host})</option>
          ))}
        </select>

        {/* DB Selector */}
        <select 
          className="bg-neutral-800 border border-neutral-700 text-neutral-300 rounded px-3 py-1.5 w-48 outline-none focus:border-emerald-500 disabled:opacity-50"
          value={activeDatabase || ''}
          onChange={(e) => setActiveDatabase(e.target.value || null)}
          disabled={!activeConnectionId || databases.length === 0}
        >
          <option value="">Select Database...</option>
          {databases.map(db => (
            <option key={db.name} value={db.name}>{db.name}</option>
          ))}
        </select>

        <div className="flex-1" />

        {/* Execute Button */}
        <button 
          onClick={handleExecute}
          disabled={!activeConnectionId || !activeTab?.content.trim() || executeQueryMutation.isPending}
          className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded flex items-center gap-2 transition-colors shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:shadow-none"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={executeQueryMutation.isPending ? "animate-spin" : ""}><polygon points="5 3 19 12 5 21 5 3"/></svg>
          {executeQueryMutation.isPending ? 'Executing...' : 'Execute Query'}
        </button>
      </div>

      <ConnectionManagerModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </>
  )
}
