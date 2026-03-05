import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { QueryResult } from '../features/editor/api/queries'

export interface QueryTab {
  id: string
  name: string
  content: string
  isActive: boolean
  lastResult?: QueryResult
  lastError?: string
  isExecuting?: boolean
  selection?: string
}

interface IdeState {
  // Active context
  activeConnectionId: string | null
  activeDatabase: string | null
  
  // Tabs
  queryTabs: QueryTab[]
  
  // Actions
  setActiveConnection: (id: string | null) => void
  setActiveDatabase: (db: string | null) => void
  
  addTab: (tab: Omit<QueryTab, 'id' | 'isActive'>) => void
  closeTab: (id: string) => void
  setActiveTab: (id: string) => void
  updateTabContent: (id: string, content: string) => void
  updateTabSelection: (id: string, selection: string) => void
  updateTabName: (id: string, name: string) => void
  setTabExecuting: (id: string, isExecuting: boolean) => void
  setTabResult: (id: string, result: QueryResult) => void
  setTabError: (id: string, error: string) => void
}

export const useIdeStore = create<IdeState>()(
  persist(
    (set) => ({
  activeConnectionId: null,
  activeDatabase: null,
  
  queryTabs: [
    { id: 'default-1', name: 'Query 1', content: '-- Write your SQL here\nSELECT * FROM pg_tables;', isActive: true }
  ],

  setActiveConnection: (id) => set({ activeConnectionId: id, activeDatabase: null }),
  setActiveDatabase: (db) => set({ activeDatabase: db }),
  
  addTab: (tab) => set((state) => {
    // Generate a simple ID
    const newId = `tab-${Date.now()}`
    
    // Deactivate all current tabs
    const updatedTabs = state.queryTabs.map(t => ({ ...t, isActive: false }))
    
    return {
      queryTabs: [...updatedTabs, { ...tab, id: newId, isActive: true }]
    }
  }),
  
  closeTab: (id) => set((state) => {
    const tabs = state.queryTabs.filter(t => t.id !== id)
    
    // If we closed the active tab, make the last remaining tab active
    if (state.queryTabs.find(t => t.id === id)?.isActive && tabs.length > 0) {
      tabs[tabs.length - 1].isActive = true
    }
    
    return { queryTabs: tabs }
  }),
  
  setActiveTab: (id) => set((state) => ({
    queryTabs: state.queryTabs.map(t => ({
      ...t,
      isActive: t.id === id
    }))
  })),
  
  updateTabContent: (id, content) => set((state) => ({
    queryTabs: state.queryTabs.map(t => 
      t.id === id ? { ...t, content } : t
    )
  })),

  updateTabSelection: (id, selection) => set((state) => ({
    queryTabs: state.queryTabs.map(t => 
      t.id === id ? { ...t, selection } : t
    )
  })),

  updateTabName: (id, name) => set((state) => ({
    queryTabs: state.queryTabs.map(t => 
      t.id === id ? { ...t, name } : t
    )
  })),

  setTabExecuting: (id, isExecuting) => set((state) => ({
    queryTabs: state.queryTabs.map(t => 
      t.id === id ? { ...t, isExecuting, lastError: undefined } : t
    )
  })),

  setTabResult: (id, result) => set((state) => ({
    queryTabs: state.queryTabs.map(t => 
      t.id === id ? { ...t, lastResult: result, isExecuting: false, lastError: undefined } : t
    )
  })),

  setTabError: (id, error) => set((state) => ({
    queryTabs: state.queryTabs.map(t => 
      t.id === id ? { ...t, lastError: error, isExecuting: false } : t
    )
  })),
}),
{
  name: 'pgpilot-ide-storage',
  partialize: (state) => ({
    queryTabs: state.queryTabs.map(t => ({ ...t, isExecuting: false, lastResult: undefined, lastError: undefined })), // Don't persist results
    activeConnectionId: state.activeConnectionId,
    activeDatabase: state.activeDatabase
  })
}
))
