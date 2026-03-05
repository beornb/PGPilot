import { useIdeStore } from '../../../store/ideStore'

export const QueryResultsPanel = () => {
  const tabs = useIdeStore(state => state.queryTabs)
  const activeTabId = tabs.find(t => t.isActive)?.id
  const activeTab = tabs.find(t => t.id === activeTabId)

  if (!activeTab) {
    return (
      <div className="flex flex-col h-full w-full bg-neutral-950">
        <div className="flex items-center px-4 py-1.5 border-b border-neutral-800 bg-neutral-900 shrink-0">
          <span className="text-xs font-semibold tracking-wider text-neutral-400 uppercase">Results</span>
        </div>
      </div>
    )
  }

  const { lastResult, lastError, isExecuting } = activeTab

  return (
    <div className="flex flex-col h-full w-full bg-neutral-950 relative">
      <div className="flex items-center px-4 py-1.5 border-b border-neutral-800 bg-neutral-900 shrink-0 justify-between">
        <div className="flex items-center gap-4">
          <span className="text-xs font-semibold tracking-wider text-neutral-400 uppercase">Results</span>
          
          {isExecuting && (
            <span className="text-xs text-emerald-500 animate-pulse flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
              Executing...
            </span>
          )}
          
          {lastResult && !isExecuting && (
            <span className="text-xs text-neutral-500">
              {lastResult.execution_time_ms} ms &bull; {lastResult.has_rows ? `${lastResult.rows.length} rows` : `${lastResult.affected_rows} rows affected`}
            </span>
          )}
        </div>
      </div>
      
      <div className="flex-1 overflow-auto bg-neutral-950 text-sm">
        
        {/* Empty State */}
        {!lastResult && !lastError && !isExecuting && (
          <div className="h-full flex items-center justify-center text-neutral-600">
            Execute a query to view results here
          </div>
        )}

        {/* Error State */}
        {lastError && !isExecuting && (
          <div className="p-4 bg-red-950/20 text-red-400 m-4 rounded border border-red-900/50 whitespace-pre-wrap font-mono text-xs">
            {lastError}
          </div>
        )}

        {/* DML Success (no rows) */}
        {lastResult && !lastResult.has_rows && !isExecuting && (
          <div className="p-4 text-emerald-400 font-mono text-xs">
            Query executed successfully. {lastResult.affected_rows} rows affected.
          </div>
        )}

        {/* Tabular Data */}
        {lastResult && lastResult.has_rows && !isExecuting && (
          <table className="w-full text-left whitespace-nowrap">
            <thead className="sticky top-0 bg-neutral-900 shadow-sm z-10">
              <tr>
                <th className="px-4 py-2 text-xs font-semibold text-neutral-400 border-b border-neutral-800 border-r w-10 text-center">#</th>
                {lastResult.columns.map((col, i) => (
                  <th key={i} className="px-4 py-2 text-xs font-semibold text-neutral-300 border-b border-neutral-800 border-r">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/50 font-mono text-xs text-neutral-300">
              {lastResult.rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-neutral-800/30">
                  <td className="px-4 py-1.5 border-r border-neutral-800 text-neutral-600 text-center select-none bg-neutral-900/50">
                    {rowIdx + 1}
                  </td>
                  {row.map((cell, colIdx) => (
                    <td key={colIdx} className="px-4 py-1.5 border-r border-neutral-800/50 max-w-sm truncate whitespace-pre">
                      {cell === null ? (
                        <span className="text-neutral-600 italic">null</span>
                      ) : (
                        String(cell)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
