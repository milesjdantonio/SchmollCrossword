// Pieces the Stats tabs share: panels, figures, rings, counting numbers and achievement badges.
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from "react";
import type { Achievement } from "../../legacy/globals";
import { longDate, num } from "./model";

export const vars = (values: Record<string, string | number>) => values as CSSProperties;

export function Panel({ title, note, children }: { title: string; note?: string | null; children: ReactNode }) {
  return (
    <article className="card st-panel">
      <header className="card-head"><h2>{title}</h2>{note ? <span className="kicker">{note}</span> : null}</header>
      {children}
    </article>
  );
}

export function Figure({ value, label, sub }: { value: string; label: string; sub?: string }) {
  return <div className="st-figure"><small>{label}</small><b>{value}</b>{sub ? <span>{sub}</span> : null}</div>;
}

export const Empty = ({ text, id }: { text: string; id?: string }) => <p className="empty-note" id={id}>{text}</p>;

/** A ring that fills to a share (0..1), with its text in the middle. */
export function Ring({ share, big, small }: { share: number; big: string; small: string }) {
  const s = Math.max(0, Math.min(1, share || 0));
  return (
    <div className="st-ring " role="img" aria-label={`${small}: ${big}`}>
      <span className="st-ring-art">
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <circle className="st-ring-bg" cx="22" cy="22" r="18" />
          <circle className="st-ring-fg" cx="22" cy="22" r="18" pathLength="100" style={vars({ "--to": (s * 100).toFixed(1) })} visibility={s ? undefined : "hidden"} />
        </svg>
      </span>
      <b>{big}</b>
      <small>{small}</small>
    </div>
  );
}

/** A number that counts up from 0 after a moment. */
export function Count({ value, delay, className }: { value: number; delay: number; className: string }) {
  const node = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = node.current!;
    el.textContent = num(0);
    const timer = setTimeout(() => FX.countUp(el, value, { dur: 800, fmt: num }), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return <b className={className} ref={node} />;
}

export function Badge({ a, when }: { a: Achievement; when: string | undefined }) {
  const hidden = a.secret && !when; // a secret one stays a secret until it's yours
  return (
    <div className={"st-badge" + (when ? " got" : "")}>
      <span className="st-medal" aria-hidden="true">{when ? a.icon : "?"}</span>
      <span>
        <b>{hidden ? "Secret" : a.name}</b>
        <small>{hidden ? "Keep playing to find it." : a.desc}</small>
        {when ? <em>{`Unlocked ${longDate(when.replace(/-/g, ""))}`}</em> : null}
      </span>
    </div>
  );
}
