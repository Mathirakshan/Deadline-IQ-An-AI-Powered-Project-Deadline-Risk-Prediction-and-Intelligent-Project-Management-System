import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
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
        <div style={styles.container} className="card">
          <div style={styles.header}>
            <AlertTriangle size={32} style={{ color: 'var(--status-danger)' }} />
            <h3 style={styles.title}>Something went wrong</h3>
          </div>
          <p style={styles.message}>
            DeadlineIQ encountered an unexpected error while rendering this section.
          </p>
          {this.state.error && (
            <pre style={styles.errorDetails}>
              {this.state.error.toString()}
            </pre>
          )}
          <button 
            className="btn btn-primary btn-sm" 
            onClick={this.handleReset}
            style={styles.btn}
          >
            <RotateCcw size={14} />
            <span>Reload Component</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

const styles = {
  container: {
    padding: '32px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    gap: '16px',
    maxWidth: '500px',
    margin: '40px auto',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  title: {
    fontSize: '18px',
    fontWeight: 700,
    margin: 0,
  },
  message: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  errorDetails: {
    width: '100%',
    padding: '12px',
    backgroundColor: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    fontSize: '12px',
    fontFamily: 'monospace',
    color: 'var(--status-danger)',
    textAlign: 'left',
    overflowX: 'auto',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all',
  },
  btn: {
    marginTop: '8px',
  }
};
