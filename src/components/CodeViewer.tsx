import { useEffect, useRef, useState } from 'react';
import type * as MonacoTypes from 'monaco-editor';
import { setupMonaco } from '@/editor/monaco';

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
}: CodeViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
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
    const container = containerRef.current;
    if (!container) return;
    const editor = monaco.editor.create(container, {
      value: source,
      language,
      theme: 'codeverse',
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

  return <div ref={containerRef} className={`code-viewer ${className}`.trim()} />;
}
