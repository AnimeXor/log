import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode; label: string; resetKey?: string }
interface State { error: Error | null }

/** Keeps one broken scene or view from blanking the whole app. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[${this.props.label}]`, error, info.componentStack);
  }
  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (this.state.error) {
      return (
        <div className="err-box" role="alert">
          <b>{this.props.label} could not be displayed.</b> The rest of the app still works.
          <div className="small" style={{ marginTop: 6 }}>{this.state.error.message}</div>
          <button className="btn" style={{ marginTop: 10 }} onClick={() => this.setState({ error: null })}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}
