import React from 'react';
import { RiAlertLine, RiRefreshLine } from '@remixicon/react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 flex max-w-lg flex-col items-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8 text-center shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-status-rose-background text-status-rose-text">
            <RiAlertLine className="size-6" />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-title-3-semibold text-text-primary">Something went wrong</h3>
            <p className="text-body-regular text-text-secondary">
              DeadlineIQ encountered an unexpected error while rendering this view.
            </p>
          </div>
          {this.state.error && (
            <pre className="w-full overflow-x-auto rounded-xl border border-separator-border bg-background-secondary-default p-3 text-start font-mono text-caption-1-regular text-text-error-primary">
              {this.state.error.toString()}
            </pre>
          )}
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-2 rounded-2lg bg-accent-600 px-4 py-2 text-body-medium text-text-white transition-colors duration-150 hover:bg-accent-700 active:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <RiRefreshLine className="size-4" />
            <span>Reload view</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
