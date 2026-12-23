"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import { RetroButton } from "@/components/ui/RetroControls";

interface AppErrorBoundaryProps {
  appName: string;
  onRetry: () => void;
  children: ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

/**
 * Isolates application crashes so one broken app cannot take down the desktop.
 * The fallback tells the visitor what happened and offers a real reload action.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[${this.props.appName}] Application crashed.`, error, info.componentStack);
  }

  override render(): ReactNode {
    if (!this.state.error) return this.props.children;

    return (
      <div
        role="alert"
        className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <AlertTriangle size={34} style={{ color: "var(--danger)" }} aria-hidden="true" />
        <h2 className="font-pixel text-base">This application stopped responding</h2>
        <p className="max-w-sm text-sm text-win-muted">
          {this.props.appName} hit an unexpected error. The rest of the desktop is still available.
          You can reload this application and try again.
        </p>
        <RetroButton
          onClick={() => {
            this.setState({ error: null });
            this.props.onRetry();
          }}
        >
          <RotateCw size={14} aria-hidden="true" />
          Reload {this.props.appName}
        </RetroButton>
      </div>
    );
  }
}
