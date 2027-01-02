"use client";

import { Component, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";

interface Props {
  /** What failed, as the reader knows it: "Chatterly tab". */
  name: string;
  /** A new value (another tab, fresh data) clears the error. */
  resetKey?: unknown;
  onRetry?: () => void;
  children: ReactNode;
}

export class ErrorBoundary extends Component<Props, { error: Error | null; key: unknown }> {
  state: { error: Error | null; key: unknown } = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: { error: Error | null; key: unknown }) {
    return props.resetKey === state.key ? null : { error: null, key: props.resetKey };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="dc-card dc-empty">
        <span className="dc-empty-icon text-[var(--c-danger)]">
          <CircleAlert aria-hidden="true" />
        </span>
        <p className="font-medium">The {this.props.name} couldn&apos;t be shown</p>
        <p className="dc-t2 max-w-sm">Something in the data wasn&apos;t as expected. The rest of the portal still works.</p>
        <p className="dc-mono dc-small dc-t3 max-w-full break-words">{this.state.error.message}</p>
        <button
          type="button"
          className="dc-btn dc-btn-secondary dc-btn-sm mt-2"
          onClick={() => {
            this.setState({ error: null });
            this.props.onRetry?.();
          }}
        >
          Try again
        </button>
      </div>
    );
  }
}
