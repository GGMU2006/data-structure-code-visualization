import * as monaco from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/languages/definitions/cpp/register.js';
import 'monaco-editor/languages/definitions/python/register.js';
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';

let initialized = false;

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
    initialized = true;
  }
  return monaco;
}

export type MonacoApi = typeof monaco;
