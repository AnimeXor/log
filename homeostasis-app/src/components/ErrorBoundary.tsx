import { Component, type ErrorInfo, type ReactNode } from 'react';

/** Contains a failure to one region (e.g., one diagram) so the rest of the lesson stays usable. */
export class ErrorBoundary extends Component<{ children: ReactNode; label: string; fallback?: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[${this.props.label}]`, error, info.componentStack);
  }
  render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <div className="error-box" role="alert">
            <strong>{this.props.label} could not be displayed.</strong> The rest of this lesson still works.{' '}
            <button type="button" className="btn btn--sm" onClick={() => this.setState({ error: null })}>
              Try again
            </button>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
