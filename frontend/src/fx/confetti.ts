// A one-off confetti burst on a short-lived PixiJS canvas (loaded on demand, destroyed when the pieces are gone).
const COLORS = [0x2a62c9, 0xe8a320, 0x3a9a52, 0xd64545, 0x7a5cc8];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export interface BurstOptions { x: number; y: number; n?: number; gravity?: number }

/** Starts a burst; the returned function stops it early and frees the canvas. */
export function burst({ x, y, n = 60, gravity = 600 }: BurstOptions): () => void {
  let stop = () => {};
  let cancelled = false;
  void (async () => {
    const { Application, Sprite, Texture } = await import("pixi.js");
    if (cancelled) return;
    const app = new Application();
    await app.init({ backgroundAlpha: 0, resizeTo: window, resolution: Math.min(devicePixelRatio, 1.25), autoDensity: true, antialias: false, autoStart: false });
    if (cancelled) { app.destroy(true, { children: true }); return; }
    Object.assign(app.canvas.style, { position: "fixed", inset: "0", zIndex: "900", pointerEvents: "none" });
    document.body.append(app.canvas);
    const pieces = Array.from({ length: n }, () => {
      const s = new Sprite(Texture.WHITE), a = -Math.PI / 2 + rand(-1, 1), v = rand(250, 600);
      s.tint = COLORS[Math.floor(Math.random() * COLORS.length)];
      s.width = rand(6, 9); s.height = rand(6, 9); s.anchor.set(0.5); s.position.set(x, y);
      app.stage.addChild(s);
      return { s, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spin: rand(-6, 6), life: rand(1.4, 2.2), age: 0 };
    });
    const tick = () => {
      const dt = Math.min(app.ticker.deltaMS / 1000, 0.05);
      let alive = 0;
      for (const p of pieces) {
        p.age += dt;
        p.vx *= 1 - 0.6 * dt; p.vy = p.vy * (1 - 0.6 * dt) + gravity * dt;
        p.s.x += p.vx * dt; p.s.y += p.vy * dt; p.s.rotation += p.spin * dt;
        p.s.alpha = Math.max(0, 1 - Math.max(0, p.age / p.life - 0.6) / 0.4);
        if (p.age < p.life) alive++;
      }
      if (!alive) stop();
    };
    stop = () => {
      app.ticker.remove(tick);
      app.destroy({ removeView: true }, { children: true });
      stop = () => {};
    };
    app.ticker.add(tick);
    app.start();
  })();
  return () => { cancelled = true; stop(); };
}
