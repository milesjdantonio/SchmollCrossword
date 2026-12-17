// The squirrel world's leaf and squirrel drawings, used by its background (SquirrelScene), its board and the scene worker.
const TAU = Math.PI * 2;

    // A maple leaf (pointy = true) or a plain oval leaf, centred on 0,0 with radius s
export function leafPath(g: CanvasRenderingContext2D, s: number, pointy: boolean) {
        g.beginPath();
        if (!pointy) {
            g.moveTo(-s, 0);
            g.quadraticCurveTo(-s * 0.1, -s * 0.62, s, 0);
            g.quadraticCurveTo(-s * 0.1, s * 0.62, -s, 0);
            return;
        }
        for (let i = 0; i < 10; i++) {                       // five points, like a maple leaf
            const a = -Math.PI / 2 + i * TAU / 10, rr = i % 2 ? s * 0.45 : s;
            if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        g.closePath();
    }

    // A squirrel in profile (facing right), drawn at scale s with its feet at 0,0. pose: 0..1 run cycle, tail sway
export function drawSquirrel(g: CanvasRenderingContext2D, x: number, y: number, s: number, dir, run, tailSway, acorn) {
        g.save();
        g.translate(x, y);
        g.scale(dir * s, s);
        const stretch = Math.sin(run * TAU);
        // tail: a big fluffy S-curve
        g.save();
        g.translate(-10, -12);
        g.rotate(-0.2 + tailSway * 0.25 - stretch * 0.08);
        const tg = g.createLinearGradient(-20, -40, 0, 0);
        tg.addColorStop(0, "#e39a5b");
        tg.addColorStop(1, "#b45b25");
        g.fillStyle = tg;
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(-22, -4, -26, -30, -12, -40);
        g.bezierCurveTo(-2, -48, 10, -40, 4, -32);
        g.bezierCurveTo(-8, -34, -12, -20, -2, -10);
        g.closePath();
        g.fill();
        g.strokeStyle = "rgba(255,225,190,.5)";
        g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(-6, -6); g.quadraticCurveTo(-18, -18, -12, -34); g.stroke();
        g.restore();
        // back legs and body
        g.fillStyle = "#b9622a";
        g.beginPath(); g.ellipse(-4, -6 - Math.max(0, stretch) * 2, 9, 7, 0, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(2, -10, 13 + stretch * 2, 8, -0.15, 0, TAU); g.fill();
        g.fillStyle = "#f3d9b5";
        g.beginPath(); g.ellipse(7, -7, 6, 4.5, -0.3, 0, TAU); g.fill();
        // front legs
        g.strokeStyle = "#8f4a1f";
        g.lineWidth = 2.6;
        g.lineCap = "round";
        g.beginPath(); g.moveTo(9, -6); g.lineTo(12 + stretch * 4, 0); g.stroke();
        g.beginPath(); g.moveTo(-6, -2); g.lineTo(-9 - stretch * 4, 0); g.stroke();
        // head, ear, eye and nose
        g.fillStyle = "#c46a2d";
        g.beginPath(); g.ellipse(14, -17, 7.5, 6.5, 0.2, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(10, -21); g.lineTo(11, -29); g.lineTo(15, -22); g.fill();
        g.fillStyle = "#1e120a";
        g.beginPath(); g.arc(16, -18.5, 1.5, 0, TAU); g.fill();
        g.beginPath(); g.arc(21.2, -15.5, 1.2, 0, TAU); g.fill();
        if (acorn) {
            g.fillStyle = "#b07a3a";
            g.beginPath(); g.ellipse(22, -9, 3.2, 4, 0, 0, TAU); g.fill();
            g.fillStyle = "#6b4220";
            g.beginPath(); g.ellipse(22, -12, 3.8, 2.2, 0, Math.PI, TAU); g.closePath(); g.fill();
        }
        g.restore();
    }
