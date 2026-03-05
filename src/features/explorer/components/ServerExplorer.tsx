import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useIdeStore } from '../../../store/ideStore'
import { analyzeDatabasesQuery, analyzeSchemasQuery, analyzeObjectsQuery } from '../api/queries'

// Recursive tree node components
const ObjectNode = ({ name, kind }: { name: string, kind: string }) => {
  return (
    <div className="pl-6 py-1 flex items-center gap-2 hover:bg-neutral-800 cursor-pointer text-xs">
      <span className="text-neutral-500">
        {kind === 'table' ? '📊' : kind === 'view' ? '👁' : '⚡'}
      </span>
      <span className="text-neutral-300">{name}</span>
    </div>
  )
}

const SchemaNode = ({ connectionId, db, schema }: { connectionId: string, db: string, schema: string }) => {
  const [isOpen, setIsOpen] = useState(false)
  
  // Only fetch objects if this schema is expanded
  const { data: objects = [], isLoading } = useQuery({
    ...analyzeObjectsQuery(connectionId, db, schema),
    enabled: isOpen
  })

  return (
    <div className="flex flex-col">
      <div 
        className="pl-4 py-1 flex items-center gap-1.5 hover:bg-neutral-800 cursor-pointer text-sm"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="text-neutral-500 text-xs w-4 text-center">{isOpen ? '▼' : '▶'}</span>
        <span className="text-emerald-500">🗂</span>
        <span className="text-neutral-200">{schema}</span>
      </div>
      
      {isOpen && (
        <div className="flex flex-col">
          {isLoading && <div className="pl-10 text-xs text-neutral-500 py-1">Loading...</div>}
          {!isLoading && objects.length === 0 && <div className="pl-10 text-xs text-neutral-500 py-1">Empty</div>}
          {objects.map(obj => (
            <ObjectNode key={obj.name} name={obj.name} kind={obj.kind} />
          ))}
        </div>
      )}
    </div>
  )
}

const DatabaseNode = ({ connectionId, db }: { connectionId: string, db: string }) => {
  const [isOpen, setIsOpen] = useState(false)
  const { activeDatabase, setActiveDatabase } = useIdeStore()
  
  const isActive = activeDatabase === db

  // Only fetch schemas if this DB is expanded
  const { data: schemas = [], isLoading } = useQuery({
    ...analyzeSchemasQuery(connectionId, db),
    enabled: isOpen
  })

  return (
    <div className="flex flex-col">
      <div 
        className={`pl-2 py-1 flex items-center gap-1.5 hover:bg-neutral-800 cursor-pointer text-sm ${isActive ? 'bg-neutral-800/80 font-medium' : ''}`}
        onClick={() => {
          setIsOpen(!isOpen)
          setActiveDatabase(db)
        }}
      >
        <span className="text-neutral-500 text-xs w-4 text-center">{isOpen ? '▼' : '▶'}</span>
        <span className="text-blue-500">🛢</span>
        <span className="text-neutral-200">{db}</span>
      </div>
      
      {isOpen && (
        <div className="flex flex-col border-l border-neutral-700 ml-3.5">
          {isLoading && <div className="pl-6 text-xs text-neutral-500 py-1">Loading...</div>}
          {schemas.map(s => (
            <SchemaNode key={s.name} connectionId={connectionId} db={db} schema={s.name} />
          ))}
        </div>
      )}
    </div>
  )
}

export const ServerExplorer = () => {
  const { activeConnectionId } = useIdeStore()
  
  // Root level query fetching databases for the active connection
  const { data: databases = [], isLoading, isError } = useQuery(analyzeDatabasesQuery(activeConnectionId))

  return (
    <div className="flex flex-col h-full w-full">
      <div className="p-3 border-b border-neutral-700 font-semibold text-xs tracking-wider text-neutral-400 flex items-center justify-between uppercase">
        <span>Explorer</span>
        {isLoading && <span className="animate-pulse">...</span>}
      </div>
      
      <div className="overflow-y-auto flex-1 h-full select-none py-2">
        {!activeConnectionId && (
          <div className="text-sm text-neutral-500 p-4 text-center">
            No active connection. Create or select a connection from the top menu.
          </div>
        )}
        
        {isError && (
          <div className="text-xs text-red-400 p-4">
            Failed to load databases. Check connection.
          </div>
        )}

        {databases.map(db => (
           <DatabaseNode key={db.name} connectionId={activeConnectionId!} db={db.name} />
        ))}
      </div>
    </div>
  )
}
