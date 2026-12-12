import { Component, type ReactNode } from 'react';

export default class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-lg p-8 space-y-4" role="alert">
        <h1 className="text-2xl font-bold">Campusly couldn’t display this page.</h1>
        <a className="underline" href="/dashboard">Return to the dashboard</a>
      </main>
    );
  }
}
