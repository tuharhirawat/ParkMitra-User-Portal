import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface RouteErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
}

class RouteErrorBoundary extends React.Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  constructor(props: RouteErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
  }

  static getDerivedStateFromError(error: Error): RouteErrorBoundaryState {
    const message = error?.message ?? "";
    const isChunkError =
      error?.name === "ChunkLoadError" ||
      /loading chunk|failed to fetch dynamically imported module|importing a module script failed/i.test(
        message,
      );
    return { hasError: true, isChunkError };
  }

  componentDidUpdate(prevProps: RouteErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, isChunkError: false });
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleRetry = () => {
    this.setState({ hasError: false, isChunkError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto max-w-lg px-4 py-16 text-center space-y-4"
        >
          <div className="mx-auto w-12 h-12 rounded-card bg-warning-surface border border-warning-border text-warning flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-semibold text-foreground">
            {this.state.isChunkError
              ? "Page update available"
              : "Something went wrong"}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {this.state.isChunkError
              ? "A newer version of Park Mitra was loaded while this tab was open. Reload the page to continue."
              : "We could not load this page right now. Try again or reload the page."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {!this.state.isChunkError && (
              <Button type="button" variant="outline" onClick={this.handleRetry}>
                Try Again
              </Button>
            )}
            <Button type="button" onClick={this.handleReload} className="gap-2">
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Reload Page
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default RouteErrorBoundary;
