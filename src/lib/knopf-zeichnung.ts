/** Technische Zeichnung (Schnitt) eines Drehknopfs. Läuft im Build und im Browser. */
export interface Knopf { d: number; h: number; bohrung: number; rippen: number }

const K = 3.6; // Pixel pro Millimeter
const CX = 170, BY = 206;
const f = (n: number) => n.toFixed(1);

const pfeil = (x: number, y: number, dir: 'l' | 'r' | 'u' | 'd') => {
  const a = 7, b = 2.6;
  const p = {
    l: [[x, y], [x + a, y - b], [x + a, y + b]],
    r: [[x, y], [x - a, y - b], [x - a, y + b]],
    u: [[x, y], [x - b, y + a], [x + b, y + a]],
    d: [[x, y], [x - b, y - a], [x + b, y - a]],
  }[dir];
  return `<path class="arr" d="M${p.map(([px, py]) => `${f(px)} ${f(py)}`).join('L')}Z"/>`;
};

const text = (x: number, y: number, s: string, rot = false, anchor = 'middle') => {
  const w = s.length * 7 + 8;
  const bg = rot
    ? `<rect class="bg" x="${f(x - 8)}" y="${f(y - w / 2)}" width="14" height="${f(w)}"/>`
    : `<rect class="bg" x="${f(anchor === 'middle' ? x - w / 2 : x - 4)}" y="${f(y - 10)}" width="${f(w)}" height="14"/>`;
  const t = rot
    ? `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" transform="rotate(-90 ${f(x)} ${f(y)})" dy="4">${s}</text>`
    : `<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}">${s}</text>`;
  return bg + t;
};

export function zeichnung({ d, h, bohrung }: Knopf) {
  const r = (d / 2) * K, rf = r * 1.1, H = h * K, hf = 0.14 * H, hb = 0.78 * H, rt = r * (1 - 0.16 * 1.3);
  const rb = (bohrung / 2) * K;
  const top = BY - H;
  const body = [
    `M${f(CX - rf)} ${BY}`, `H${f(CX + rf)}`, `V${f(BY - hf)}`, `H${f(CX + r)}`, `V${f(BY - 0.84 * H)}`,
    `L${f(CX + rt)} ${f(top)}`, `H${f(CX - rt)}`, `L${f(CX - r)} ${f(BY - 0.84 * H)}`, `V${f(BY - hf)}`, `H${f(CX - rf)}`, 'Z',
  ].join('');
  const bore = `M${f(CX - rb)} ${BY}V${f(BY - hb)}H${f(CX + rb)}V${BY}Z`;
  const axis = `M${CX} ${BY + 14}V${f(top - 14)}`;

  // Durchmesser oben
  const yD = top - 20;
  let dims = `<path d="M${f(CX - r)} ${f(BY - 0.84 * H - 3)}V${f(yD - 5)}M${f(CX + r)} ${f(BY - 0.84 * H - 3)}V${f(yD - 5)}"/>`;
  dims += `<line x1="${f(CX - r)}" y1="${f(yD)}" x2="${f(CX + r)}" y2="${f(yD)}"/>` + pfeil(CX - r, yD, 'l') + pfeil(CX + r, yD, 'r');
  dims += text(CX, yD - 5, `Ø ${d}`);
  // Höhe rechts
  const xH = CX + rf + 26;
  dims += `<path d="M${f(CX + rf + 4)} ${BY}H${f(xH + 5)}M${f(CX + rt + 4)} ${f(top)}H${f(xH + 5)}"/>`;
  dims += `<line x1="${f(xH)}" y1="${BY}" x2="${f(xH)}" y2="${f(top)}"/>` + pfeil(xH, BY, 'd') + pfeil(xH, top, 'u');
  dims += text(xH + 12, BY - H / 2, `${h}`, true);
  // Bohrung unten
  const yB = BY + 22;
  dims += `<path d="M${f(CX - rb)} ${BY + 3}V${f(yB + 5)}M${f(CX + rb)} ${BY + 3}V${f(yB + 5)}"/>`;
  dims += `<line x1="${f(CX - rb - 20)}" y1="${f(yB)}" x2="${f(CX + rb + 20)}" y2="${f(yB)}"/>` + pfeil(CX - rb, yB, 'r') + pfeil(CX + rb, yB, 'l');
  dims += text(CX + rb + 26, yB + 4, `Ø ${bohrung}`, false, 'start');
  return { body, bore, axis, dims };
}

export const START: Knopf = { d: 40, h: 22, bohrung: 6, rippen: 24 };
