import { Component, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

/** 页面级错误边界：持久化数据损坏时给出恢复入口，而不是整页空白。 */
export class PageErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="page">
          <div className="empty-state">
            <strong>这个页面读取到了无法识别的本地状态</strong>
            <p>{this.state.error.message}</p>
            <div className="chip-row">
              <button type="button" className="mini-btn" onClick={() => this.setState({ error: null })}>
                重试
              </button>
              <button type="button" className="mini-btn" onClick={() => { window.location.href = '?route=home'; }}>
                返回首页
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
