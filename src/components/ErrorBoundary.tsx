import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        if (friendly.trim().startsWith('{')) {
          const parsed = JSON.parse(friendly) as { error?: string };
          if (parsed.error) friendly = parsed.error;
        }
      } catch {
        // Keep raw message
      }

      return (
        <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border-[1.5px] border-[#0D0D0D] shadow-[5px_5px_0px_#0D0D0D] rounded-xl p-8 text-center">
            <h1 className="text-xl font-extrabold text-[#0D0D0D]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#525252] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="vara-btn-accent mt-6 px-5 py-2.5 text-sm font-extrabold rounded-lg cursor-pointer"
            >
              Return to Marketplace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
