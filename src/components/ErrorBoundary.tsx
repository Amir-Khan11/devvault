import React, { Component, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  componentName?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`Error in ${this.props.componentName || 'component'}:`, error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const name = this.props.componentName || 'this section';
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-vault-dark text-gray-200">
          <div className="text-center max-w-md">
            <h2 className="text-xl font-semibold text-red-400 mb-2">Something went wrong</h2>
            <p className="text-gray-400 mb-4">
              {name} encountered an error. The rest of the app is still available.
            </p>
            {this.state.error && (
              <pre className="text-xs text-left bg-red-900/20 p-2 rounded mb-4 overflow-auto max-h-32">
                {this.state.error.message}
              </pre>
            )}
            <button
              onClick={this.handleReload}
              className="px-4 py-2 bg-vault-accent hover:bg-vault-accent/80 text-white rounded-md transition-colors"
            >
              Reload App
            </button>
            <p className="text-xs text-gray-500 mt-4">
              Reloading will restore all functionality. Your data is safe.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}