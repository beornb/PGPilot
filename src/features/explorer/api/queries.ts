import { queryOptions } from '@tanstack/react-query'
import { invoke } from '@tauri-apps/api/tauri'

export interface DatabaseItem { name: string }
export interface SchemaItem { name: string }
export interface ObjectItem { name: string, kind: string }

export const explorerQueryKeys = {
  all: ['explore'] as const,
  databases: (connectionId: string) => [...explorerQueryKeys.all, connectionId, 'databases'] as const,
  schemas: (connectionId: string, db: string) => [...explorerQueryKeys.all, connectionId, db, 'schemas'] as const,
  objects: (connectionId: string, db: string, schema: string) => [...explorerQueryKeys.all, connectionId, db, schema, 'objects'] as const,
}

export const analyzeDatabasesQuery = (connectionId: string | null) => queryOptions({
  queryKey: explorerQueryKeys.databases(connectionId!),
  queryFn: (): Promise<DatabaseItem[]> => invoke('list_databases', { connectionId: connectionId! }),
  enabled: !!connectionId,
})


export const analyzeSchemasQuery = (connectionId: string | null, db: string | null) => queryOptions({
  queryKey: explorerQueryKeys.schemas(connectionId!, db!),
  queryFn: (): Promise<SchemaItem[]> => invoke('list_schemas', { connectionId: connectionId!, database: db! }),
  enabled: !!connectionId && !!db,
})

export const analyzeObjectsQuery = (connectionId: string | null, db: string | null, schema: string | null) => queryOptions({
  queryKey: explorerQueryKeys.objects(connectionId!, db!, schema!),
  queryFn: (): Promise<ObjectItem[]> => invoke('list_objects', { connectionId: connectionId!, database: db!, schema: schema! }),
  enabled: !!connectionId && !!db && !!schema,
})
