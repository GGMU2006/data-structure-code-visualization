import * as monaco from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/languages/definitions/cpp/register.js';
import 'monaco-editor/languages/definitions/python/register.js';
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import type { ThemeId } from '@/state/settings';

let initialized = false;

export function monacoThemeFor(theme: ThemeId): string {
  if (theme === 'light') return 'codeverse-light';
  if (theme === 'cyberpunk') return 'codeverse-cyberpunk';
  return 'codeverse';
}

export function setupMonaco(): typeof monaco {
  if (!initialized) {
    (self as unknown as { MonacoEnvironment?: { getWorker: () => Worker } }).MonacoEnvironment = {
      getWorker: () => new EditorWorker(),
    };

    monaco.editor.defineTheme('codeverse', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6b8fa8', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'a78bfa' },
        { token: 'keyword.directive', foreground: 'a78bfa' },
        { token: 'number', foreground: 'f59e0b' },
        { token: 'string', foreground: '34d399' },
        { token: 'type', foreground: '22d3ee' },
        { token: 'type.identifier', foreground: '22d3ee' },
        { token: 'identifier', foreground: 'e6f1ff' },
        { token: 'delimiter', foreground: '9fb3c8' },
      ],
      colors: {
        'editor.background': '#04060d',
        'editor.foreground': '#e6f1ff',
        'editorLineNumber.foreground': '#3d5670',
        'editorLineNumber.activeForeground': '#22d3ee',
        'editor.lineHighlightBackground': '#0b1224',
        'editor.lineHighlightBorder': '#00000000',
        'editor.selectionBackground': '#164e63',
        'editor.inactiveSelectionBackground': '#0e3b4a',
        'editorCursor.foreground': '#22d3ee',
        'editorGutter.background': '#04060d',
        'editorIndentGuide.background1': '#101a30',
        'editorWidget.background': '#0b1224',
        'editorWidget.border': '#164e63',
        'scrollbarSlider.background': '#164e6366',
        'scrollbarSlider.hoverBackground': '#22d3ee55',
      },
    });

    monaco.editor.defineTheme('codeverse-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
        { token: 'keyword', foreground: '4f46e5' },
        { token: 'keyword.directive', foreground: '4f46e5' },
        { token: 'number', foreground: 'b45309' },
        { token: 'string', foreground: '047857' },
        { token: 'type', foreground: '0e7490' },
        { token: 'type.identifier', foreground: '0e7490' },
        { token: 'identifier', foreground: '0f172a' },
        { token: 'delimiter', foreground: '475569' },
      ],
      colors: {
        'editor.background': '#f8fafc',
        'editor.foreground': '#0f172a',
        'editorLineNumber.foreground': '#94a3b8',
        'editorLineNumber.activeForeground': '#0e7490',
        'editor.lineHighlightBackground': '#e2e8f0',
        'editor.lineHighlightBorder': '#00000000',
        'editor.selectionBackground': '#bae6fd',
        'editor.inactiveSelectionBackground': '#e0f2fe',
        'editorCursor.foreground': '#0e7490',
        'editorGutter.background': '#f8fafc',
        'editorIndentGuide.background1': '#dbe4f0',
        'editorWidget.background': '#ffffff',
        'editorWidget.border': '#cbd5e1',
        'scrollbarSlider.background': '#94a3b866',
        'scrollbarSlider.hoverBackground': '#0e749055',
      },
    });

    monaco.editor.defineTheme('codeverse-cyberpunk', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '8d6aa8', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'ff2ea6' },
        { token: 'keyword.directive', foreground: 'ff2ea6' },
        { token: 'number', foreground: 'f0ff3c' },
        { token: 'string', foreground: '39ff88' },
        { token: 'type', foreground: '00f0ff' },
        { token: 'type.identifier', foreground: '00f0ff' },
        { token: 'identifier', foreground: 'f8f1ff' },
        { token: 'delimiter', foreground: 'c4a7d9' },
      ],
      colors: {
        'editor.background': '#08030f',
        'editor.foreground': '#f8f1ff',
        'editorLineNumber.foreground': '#6f4c8a',
        'editorLineNumber.activeForeground': '#f0ff3c',
        'editor.lineHighlightBackground': '#170826',
        'editor.lineHighlightBorder': '#00000000',
        'editor.selectionBackground': '#5b1b4d',
        'editor.inactiveSelectionBackground': '#35102e',
        'editorCursor.foreground': '#f0ff3c',
        'editorGutter.background': '#08030f',
        'editorIndentGuide.background1': '#240d3a',
        'editorWidget.background': '#170826',
        'editorWidget.border': '#ff2ea6',
        'scrollbarSlider.background': '#ff2ea655',
        'scrollbarSlider.hoverBackground': '#f0ff3c66',
      },
    });
    initialized = true;
  }
  return monaco;
}

export type MonacoApi = typeof monaco;
