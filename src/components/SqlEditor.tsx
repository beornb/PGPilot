import Editor, { type OnMount, type OnChange } from '@monaco-editor/react'
import type { editor, Position } from 'monaco-editor'
import { useRef, useEffect } from 'react'

interface SqlEditorProps {
  /** Initial / controlled SQL value */
  value?: string
  /** Called whenever the editor content changes */
  onChange?: (value: string) => void
  /** Called whenever the active text selection changes */
  onSelectionChange?: (selection: string) => void
  /** Editor height – defaults to '300px' */
  height?: string
  /** Whether the editor is read-only */
  readOnly?: boolean
  /** Colour scheme – defaults to 'vs-dark' */
  theme?: 'vs-dark' | 'vs' | 'hc-black' | 'hc-light'
}

export function SqlEditor({
  value = '',
  onChange,
  onSelectionChange,
  height = '300px',
  readOnly = false,
  theme = 'vs-dark',
}: SqlEditorProps) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  
  // Use refs to prevent stale closures in handleMount callbacks
  const onChangeRef = useRef(onChange)
  const onSelectionChangeRef = useRef(onSelectionChange)

  // Keep refs updated without mutating during render
  useEffect(() => {
    onChangeRef.current = onChange
    onSelectionChangeRef.current = onSelectionChange
  }, [onChange, onSelectionChange])

  const handleMount: OnMount = (editorInstance, monaco) => {
    editorRef.current = editorInstance

    // Register SQL keywords for basic auto-completion
    monaco.languages.registerCompletionItemProvider('sql', {
      provideCompletionItems: (model: editor.ITextModel, position: Position) => {
        const word = model.getWordUntilPosition(position)
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn,
        }

        const keywords = [
          'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT JOIN', 'RIGHT JOIN',
          'INNER JOIN', 'FULL JOIN', 'ON', 'AND', 'OR', 'NOT', 'IN',
          'EXISTS', 'BETWEEN', 'LIKE', 'IS NULL', 'IS NOT NULL',
          'ORDER BY', 'GROUP BY', 'HAVING', 'LIMIT', 'OFFSET',
          'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM',
          'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE',
          'BEGIN', 'COMMIT', 'ROLLBACK',
          'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'DISTINCT',
          'AS', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
          'WITH', 'UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT',
        ]

        const suggestions = keywords.map((kw) => ({
          label: kw,
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: kw,
          range,
        }))

        return { suggestions }
      },
    })

    // Format on Shift+Alt+F  (standard Monaco shortcut)
    editorInstance.addCommand(
      monaco.KeyMod.Shift | monaco.KeyMod.Alt | monaco.KeyCode.KeyF,
      () => editorInstance.getAction('editor.action.formatDocument')?.run(),
    )

    // Track text selection
    editorInstance.onDidChangeCursorSelection((e) => {
      if (onSelectionChangeRef.current) {
        const text = editorInstance.getModel()?.getValueInRange(e.selection) || ''
        onSelectionChangeRef.current(text)
      }
    })
  }

  const handleChange: OnChange = (val) => {
    onChangeRef.current?.(val ?? '')
  }

  return (
    <Editor
      height={height}
      defaultLanguage="sql"
      value={value}
      theme={theme}
      onChange={handleChange}
      onMount={handleMount}
      loading={
        <div className="sql-editor-loading">Loading editor…</div>
      }
      options={{
        readOnly,
        minimap: { enabled: false },
        fontSize: 14,
        lineHeight: 22,
        tabSize: 2,
        wordWrap: 'on',
        scrollBeyondLastLine: false,
        renderLineHighlight: 'all',
        formatOnPaste: true,
        automaticLayout: true,
        suggestOnTriggerCharacters: true,
        quickSuggestions: { other: true, comments: false, strings: false },
        padding: { top: 12, bottom: 12 },
      }}
    />
  )
}
