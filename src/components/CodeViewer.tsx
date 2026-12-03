import { useEffect, useRef, useState } from 'react';
import type * as MonacoTypes from 'monaco-editor';
import { setupMonaco, monacoThemeFor } from '@/editor/monaco';
import { useSettings } from '@/state/settings';
import { registerLanguageFeatures } from '@/editor/languageFeatures';
import type { EditorMarker } from '@/editor/diagnostics';

export interface CodeViewerProps {
  source: string;
  activeLine?: number;
  language?: string;
  fontSize?: number;
  breakpoints?: number[];
  onToggleBreakpoint?: (line: number) => void;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  className?: string;
  activeClassName?: string;
  markers?: EditorMarker[];
}

export function CodeViewer({
  source,
  activeLine,
  language = 'cpp',
  fontSize = 13,
  breakpoints,
  onToggleBreakpoint,
  readOnly = true,
  onChange,
  className = '',
  activeClassName = 'cv-active-line',
  markers = [],
}: CodeViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const theme = useSettings((state) => state.theme);
  const editorRef = useRef<MonacoTypes.editor.IStandaloneCodeEditor | null>(null);
  const decorationsRef = useRef<MonacoTypes.editor.IEditorDecorationsCollection | null>(null);
  const breakDecorationsRef = useRef<MonacoTypes.editor.IEditorDecorationsCollection | null>(null);
  const onChangeRef = useRef(onChange);
  const readOnlyRef = useRef(readOnly);
  const [ready, setReady] = useState(false);
  onChangeRef.current = onChange;
  readOnlyRef.current = readOnly;

  useEffect(() => {
    const monaco = setupMonaco();
    registerLanguageFeatures(monaco as unknown as typeof MonacoTypes);
    const container = containerRef.current;
    if (!container) return;
    const editor = monaco.editor.create(container, {
      value: source,
      language,
      theme: monacoThemeFor(theme),
      readOnly: readOnlyRef.current,
      domReadOnly: readOnlyRef.current,
      automaticLayout: true,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontSize,
      lineHeight: Math.round(fontSize * 1.65),
      fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
      renderLineHighlight: 'none',
      padding: { top: 12, bottom: 16 },
      glyphMargin: true,
      folding: false,
      contextmenu: !readOnlyRef.current,
      occurrencesHighlight: 'off',
      scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8, useShadows: false },
      smoothScrolling: true,
      tabSize: 4,
      quickSuggestions: { other: true, comments: false, strings: false },
      suggestOnTriggerCharacters: true,
      acceptSuggestionOnEnter: 'on',
      tabCompletion: 'on',
      wordBasedSuggestions: 'currentDocument',
      autoClosingBrackets: 'languageDefined',
      autoClosingQuotes: 'languageDefined',
      bracketPairColorization: { enabled: true },
      renderWhitespace: 'selection',
    });
    editorRef.current = editor;
    decorationsRef.current = editor.createDecorationsCollection([]);
    breakDecorationsRef.current = editor.createDecorationsCollection([]);
    const changeDisposable = editor.onDidChangeModelContent(() => {
      if (!readOnlyRef.current) onChangeRef.current?.(editor.getValue());
    });
    setReady(true);

    return () => {
      changeDisposable.dispose();
      editor.dispose();
      editorRef.current = null;
      decorationsRef.current = null;
      breakDecorationsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    const editor = editorRef.current;
    if (!editor) return;
    if (editor.getValue() !== source) editor.setValue(source);
  }, [source, ready]);

  useEffect(() => {
    if (!ready) return;
    editorRef.current?.updateOptions({ readOnly, domReadOnly: readOnly });
  }, [readOnly, ready]);

  useEffect(() => {
    if (!ready) return;
    editorRef.current?.updateOptions({ fontSize, lineHeight: Math.round(fontSize * 1.65) });
  }, [fontSize, ready]);

  useEffect(() => {
    if (!ready) return;
    const monaco = setupMonaco();
    monaco.editor.setTheme(monacoThemeFor(theme));
    const model = editorRef.current?.getModel();
    if (model) monaco.editor.setModelLanguage(model, language);
  }, [language, ready, theme]);

  useEffect(() => {
    if (!ready) return;
    const monaco = setupMonaco();
    const editor = editorRef.current;
    const decorations = decorationsRef.current;
    if (!editor || !decorations) return;
    if (!activeLine || activeLine < 1) {
      decorations.set([]);
      return;
    }
    decorations.set([
      {
        range: new monaco.Range(activeLine, 1, activeLine, 1),
        options: {
          isWholeLine: true,
          className: activeClassName,
          linesDecorationsClassName: 'cv-active-gutter',
        },
      },
    ]);
    editor.revealLineInCenterIfOutsideViewport(activeLine);
  }, [activeLine, ready, activeClassName]);

  useEffect(() => {
    if (!ready) return;
    const monaco = setupMonaco();
    const decorations = breakDecorationsRef.current;
    if (!decorations) return;
    decorations.set(
      (breakpoints ?? []).map((line) => ({
        range: new monaco.Range(line, 1, line, 1),
        options: { isWholeLine: false, glyphMarginClassName: 'cv-breakpoint' },
      })),
    );
  }, [breakpoints, ready]);

  useEffect(() => {
    if (!ready || !onToggleBreakpoint) return;
    const monaco = setupMonaco();
    const editor = editorRef.current;
    if (!editor) return;
    const disposable = editor.onMouseDown((event) => {
      if (event.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) {
        const line = event.target.position?.lineNumber;
        if (line) onToggleBreakpoint(line);
      }
    });
    return () => disposable.dispose();
  }, [ready, onToggleBreakpoint]);

  useEffect(() => {
    if (!ready) return;
    const monaco = setupMonaco();
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!editor || !model) return;
    const lineCount = model.getLineCount();
    monaco.editor.setModelMarkers(
      model,
      'codeverse',
      markers
        .filter((marker) => Number.isFinite(marker.line) && marker.line >= 1)
        .map((marker) => {
          const line = Math.min(lineCount, Math.max(1, Math.round(marker.line)));
          const lineLength = model.getLineLength(line);
          const startColumn = Math.min(Math.max(1, marker.column ?? 1), Math.max(1, lineLength + 1));
          const endColumn = Math.min(
            Math.max(startColumn + 1, marker.endColumn ?? lineLength + 1),
            Math.max(startColumn + 1, lineLength + 1),
          );
          return {
            severity: marker.severity === 'warning' ? monaco.MarkerSeverity.Warning : monaco.MarkerSeverity.Error,
            message: marker.message,
            startLineNumber: line,
            endLineNumber: line,
            startColumn,
            endColumn,
            source: '语法检查',
          };
        }),
    );
    return () => {
      monaco.editor.setModelMarkers(model, 'codeverse', []);
    };
  }, [markers, ready]);

  return <div ref={containerRef} className={`code-viewer ${className}`.trim()} />;
}
