// modelo.ts — el mecanismo dibujado como geometría 2D en SVG.
// Puerto del modelo del prototipo: mismas piezas, mismas proporciones, mismo
// sombreado de cuatro tonos. Todo se calcula desde cero en cada fotograma.

export type V3 = [number, number, number];
export type Camara = {az: number; el: number; z: number; c: V3};
export type Armado = {dial: number; front: number; pend: number; train: number};
export type Resaltado = 'dial' | 'train' | 'pend' | 'esc' | null;

const D = Math.PI / 180;
const SC = 1.35;

const PAL: Record<string, V3> = {
  brass: [198, 162, 84],
  brassD: [150, 118, 60],
  steel: [170, 178, 190],
  cream: [238, 230, 206],
  ink: [28, 28, 32],
  plateF: [150, 108, 58],
  plateB: [122, 88, 48],
};

const Y: V3 = [0, 1, 0];
const AX3: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const CORNERS: [number, number][] = [[-88, -118], [88, -118], [88, 118], [-88, 118]];
const LAYER: [number, number][] = [[0, 6], [12, 18], [24, 30]];

type Engranaje = {x: number; z: number; T: number; Rp: number; L: number};
const GEARS: Record<'E' | 'A' | 'a' | 'B' | 'b' | 'C', Engranaje> = {
  E: {x: -40.6, z: 25.3, T: 30, Rp: 21.9, L: 0},
  A: {x: 16.4, z: -7.6, T: 60, Rp: 43.9, L: 0},
  a: {x: 16.4, z: -7.6, T: 10, Rp: 7.3, L: 1},
  B: {x: -9.2, z: -51.9, T: 60, Rp: 43.9, L: 1},
  b: {x: -9.2, z: -51.9, T: 12, Rp: 8.8, L: 2},
  C: {x: 0, z: 0, T: 60, Rp: 43.9, L: 2},
};

const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];

const LIGHT = norm([-0.45, 0.6, 0.66]);

