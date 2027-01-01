import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { Guard } from "./Guard";

/**
 * Draws React into one of the page's screens when the old code asks for it. The drawing is finished by the time
 * this returns, as it was with the old scripts (callers measure and focus straight afterwards).
 */
export function screen(id: string): (node: ReactNode) => void {
  let root: Root | null = null;
  return node => {
    if (!root) {
      const container = document.getElementById(id);
      if (!container) throw new Error(`the page has no #${id}`);
      root = createRoot(container);
    }
    const mounted = root;
    flushSync(() => mounted.render(<Guard>{node}</Guard>));
  };
}

/** Appends one of the game's icons to an element React renders with no children of its own. */
export function withIcon(name: string) {
  return (node: HTMLElement | null) => {
    if (node && !node.firstChild) node.append(U.icon(name));
  };
}
