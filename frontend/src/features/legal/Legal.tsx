// Contact, FAQ, Privacy Notice, Terms of Use and the changelog, opened from Settings > Help & Legal. Looks come from
// web/css/legal.css.
import { createElement, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { Contact } from "./Contact";
import { type Doc, documents } from "./documents";

let modal: HTMLDivElement | null = null;
let root: Root | null = null;
let closing: ReturnType<typeof setTimeout> | undefined;
let opened = 0;

function open(name: string): void {
  const docs: Record<string, Doc> = {
    contact: { title: "Contact", body: () => [<Contact key="contact" />] },
    ...documents(open, () => createElement(Forget)),
    changelog: { title: "Changelog", body: () => [<ChangelogBody key="changelog" />] },
  };
  const doc = docs[name];
  if (!doc) return;
  clearTimeout(closing);
  if (!modal) {
    const made = document.createElement("div");
    made.className = "lg-modal";
    made.setAttribute("role", "dialog");
    made.setAttribute("aria-modal", "true");
    made.addEventListener("pointerdown", e => { if (e.target === made) close(); });
    addEventListener("keydown", e => {
      if (made.isConnected && e.key === "Escape" && U.dialog.top(made)) { e.preventDefault(); close(); }
    }, true);
    addEventListener("hashchange", () => { if (made.isConnected) close(); });
    modal = made;
    root = createRoot(made);
  }
  modal.setAttribute("aria-label", doc.title);
  const mounted = root!;
  // a new card every time, so it starts with its questions shut
  flushSync(() => mounted.render(
    <div className="lg-card" key={++opened}>
      <header className="lg-head">
        <h2>{doc.title}</h2>
        <button type="button" className="btn lg-close" onClick={close}>Close</button>
      </header>
      <nav className="lg-tabs">
        {Object.entries(docs).map(([key, other]) => (
          <button type="button" key={key} className={key === name ? "on" : ""} onClick={() => open(key)}>{other.title}</button>
        ))}
      </nav>
      {createElement("div", { className: "lg-body" }, ...doc.body())}
    </div>,
  ));
  if (!modal.isConnected) {
    const shown = modal;
    document.body.appendChild(shown);
    U.dialog.open(shown);
    requestAnimationFrame(() => shown.classList.add("in"));
  }
  const body = modal.querySelector(".lg-body")!;
  body.scrollTop = 0;
  modal.querySelector<HTMLElement>(".lg-close")!.focus();
}

function close(): void {
  if (!modal) return;
  modal.classList.remove("in");
  U.dialog.close(modal);
  const shown = modal;
  closing = setTimeout(() => shown.remove(), 200);
}

/** Remove My Name, offered only when there's a name to remove. */
function Forget() {
  return Leaderboard.hasName()
    ? <button type="button" className="btn" id="lg-forget" onClick={() => Leaderboard.askForget()}>Remove My Name</button>
    : <small className="lg-none">You haven't joined the leaderboard on this device.</small>;
}

/** The changelog is still drawn by its own script. */
function ChangelogBody() {
  const spot = useRef<HTMLTemplateElement>(null);
  useLayoutEffect(() => {
    const sections = Changelog.body();
    spot.current!.before(...sections);
    return () => sections.forEach(section => section.remove());
  }, []);
  return <template ref={spot} />;
}

export const legal = { open };
