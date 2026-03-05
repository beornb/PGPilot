import { createFileRoute } from '@tanstack/react-router'
import { QueryWorkspace } from '../features/editor/components/QueryWorkspace'
import { QueryResultsPanel } from '../features/results/components/QueryResultsPanel'
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels'

export const Route = createFileRoute('/')({
  component: IndexRoute,
})

function IndexRoute() {
  return (
    <PanelGroup orientation="vertical" className="flex-1 flex flex-col h-full overflow-hidden w-full">
      {/* Top half: The Monaco Editor Tabs */}
      <Panel defaultSize={50} minSize={20} className="flex flex-col">
        <QueryWorkspace />
      </Panel>

      {/* Draggable Divider */}
      <PanelResizeHandle className="h-1 bg-neutral-800 hover:bg-emerald-500 transition-colors cursor-row-resize shrink-0 z-10" />

      {/* Bottom half: Results Panel */}
      <Panel defaultSize={50} minSize={20} className="flex flex-col overflow-hidden bg-neutral-900">
        <QueryResultsPanel />
      </Panel>
    </PanelGroup>
  )
}