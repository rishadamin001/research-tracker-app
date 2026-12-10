import { Component, lazy, Suspense, type ReactNode } from 'react';

export const ManuscriptEntry = lazy(() => import('./ManuscriptEntry').then(module => ({ default: module.ManuscriptEntry })));
export const WritingStudio = lazy(() => import('./WritingStudio').then(module => ({ default: module.WritingStudio })));

export class WritingLoadBoundary extends Component<{ children: ReactNode; close?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return <Suspense fallback={<p role="status">Loading Manuscript Studio…</p>}>{this.props.children}</Suspense>;
    return <div className="panel">
      <p role="alert">Manuscript Studio could not load. If you’re offline, reconnect and try again.</p>
      <button type="button" className="button secondary" onClick={() => window.location.reload()}>Reload workspace</button>
      {this.props.close && <button type="button" className="text-button" onClick={this.props.close}>Close</button>}
    </div>;
  }
}
