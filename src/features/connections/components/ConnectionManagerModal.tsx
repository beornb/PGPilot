import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useCreateConnection, useTestConnection, useFetchDatabases } from '../api/queries'

const connectionSchema = z.object({
  name: z.string().min(1, "Name is required"),
  host: z.string().min(1, "Host is required"),
  port: z.number().int().min(1).max(65535),
  user: z.string().min(1, "User is required"),
  password: z.string().optional(),
  database: z.string().min(1, "Database is required"),
})

type ConnectionFormData = z.infer<typeof connectionSchema>

interface ModalProps {
  isOpen: boolean
  onClose: () => void
}

export const ConnectionManagerModal = ({ isOpen, onClose }: ModalProps) => {
  const [testResult, setTestResult] = useState<'idle' | 'testing' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const createConnection = useCreateConnection()
  const testConnection = useTestConnection()
  const fetchDatabases = useFetchDatabases()

  const [dbOptions, setDbOptions] = useState<string[]>(['postgres'])

  const handleFetchDatabases = async () => {
    // Only fetch once or if not already loaded multiple items
    if (dbOptions.length > 1 || fetchDatabases.isPending) return
    
    setErrorMessage('')
    try {
      const data = getValues()
      const dbs = await fetchDatabases.mutateAsync(data)
      setDbOptions(dbs)
    } catch (err: Error | string | unknown) {
      const msg = typeof err === 'string' ? err : (err as Error)?.message || 'Failed to fetch databases'
      setErrorMessage(msg)
    }
  }

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isValid },
  } = useForm<ConnectionFormData>({
    resolver: zodResolver(connectionSchema),
    mode: 'onChange',
    defaultValues: {
      host: 'localhost',
      port: 5432,
      database: 'postgres',
      user: 'postgres',
    }
  })

  if (!isOpen) return null

  const handleTest = async () => {
    setTestResult('testing')
    setErrorMessage('')
    try {
      const data = getValues()
      await testConnection.mutateAsync(data)
      setTestResult('success')
    } catch (err: Error | string | unknown) {
      setTestResult('error')
      const msg = typeof err === 'string' ? err : (err as Error)?.message || 'Failed to connect'
      setErrorMessage(msg)
    }
  }

  const onSubmit = async (data: ConnectionFormData) => {
    try {
      await createConnection.mutateAsync(data)
      onClose()
    } catch (err: Error | string | unknown) {
      setTestResult('error')
      const msg = typeof err === 'string' ? err : (err as Error)?.message || 'Failed to save connection'
      setErrorMessage(msg)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-lg shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex justify-between items-center bg-neutral-950">
          <h2 className="text-lg font-semibold text-neutral-100">New PostgreSQL Connection</h2>
          <button onClick={onClose} className="text-neutral-500 hover:text-neutral-300 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 flex flex-col gap-4">
          
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1 uppercase tracking-wider">Connection Name</label>
            <input 
              {...register('name')} 
              className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-emerald-500 transition-colors placeholder-neutral-700"
              placeholder="e.g. Local Prod Data"
            />
            {errors.name && <span className="text-red-400 text-xs mt-1 block">{errors.name.message}</span>}
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-neutral-400 mb-1 uppercase tracking-wider">Host</label>
              <input 
                {...register('host')} 
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
            <div className="w-24">
              <label className="block text-xs font-medium text-neutral-400 mb-1 uppercase tracking-wider">Port</label>
              <input 
                type="number" 
                {...register('port', { valueAsNumber: true })} 
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-medium text-neutral-400 uppercase tracking-wider">Database</label>
              {fetchDatabases.isPending && <span className="text-xs text-neutral-500 animate-pulse">Fetching...</span>}
            </div>
            <select 
              {...register('database')} 
              onFocus={handleFetchDatabases}
              className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-emerald-500 transition-colors appearance-none"
            >
              {[...new Set(['postgres', ...dbOptions])].map(db => (
                <option key={db} value={db}>{db}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-neutral-400 mb-1 uppercase tracking-wider">User</label>
              <input 
                {...register('user')} 
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-neutral-400 mb-1 uppercase tracking-wider">Password</label>
              <input 
                type="password" 
                {...register('password')} 
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
          </div>

          {/* Test Status Banner */}
          {testResult !== 'idle' && (
            <div className={`mt-2 p-3 rounded border text-sm flex items-center gap-2 ${
                testResult === 'testing' ? 'bg-blue-900/20 border-blue-800 text-blue-400' :
                testResult === 'success' ? 'bg-emerald-900/20 border-emerald-800 text-emerald-400' :
                'bg-red-900/20 border-red-800 text-red-400'
            }`}>
              {testResult === 'testing' && <span className="animate-pulse">Connecting...</span>}
              {testResult === 'success' && <span>Connection successful!</span>}
              {testResult === 'error' && <span>{errorMessage}</span>}
            </div>
          )}

          {/* Footer Actions */}
          <div className="mt-6 flex items-center justify-between">
            <button 
              type="button" 
              onClick={handleTest}
              disabled={!isValid || testResult === 'testing' || createConnection.isPending}
              className="px-4 py-2 text-sm font-medium text-neutral-300 bg-neutral-800 hover:bg-neutral-700 rounded transition-colors disabled:opacity-50"
            >
              Test Connection
            </button>
            <div className="flex gap-3">
              <button 
                type="button" 
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-neutral-400 hover:text-neutral-200 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={!isValid || createConnection.isPending}
                className="px-6 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded shadow-lg shadow-emerald-500/20 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {createConnection.isPending ? 'Saving...' : 'Connect'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
