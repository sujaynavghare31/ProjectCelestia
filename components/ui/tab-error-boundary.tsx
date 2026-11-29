"use client";

import { Component, type ReactNode } from "react";

/** Keeps one failing tab from taking down the whole page; shows the error with a retry button. */
export default class TabErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null; key?: string }> {
  state: { error: Error | null; key?: string } = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  static getDerivedStateFromProps(props: { resetKey?: string }, state: { error: Error | null; key?: string }) {
    // A new chart (different resetKey) clears a previous error automatically.
    if (props.resetKey !== state.key) return { error: null, key: props.resetKey };
    return null;
  }

  componentDidCatch(error: Error) {
    console.error("[tab] render error", error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section role="alert" className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-base font-semibold">This section couldn&apos;t be shown for this chart</h2>
        <p className="mt-2 text-sm text-muted-foreground">{this.state.error.message}</p>
        <button type="button" onClick={() => this.setState({ error: null })} className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">Try again</button>
      </section>
    );
  }
}
