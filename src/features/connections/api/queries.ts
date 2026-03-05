import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { invoke } from '@tauri-apps/api/tauri'
import { useIdeStore } from '../../../store/ideStore'

export interface ConnectionConfig {
  name: string
  host: string
  port: number
  user: string
  password?: string
  database: string
}

export interface ConnectionResponse {
  id: string
  config: ConnectionConfig
  connected: boolean
}

export const connectionQueryKeys = {
  all: ['connections'] as const,
  test: () => [...connectionQueryKeys.all, 'test'] as const,
}

// Queries
export const connectionsQueryOptions = queryOptions({
  queryKey: connectionQueryKeys.all,
  queryFn: (): Promise<ConnectionResponse[]> => invoke('list_connections'),
})

// Mutations
export function useCreateConnection() {
  const queryClient = useQueryClient()
  const { setActiveConnection, setActiveDatabase } = useIdeStore()

  return useMutation({
    mutationFn: (config: ConnectionConfig): Promise<ConnectionResponse> => 
      invoke('create_connection', { config }),
    onSuccess: (data) => {
      // Update cache with new connection
      queryClient.setQueryData(connectionsQueryOptions.queryKey, (oldList) => {
        return oldList ? [...oldList, data] : [data]
      })
      
      // Auto-select this connection
      setActiveConnection(data.id)
      setActiveDatabase(data.config.database)
    },
  })
}

export function useTestConnection() {
  return useMutation({
    mutationFn: (config: ConnectionConfig): Promise<boolean> => 
      invoke('test_connection', { config }),
  })
}

export function useFetchDatabases() {
  return useMutation({
    mutationFn: (config: ConnectionConfig): Promise<string[]> =>
      invoke('fetch_databases', { config }),
  })
}