/** Devuelve todas las caras visibles del reloj ya ordenadas para pintar. */
export function dibujo(
  cam: Camara,
  ex: Armado,
  hl: Resaltado,
  escGrados: number,
  pendulo: number,
): string {
  const polys: [number, string][] = [];

  let R: V3 = [1, 0, 0];
  let U: V3 = [0, 1, 0];
  let V: V3 = [0, 0, 1];
  let CEN: V3 = [0, 0, 0];
  let ZM = 1;
  let HI = false;

  const setView = (az: number, el: number) => {
    const sa = Math.sin(az), ca = Math.cos(az), se = Math.sin(el), ce = Math.cos(el);
    R = [ca, 0, -sa];
    U = [-sa * se, ce, -ca * se];
    V = [sa * ce, se, ca * ce];
  };

  const proj = (p: V3): [number, number, number] => {
    const q = sub(p, CEN);
    return [320 + ZM * SC * dot(q, R), 250 - ZM * SC * dot(q, U), dot(q, V)];
  };

  const shade = (c: V3, k: number, hi: boolean) => {
    const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k + (hi ? 40 : 0))));
    return `rgb(${f(c[0])},${f(c[1])},${f(c[2])})`;
  };

  const face = (pts: V3[], n: V3, col: V3) => {
    if (dot(n, V) <= 0) return;
    const m = pts.length;
    let cx = 0, cy = 0, cz = 0;
    for (const p of pts) { cx += p[0]; cy += p[1]; cz += p[2]; }
    const k = 0.42 + 0.58 * Math.max(0, dot(n, LIGHT));
    let s = '';
    for (const p of pts) {
      const q = proj(p);
      s += q[0].toFixed(1) + ',' + q[1].toFixed(1) + ' ';
    }
    const centro: V3 = [cx / m, cy / m, cz / m];
    polys.push([dot(sub(centro, CEN), V), `<polygon points="${s.trim()}" fill="${shade(col, k, HI)}"/>`]);
  };

  // Caja orientada: centro, tres ejes unitarios y semilongitudes.
  const box = (c: V3, ax: V3[], h: V3, col: V3) => {
    for (let k = 0; k < 3; k++) {
      const i = (k + 1) % 3, j = (k + 2) % 3;
      for (const s of [-1, 1]) {
        const fc = add(c, mul(ax[k], s * h[k]));
        const pts = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as [number, number][]).map(([a, b]) =>
          add(fc, add(mul(ax[i], a * h[i]), mul(ax[j], b * h[j]))),
        );
        face(pts, mul(ax[k], s), col);
      }
    }
  };

  // Cilindro con eje vertical (Y).
  const cylY = (cx: number, cz: number, r: number, y0: number, y1: number, col: V3, N = 24) => {
    const ring: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * 2 * Math.PI;
      ring.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
    face(ring.map(([x, z]): V3 => [x, y1, z]), [0, 1, 0], col);
    face(ring.map(([x, z]): V3 => [x, y0, z]), [0, -1, 0], col);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const [ax, az] = ring[i], [bx, bz] = ring[j];
      const n = norm([(ax + bx) / 2 - cx, 0, (az + bz) / 2 - cz]);
      face([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], n, col);
    }
  };

  // Varilla entre dos puntos, con sección w × h.
  const beam = (a: V3, b: V3, w: number, h: number, col: V3) => {
    const d = sub(b, a);
    const L = Math.hypot(d[0], d[1], d[2]);
    const ax1 = mul(d, 1 / L);
    let ax2 = cross(ax1, Y);
    const l2 = Math.hypot(ax2[0], ax2[1], ax2[2]);
    ax2 = l2 < 1e-6 ? [1, 0, 0] : mul(ax2, 1 / l2);
    const ax3 = cross(ax1, ax2);
    box(mul(add(a, b), 0.5), [ax1, ax2, ax3], [L / 2, w / 2, h / 2], col);
  };

  // Rueda dentada en plano XZ, entre y0 e y1.
  const gear = (g: Engranaje, ph: number, y0: number, y1: number, col: V3) => {
    const T = g.T, p = 2 * Math.PI / T, Ro = g.Rp + 2.3, Rr = g.Rp - 2.3;
    const P: [number, number][] = [];
    for (let k = 0; k < T; k++) {
      const b = ph + k * p;
      P.push([g.x + Rr * Math.sin(b - 0.5 * p), g.z + Rr * Math.cos(b - 0.5 * p)]);
      P.push([g.x + Ro * Math.sin(b - 0.22 * p), g.z + Ro * Math.cos(b - 0.22 * p)]);
      P.push([g.x + Ro * Math.sin(b + 0.22 * p), g.z + Ro * Math.cos(b + 0.22 * p)]);
    }
    const N = P.length;
    face(P.map(([x, z]): V3 => [x, y1, z]), [0, 1, 0], col);
    face(P.map(([x, z]): V3 => [x, y0, z]), [0, -1, 0], col);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const [ax, az] = P[i], [bx, bz] = P[j];
      const n = norm([(ax + bx) / 2 - g.x, 0, (az + bz) / 2 - g.z]);
      face([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], n, col);
    }
  };

  setView(cam.az, cam.el);
  ZM = cam.z;
  CEN = cam.c;

  const d = 120 * ex.dial;
  const fo = 60 * ex.front;
  const yT = 25 * ex.train;
  const po = -70 * ex.pend;
  const th = escGrados;

  HI = hl === 'back';
  box([0, -11, 0], AX3, [100, 3, 130], PAL.plateB);
  for (const [x, z] of CORNERS) cylY(x, z, 5.5, -8, 36 + fo, PAL.brassD, 16);

  HI = hl === 'front';
  box([0, 39 + fo, 0], AX3, [100, 3, 130], PAL.plateF);
  for (const [x, z] of CORNERS) cylY(x, z, 3.2, 42 + fo, 43.4 + fo, PAL.steel, 12);

  HI = hl === 'dial';
  cylY(0, 0, 98, 52 + d, 56 + d, PAL.cream, 64);
  for (let i = 0; i < 60; i++) {
    const a = i * 6 * D, maj = i % 5 === 0;
    const r = maj ? 84 : 87.5, len = maj ? 4.6 : 2.2, w = maj ? 0.9 : 0.5;
    const rad: V3 = [Math.sin(a), 0, Math.cos(a)];
    const tan: V3 = [Math.cos(a), 0, -Math.sin(a)];
    box([r * rad[0], 56.45 + d, r * rad[2]], [rad, Y, tan], [len, 0.4, w], PAL.ink);
  }
  cylY(0, 0, 4.5, 56 + d, 62 + d, PAL.steel, 20);
  const pm = th / 60 * D, ph = pm / 12;
  const dm: V3 = [Math.sin(pm), 0, Math.cos(pm)];
  const tm: V3 = [Math.cos(pm), 0, -Math.sin(pm)];
  box(add([0, 59.6 + d, 0], mul(dm, 42)), [dm, Y, tm], [42, 1, 1.6], PAL.ink);
  const dh: V3 = [Math.sin(ph), 0, Math.cos(ph)];
  const th2: V3 = [Math.cos(ph), 0, -Math.sin(ph)];
  box(add([0, 57.8 + d, 0], mul(dh, 28)), [dh, Y, th2], [28, 1, 2.4], PAL.ink);

  // Tren de engranajes: 60 a 1 desde el escape hasta el minutero.
  const rot: Record<string, number> = {
    E: th * D,
    A: -th * D / 2,
    a: -th * D / 2,
    B: th * D / 12,
    b: th * D / 12,
    C: -th * D / 60,
  };
  for (const key of ['A', 'a', 'B', 'b', 'C', 'E'] as const) {
    const g = GEARS[key];
    const [y0, y1] = LAYER[g.L].map((v) => v + yT);
    HI = hl === (key === 'E' ? 'esc' : 'train');
    gear(g, rot[key], y0, y1, key === 'E' || key === 'C' ? PAL.brass : PAL.brassD);
  }
  HI = hl === 'train';
  cylY(GEARS.A.x, GEARS.A.z, 2.6, -8, 20 + yT, PAL.steel, 12);
  cylY(GEARS.B.x, GEARS.B.z, 2.6, 10 + yT, 32 + yT, PAL.steel, 12);
  cylY(GEARS.C.x, GEARS.C.z, 2.6, 22 + yT, 56 + d, PAL.steel, 12);
  HI = hl === 'esc';
  cylY(GEARS.E.x, GEARS.E.z, 2.6, -8, 8 + yT, PAL.steel, 12);

  // Escape y péndulo.
  const al = 3 * D * pendulo;
  const thP = 4.5 * D * pendulo;
  const Sp: V3 = [-40.6, -22 + po, -40];
  const sn = Math.sin(thP), cs = Math.cos(thP);
  const bob: V3 = [Sp[0] + 120 * sn, -22 + po, Sp[2] - 120 * cs];
  const rodP: V3 = [Sp[0] + 22 * sn, -22 + po, Sp[2] - 22 * cs];
  const A0: V3 = [-40.6, 3 + po, -8.7];
  const arm: V3 = [-40.6 + 9.6 * Math.sin(al), 3 + po, -8.7 + 9.6 * Math.cos(al)];
  HI = hl === 'esc';
  cylY(-40.6, -8.7, 2.6, -4 + po, 9 + po, PAL.steel, 16);
  beam(A0, arm, 2.2, 3, PAL.steel);
  box(arm, AX3, [2.6, 2.6, 1.4], PAL.brass);
  HI = hl === 'pend';
  beam(Sp, bob, 2.4, 2.4, PAL.steel);
  beam(A0, rodP, 2.2, 2.2, PAL.steel);
  cylY(bob[0], bob[2], 16, bob[1] - 6, bob[1] + 6, PAL.brass, 28);

  polys.sort((a, b) => a[0] - b[0]);
  return polys.map((p) => p[1]).join('');
}
