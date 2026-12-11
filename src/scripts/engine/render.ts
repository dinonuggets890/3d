/**
 * Zeichnet Schichtmodelle orthografisch auf ein Canvas.
 * Ansicht von schräg oben, daher reicht Malen von unten nach oben für die Verdeckung.
 */
import type { Model, Ring } from './models';

export type Mode = 'layers' | 'points' | 'wire';
export interface View { yaw: number; pitch: number; zoom: number }
export interface Mat { base: string; speckle?: boolean; gloss?: number }
export interface DrawOpts {
  mode: Mode;
  progress: number; // 0..1, Druckfortschritt
  alpha?: number;
  sweep?: number; // Scanfortschritt 0..1
  infill?: boolean;
  nozzle?: boolean;
  plate?: boolean;
  slicer?: boolean; // Schichten nach Höhe einfärben
  mat: Mat;
  ink: string; // Linienfarbe für Punkte und Draht
  accent: string;
  crack?: boolean; // Original mit Bruchstelle
}

type RGB = [number, number, number];
const hex = (h: string): RGB => {
  const m = h.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/);
  if (m) return [+m[1], +m[2], +m[3]];
  const n = parseInt(h.replace('#', '').slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (c: RGB, t: RGB, k: number): RGB => [c[0] + (t[0] - c[0]) * k, c[1] + (t[1] - c[1]) * k, c[2] + (t[2] - c[2]) * k];
const rgb = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const shade = (c: RGB, k: number) => (k < 0 ? mix(c, [0, 0, 0], -k) : mix(c, [255, 255, 255], k));

export class Renderer {
  ctx: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  dpr = 1;
  private speckle: CanvasPattern | null = null;

  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: true })!;
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  clear() {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, this.w, this.h);
  }

  private pattern(): CanvasPattern | null {
    if (this.speckle) return this.speckle;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(255,255,255,${0.05 + rnd() * 0.12})`;
      const a = rnd() * Math.PI;
      g.save();
      g.translate(rnd() * 64, rnd() * 64);
      g.rotate(a);
      g.fillRect(0, 0, 1 + rnd() * 3, 0.7);
      g.restore();
    }
    this.speckle = this.ctx.createPattern(c, 'repeat');
    return this.speckle;
  }

  draw(m: Model, v: View, o: DrawOpts) {
    const { ctx } = this;
    const cy0 = Math.cos(v.yaw), sy0 = Math.sin(v.yaw);
    const cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
    // Feste Hülle (fit), damit parametrische Modelle beim Ändern wachsen und schrumpfen
    const fr = m.fit?.r ?? m.r, fh = m.fit?.h ?? m.h;
    const fitW = this.w / (2 * fr * 1.3);
    const fitH = this.h / (fh * cp + 2 * fr * sp * 1.25);
    const s = Math.min(fitW, fitH) * 0.86 * v.zoom;
    const cx = this.w / 2;
    const cy = this.h / 2 + (fh * cp * s) / 2;
    const N = m.layers.length;
    const dz = m.h / N;
    const lift = dz * cp * s;
    const alpha = o.alpha ?? 1;
    ctx.globalAlpha = alpha;

    // Projektion je Ring einmal pro Bild (extrudierte Modelle teilen Ringe)
    const cache = new Map<Ring, Float32Array>();
    const proj = (r: Ring) => {
      let out = cache.get(r);
      if (out) return out;
      const p = r.p;
      out = new Float32Array(p.length);
      for (let i = 0; i < p.length; i += 2) {
        const x = p[i], y = p[i + 1];
        out[i] = cx + (x * cy0 - y * sy0) * s;
        out[i + 1] = cy + (x * sy0 + y * cy0) * sp * s;
      }
      cache.set(r, out);
      return out;
    };
    const path = (rings: Ring[], z: number) => {
      const P = new Path2D();
      const off = -z * cp * s;
      for (const r of rings) {
        const q = proj(r);
        P.moveTo(q[0], q[1] + off);
        for (let i = 2; i < q.length; i += 2) P.lineTo(q[i], q[i + 1] + off);
        P.closePath();
      }
      return P;
    };

    // Druckbett
    if (o.plate) {
      const R = fr * 1.45;
      const corners: [number, number][] = [[-R, -R], [R, -R], [R, R], [-R, R]];
      const pts = corners.map(([x, y]) => [cx + (x * cy0 - y * sy0) * s, cy + (x * sy0 + y * cy0) * sp * s]);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = rgb(hex(o.ink), 0.06);
      ctx.fill();
      ctx.strokeStyle = rgb(hex(o.ink), 0.16);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      for (let k = 1; k < 8; k++) {
        const t = -R + (2 * R * k) / 8;
        for (const [a, b] of [[[t, -R], [t, R]], [[-R, t], [R, t]]] as [number, number][][]) {
          ctx.moveTo(cx + (a[0] * cy0 - a[1] * sy0) * s, cy + (a[0] * sy0 + a[1] * cy0) * sp * s);
          ctx.lineTo(cx + (b[0] * cy0 - b[1] * sy0) * s, cy + (b[0] * sy0 + b[1] * cy0) * sp * s);
        }
      }
      ctx.strokeStyle = rgb(hex(o.ink), 0.07);
      ctx.stroke();
    }

    const base = hex(o.mat.base);
    const ink = hex(o.ink);
    const acc = hex(o.accent);

    if (o.mode === 'layers') {
      const done = Math.min(N, Math.floor(o.progress * N + 1e-6));
      const frac = o.progress * N - done;
      const g = ctx.createLinearGradient(cx - m.r * s, 0, cx + m.r * s, 0);
      const gl = o.mat.gloss ?? 0.15;
      g.addColorStop(0, rgb(shade(base, -0.42)));
      g.addColorStop(0.3, rgb(shade(base, -0.12)));
      g.addColorStop(0.58, rgb(shade(base, gl * 0.5)));
      g.addColorStop(0.7, rgb(shade(base, -0.05)));
      g.addColorStop(1, rgb(shade(base, -0.38)));
      const top = rgb(shade(base, 0.16));
      const line = rgb(shade(base, -0.5), 0.55);
      const pat = o.mat.speckle ? this.pattern() : null;
      for (let i = 0; i < done; i++) {
        const L = m.layers[i];
        const P = path(L.rings, L.z);
        let side: string | CanvasGradient = g;
        if (o.slicer) {
          const k = i / N;
          side = `hsl(${200 - k * 170} 70% ${44 + (i % 2) * 6}%)`;
        }
        ctx.fillStyle = side;
        ctx.fill(P);
        if (o.crack && i > N * 0.45 && i < N * 0.6) {
          ctx.save();
          ctx.clip(P);
          ctx.fillStyle = 'rgba(0,0,0,.55)';
          const xx = cx + Math.sin(i * 1.7) * 4;
          ctx.fillRect(xx - 1.6, 0, 3.2, this.h);
          ctx.restore();
        }
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = line;
        ctx.stroke(P);
        ctx.save();
        ctx.translate(0, -lift);
        ctx.fillStyle = o.slicer ? `hsl(${200 - (i / N) * 170} 75% 62%)` : top;
        ctx.fill(P);
        if (pat && !o.slicer) {
          ctx.fillStyle = pat;
          ctx.fill(P);
        }
        if (i === done - 1 && o.infill && done < N) this.infill(P, i, s, ink);
        ctx.restore();
      }
      // Aktuelle Schicht: Kontur wird gezogen
      if (done < N && o.progress > 0) {
        const L = m.layers[done];
        const r = L.rings[0];
        const q = proj(r);
        const n = q.length / 2;
        const upto = Math.max(1, Math.floor(frac * n));
        const off = -(L.z + dz) * cp * s;
        ctx.beginPath();
        ctx.moveTo(q[0], q[1] + off);
        for (let i = 1; i <= upto && i < n; i++) ctx.lineTo(q[2 * i], q[2 * i + 1] + off);
        ctx.strokeStyle = rgb(acc);
        ctx.lineWidth = 2.4;
        ctx.shadowColor = rgb(acc, 0.9);
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;
        if (o.nozzle) {
          const k = Math.min(upto, n - 1);
          this.nozzle(q[2 * k], q[2 * k + 1] + off, acc);
        }
      } else if (o.nozzle && o.progress >= 1) {
        // Düse parkt rechts oben
        this.nozzle(cx + m.r * s * 1.25, cy - (m.h * cp * s) - 18, acc, 0.6);
      }
    } else if (o.mode === 'points') {
      const sweep = o.sweep ?? 1;
      const front: number[] = [];
      const back: number[] = [];
      const hot: number[] = [];
      const stepL = Math.max(1, Math.round(N / 40));
      for (let i = 0; i < N; i += stepL) {
        const L = m.layers[i];
        const z = L.z + dz;
        for (const r of L.rings) {
          const p = r.p;
          const q = proj(r);
          const n = p.length / 2;
          const stepP = Math.max(1, Math.round(n / 64));
          for (let j = 0; j < n; j += stepP) {
            const x = p[2 * j], y = p[2 * j + 1];
            const ang = (Math.atan2(y, x) / (Math.PI * 2) + 1) % 1;
            if (ang > sweep) continue;
            const j2 = (j + 1) % n;
            const ex = p[2 * j2] - x, ey = p[2 * j2 + 1] - y;
            const nx = ey, ny = -ex; // Normale nach außen
            const facing = nx * sy0 + ny * cy0 > 0;
            const X = q[2 * j] + Math.sin(i * 12.9898 + j * 78.233) * 0.6;
            const Y = q[2 * j + 1] - z * cp * s;
            if (sweep < 1 && sweep - ang < 0.035) hot.push(X, Y);
            else (facing ? front : back).push(X, Y);
          }
        }
      }
      ctx.fillStyle = rgb(ink, 0.18);
      for (let i = 0; i < back.length; i += 2) ctx.fillRect(back[i] - 0.7, back[i + 1] - 0.7, 1.4, 1.4);
      ctx.fillStyle = rgb(mix(ink, acc, 0.15), 0.85);
      for (let i = 0; i < front.length; i += 2) ctx.fillRect(front[i] - 0.9, front[i + 1] - 0.9, 1.8, 1.8);
      ctx.fillStyle = rgb(acc);
      for (let i = 0; i < hot.length; i += 2) ctx.fillRect(hot[i] - 1.2, hot[i + 1] - 1.2, 2.4, 2.4);
      if (sweep < 1) {
        // Lichtebene des Scanners
        const a = sweep * Math.PI * 2;
        const R = m.r * 1.15;
        const x = Math.cos(a) * R, y = Math.sin(a) * R;
        const X = cx + (x * cy0 - y * sy0) * s;
        const Yb = cy + (x * sy0 + y * cy0) * sp * s;
        const grad = ctx.createLinearGradient(cx, 0, X, 0);
        grad.addColorStop(0, rgb(acc, 0.02));
        grad.addColorStop(1, rgb(acc, 0.22));
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(X, Yb);
        ctx.lineTo(X, Yb - m.h * cp * s * 1.08);
        ctx.lineTo(cx, cy - m.h * cp * s * 1.08);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }
    } else {
      // Drahtgitter wie im CAD
      const stepL = Math.max(1, Math.round(N / 18));
      ctx.lineWidth = 1;
      for (let i = 0; i <= N; i += stepL) {
        const L = m.layers[Math.min(i, N - 1)];
        const z = Math.min(i, N) * dz;
        for (const r of L.rings) {
          const p = r.p, q = proj(r);
          const n = p.length / 2;
          const off = -z * cp * s;
          ctx.beginPath();
          ctx.moveTo(q[0], q[1] + off);
          for (let j = 1; j <= n; j++) ctx.lineTo(q[(2 * j) % q.length], q[(2 * j + 1) % q.length] + off);
          ctx.strokeStyle = rgb(ink, 0.14);
          ctx.stroke();
          ctx.beginPath();
          let pen = false;
          for (let j = 0; j <= n; j++) {
            const a = j % n, b = (j + 1) % n;
            const nx = p[2 * b + 1] - p[2 * a + 1], ny = -(p[2 * b] - p[2 * a]);
            const f = nx * sy0 + ny * cy0 > 0;
            if (f) {
              if (!pen) ctx.moveTo(q[2 * a], q[2 * a + 1] + off);
              ctx.lineTo(q[2 * b], q[2 * b + 1] + off);
              pen = true;
            } else pen = false;
          }
          ctx.strokeStyle = rgb(mix(ink, acc, 0.35), 0.9);
          ctx.stroke();
        }
      }
      // Mantellinien
      const first = m.layers[0].rings[0].p.length;
      if (m.layers.every((l) => l.rings[0].p.length === first)) {
        const n = first / 2;
        const k = Math.max(1, Math.round(n / 16));
        ctx.beginPath();
        for (let j = 0; j < n; j += k) {
          for (let i = 0; i < N; i += Math.max(1, Math.round(N / 30))) {
            const q = proj(m.layers[i].rings[0]);
            const X = q[2 * j], Y = q[2 * j + 1] - (m.layers[i].z + dz) * cp * s;
            i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
          }
        }
        ctx.strokeStyle = rgb(mix(ink, acc, 0.35), 0.35);
        ctx.stroke();
      }
      // Achsenkreuz
      const ox = cx - fr * s * 1.35, oy = cy + fr * sp * s * 0.9;
      const axis = (x: number, y: number, z: number, c: string) => {
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + (x * cy0 - y * sy0) * 26, oy + (x * sy0 + y * cy0) * sp * 26 - z * cp * 26);
        ctx.strokeStyle = c;
        ctx.lineWidth = 2;
        ctx.stroke();
      };
      axis(1, 0, 0, '#E5533D');
      axis(0, 1, 0, '#3FA055');
      axis(0, 0, 1, '#3B82C4');
    }
    ctx.globalAlpha = 1;
  }

  private infill(P: Path2D, i: number, s: number, ink: [number, number, number]) {
    const { ctx } = this;
    ctx.save();
    ctx.clip(P);
    ctx.beginPath();
    const step = Math.max(5, s * 0.06);
    const dir = i % 2 ? 1 : -1;
    for (let x = -this.h; x < this.w + this.h; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x + dir * this.h, this.h);
    }
    ctx.strokeStyle = rgb(ink, 0.22);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  private nozzle(x: number, y: number, acc: RGB, a = 1) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha *= a;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 16);
    g.addColorStop(0, rgb(acc, 0.65));
    g.addColorStop(1, rgb(acc, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C9CDD1';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 9);
    ctx.lineTo(x + 4, y - 9);
    ctx.lineTo(x + 1.2, y - 1.5);
    ctx.lineTo(x - 1.2, y - 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6E7479';
    ctx.fillRect(x - 11, y - 26, 22, 17);
    ctx.fillStyle = rgb(acc);
    ctx.fillRect(x - 11, y - 12, 22, 3);
    ctx.fillStyle = '#3C4145';
    ctx.fillRect(x - 13, y - 44, 26, 18);
    ctx.restore();
  }
}
