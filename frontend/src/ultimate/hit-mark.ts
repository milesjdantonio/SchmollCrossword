// How a thing you can click is marked during an ultimate: a thin, quiet ring round it (never lines across it), a dot for
// each click still needed, and a small pointing hand until the player has clicked a couple of them.
const HAND = `<g class="hm-hand" transform="translate(15 13)"><path d="M0 0 0 13 3.4 10.4 5.8 15.6 8.6 14.3 6.2 9.3 10.6 9z" fill="#fff" stroke="#1b1626" stroke-width="1.6" stroke-linejoin="round"/></g>`;
/** The ring, coloured by the button's own `color`. */
export const HIT_MARK = `<svg viewBox="-30 -30 60 60" aria-hidden="true"><circle r="27" fill="none" stroke="#1b1626" stroke-opacity=".3" stroke-width="3.4"/>`
  + `<circle r="27" fill="none" stroke="currentColor" stroke-width="1.7"/>${HAND}</svg>`;

const ANY = ":is(.uk-hit,.av-eye,.fv-hit,.sv-hit,.tv-hit,.iv-hit)", RING = ":is(.uk-hit,.av-eye,.fv-hit,.sv-hit,.tv-hit)";
export const HIT_CSS = `
${RING} svg{width:100%;height:100%;overflow:visible;animation:hm-breathe 1.1s ease-in-out infinite alternate}
${RING}:hover svg{animation:none;opacity:1}
${ANY}${ANY} span{bottom:-7px;gap:4px}
${ANY}${ANY} span i{width:6px;height:6px;border:1px solid rgba(27,22,38,.75);border-radius:50%;clip-path:none}
${ANY}${ANY} span i.off{opacity:.35}
@keyframes hm-breathe{from{opacity:.38;transform:scale(1.03)}to{opacity:.85;transform:scale(.97)}}
.hits-known .hm-hand{display:none}
@media (prefers-reduced-motion:reduce){${RING} svg{animation:none;opacity:.8}}
`;

let clicked = 0;
if (typeof document !== "undefined") document.addEventListener("pointerdown", e => {
  if (clicked < 2 && (e.target as Element | null)?.closest?.(".uk-hit,.av-eye,.fv-hit,.sv-hit,.tv-hit") && ++clicked >= 2) document.documentElement.classList.add("hits-known");
}, { capture: true, passive: true });
