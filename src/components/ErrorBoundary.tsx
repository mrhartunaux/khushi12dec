import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#0B0A0F] px-6 py-16 flex items-center justify-center text-center">
          <div className="max-w-md rounded-2xl border border-[#26212C] bg-[#141118] p-8">
            <h1 className="font-serif text-3xl text-[#F6F1EB]">For Khushi</h1>
            <p className="mt-3 text-sm text-[#B8AFB9]">
              Something went wrong while syncing this keepsake. Please reload the page.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 min-h-[42px] rounded-lg bg-[#A62D3F] px-5 py-2.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#BA364A] transition-colors cursor-pointer"
            >
              Reload Letter
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
