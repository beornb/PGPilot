import { useMutation } from '@tanstack/react-query'
import { invoke } from '@tauri-apps/api/tauri'

export interface QueryRequest {
  connection_id: string
  database: string
  query: string
}

export interface QueryResult {
  has_rows: boolean
  columns: string[]
  rows: unknown[][]
  affected_rows: number
  execution_time_ms: number
}

export function useExecuteQuery() {
  return useMutation({
    mutationFn: (req: QueryRequest): Promise<QueryResult> => 
      invoke('execute_query', { connectionId: req.connection_id, database: req.database, query: req.query }),
  })
}
