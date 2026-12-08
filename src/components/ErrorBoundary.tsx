import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class PanelErrorBoundary extends React.Component<
  { title: string; children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { title: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || "Render error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-rose-800/70 bg-rose-950/40 p-4 text-xs text-rose-200">
          <strong>{this.props.title}</strong> encountered a UI error: {this.state.message}
        </div>
      );
    }
    return this.props.children;
  }
}
