import { Component, type ErrorInfo, type ReactNode } from 'react';

/** Last-resort boundary: if anything above the page content fails, show a recoverable message. */
export class AppBoundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  override state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  override componentDidCatch(err: Error, info: ErrorInfo) {
    console.error('App error', err, info.componentStack);
  }
  override render() {
    if (this.state.err) {
      return (
        <div className="err" role="alert" style={{ margin: 24 }}>
          <h1>Something went wrong</h1>
          <p>The page hit an unexpected error. Your saved progress is safe on this device.</p>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              this.setState({ err: null });
              window.location.hash = '';
            }}
          >
            Back to the chapter home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
