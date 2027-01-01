import { Component, type ReactNode } from "react";

/**
 * Keeps a drawing mistake to the part it happened in. Without this React takes everything in that screen away and the
 * player is left with an empty page. The crash is still reported (features/crashes.ts listens for the error event).
 */
export class Guard extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  override componentDidCatch(err: unknown) {
    if (typeof reportError === "function") reportError(err);
  }
  /** Drawn again with something new (the screen was opened again, say): try it. */
  override componentDidUpdate(before: { children: ReactNode }) {
    if (this.state.broken && before.children !== this.props.children) this.setState({ broken: false });
  }
  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <span className="part-broken" role="alert">
        This part didn't load.{" "}
        <button type="button" className="link-btn" onClick={() => this.setState({ broken: false })}>Try Again</button>
      </span>
    );
  }
}
