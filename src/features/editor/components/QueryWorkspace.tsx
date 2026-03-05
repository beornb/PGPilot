import { useState, useRef, useEffect } from 'react'
import { useIdeStore } from '../../../store/ideStore'
import { SqlEditor } from '../../../components/SqlEditor'
import { open, save } from '@tauri-apps/api/dialog'
import { readTextFile, writeTextFile } from '@tauri-apps/api/fs'

export const QueryWorkspace = () => {
  const tabs = useIdeStore(state => state.queryTabs)
  const activeTabId = tabs.find(t => t.isActive)?.id
  const { setActiveTab, closeTab, addTab, updateTabContent, updateTabSelection, updateTabName } = useIdeStore()

  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, tabId: string } | null>(null)
  const contextMenuRef = useRef<HTMLDivElement>(null)

  // Close context menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null)
      }
    }
    
    // Also close to right clicks when not on a tab
    const handleContextMenuOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null)
      }
    }

    if (contextMenu) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('contextmenu', handleContextMenuOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('contextmenu', handleContextMenuOutside)
    }
  }, [contextMenu])

  const handleRename = (tabId: string) => {
    const tab = tabs.find(t => t.id === tabId)
    if (!tab) return
    const newName = window.prompt("Enter new query name:", tab.name)
    if (newName && newName.trim()) {
      updateTabName(tabId, newName.trim())
    }
    setContextMenu(null)
  }

  const handleSaveFile = async (tabId: string) => {
    const tab = tabs.find(t => t.id === tabId)
    if (!tab) return

    try {
      const filePath = await save({
        filters: [{ name: 'SQL', extensions: ['sql'] }],
        defaultPath: `${tab.name.toLowerCase().replace(/\s+/g, '-')}.sql`
      })
      if (filePath) {
        await writeTextFile(filePath, tab.content)
      }
    } catch (error) {
      console.error('Save failed:', error)
      alert('Failed to save file.')
    }
    setContextMenu(null)
  }

  const handleOpenFile = async () => {
    try {
      const selected = await open({
        filters: [{ name: 'SQL', extensions: ['sql'] }],
        multiple: false
      })
      
      if (selected && typeof selected === 'string') {
        const content = await readTextFile(selected)
        // Extract filename from path for the tab name
        const fileName = selected.split(/[/\\]/).pop() || 'Loaded Query'
        addTab({ name: fileName, content })
      }
    } catch (error) {
      console.error('Open failed:', error)
      alert('Failed to open file.')
    }
  }

  const handleContextMenu = (e: React.MouseEvent, tabId: string) => {
    e.preventDefault()
    e.stopPropagation() // Prevent bubbling to document where our outside-click listener would immediately close it!
    setContextMenu({ x: e.clientX, y: e.clientY, tabId })
  }

  if (tabs.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-neutral-500">
        <p>No open queries. Click the + button to open a new query tab.</p>
        <div className="flex gap-4 mt-4">
          <button 
            onClick={() => addTab({ name: 'New Query', content: '' })}
            className="bg-neutral-800 hover:bg-neutral-700 px-4 py-2 rounded text-neutral-300 transition-colors"
          >
            Open New Query
          </button>
          <button 
            onClick={handleOpenFile}
            className="bg-neutral-800 hover:bg-neutral-700 px-4 py-2 rounded text-neutral-300 transition-colors"
          >
            Load from File
          </button>
        </div>
      </div>
    )
  }

  const activeTab = tabs.find(t => t.id === activeTabId)

  return (
    <div className="flex flex-col h-full w-full">
      {/* Tabs Header */}
      <div className="flex border-b border-neutral-800 bg-neutral-900 overflow-x-auto no-scrollbar shrink-0">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            onContextMenu={(e) => handleContextMenu(e, tab.id)}
            className={`flex items-center gap-2 px-4 py-2 border-r border-neutral-800 cursor-pointer transition-colors text-sm min-w-max
              ${tab.isActive 
                ? 'bg-neutral-800 text-emerald-400 border-b-2 border-b-emerald-500 font-medium' 
                : 'text-neutral-400 hover:bg-neutral-800/50 hover:text-neutral-300 border-b-2 border-b-transparent'
              }`}
          >
            <span>{tab.name}</span>
            <button 
              onClick={(e) => { e.stopPropagation(); closeTab(tab.id) }}
              className="hover:bg-neutral-700 p-0.5 rounded text-neutral-500 hover:text-neutral-200 ml-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        ))}
        {/* Add Tab Button */}
        <button 
          onClick={handleOpenFile}
          title="Open SQL file"
          className="px-4 hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-colors flex items-center shrink-0 border-r border-neutral-800"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 22h20"/><path d="M2 13v9"/><path d="M22 13v9"/><path d="M12 2v9"/><path d="M17 6l-5-4-5 4"/></svg>
        </button>
        <button 
          onClick={() => addTab({ name: `Query ${tabs.length + 1}`, content: '' })}
          title="New empty tab"
          className="px-4 hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-colors flex items-center shrink-0 border-r border-neutral-800"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        </button>
      </div>

      {/* Editor Content */}
      <div className="flex-1 overflow-hidden relative">
        {activeTab && (
          <SqlEditor
            key={activeTab.id}
            value={activeTab.content}
            onChange={(val) => updateTabContent(activeTab.id, val)}
            onSelectionChange={(sel) => updateTabSelection(activeTab.id, sel)}
            height="100%"
          />
        )}
      </div>
      {/* Context Menu */}
      {contextMenu && (
        <div 
          ref={contextMenuRef}
          className="fixed z-[9999] w-48 bg-neutral-800 border border-neutral-700 rounded-md shadow-2xl py-1 text-sm text-neutral-200"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button 
            className="w-full text-left px-4 py-2 hover:bg-emerald-600 hover:text-white transition-colors flex gap-2 items-center"
            onClick={(e) => { e.stopPropagation(); handleRename(contextMenu.tabId) }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Rename
          </button>
          <button 
            className="w-full text-left px-4 py-2 hover:bg-emerald-600 hover:text-white transition-colors flex gap-2 items-center"
            onClick={(e) => { e.stopPropagation(); handleSaveFile(contextMenu.tabId) }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            Save as .sql...
          </button>
        </div>
      )}
    </div>
  )
}
