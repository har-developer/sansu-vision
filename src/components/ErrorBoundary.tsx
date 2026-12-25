import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application error:', error, info);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-full w-full flex items-center justify-center p-6 bg-[#e1e7ef] text-[#243447]">
          <div className="max-w-sm w-full rounded-3xl border-2 border-slate-300 bg-white p-6 text-center space-y-4 shadow-md">
            <h1 className="text-lg font-extrabold">エラーが おきました</h1>
            <p className="text-sm font-bold text-slate-600 leading-relaxed">
              もういちど さいよみこみ してみてね。
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pop-press w-full h-11 rounded-2xl border-b-[3px] bg-[#3b6fd4] border-[#274e9c] text-white text-sm font-extrabold cursor-pointer"
            >
              もういちど よみこむ
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
