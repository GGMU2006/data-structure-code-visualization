import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/orbitron/500.css';
import '@fontsource/orbitron/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import './styles/global.css';
import App from './App';

const container = document.getElementById('root');
if (!container) throw new Error('找不到 #root 挂载点');

try {
  const raw = localStorage.getItem('codeverse:settings');
  const theme = raw ? (JSON.parse(raw) as { state?: { theme?: string } }).state?.theme : undefined;
  if (theme && ['deepspace', 'neon', 'matrix', 'light', 'cyberpunk'].includes(theme)) {
    document.documentElement.dataset.theme = theme;
  }
} catch {
  // 首次启动或存储损坏时使用默认深空主题
}

ReactDOM.createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
