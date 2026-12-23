/** Druckraum: Teil in zwei flachen Ansichten, bei Übermaß in Stücke geteilt. */
const root = document.querySelector<HTMLElement>('[data-raum]');
if (root) {
  const raum = JSON.parse(root.dataset.raum!) as number[], S = 240 / Math.max(...raum);
  const felder = [...root.querySelectorAll<HTMLInputElement>('[data-d]')];
  const urteil = root.querySelector<HTMLElement>('[data-verdict]')!;
  const rang = [0, 1, 2].sort((a, b) => raum[b] - raum[a]);
  const NS = 'http://www.w3.org/2000/svg';
  // Rechtecke wiederverwenden, damit die Maße weich ineinander übergehen
  const male = (g: Element, sx: number, sy: number, nx: number, ny: number, vonUnten: boolean) => {
    const n = Math.min(nx, 12) * Math.min(ny, 12);
    // Passt es nicht, rückt die Zeichnung weg, bis alle Stücke im Bild sind
    const k = Math.min(1, 236 / (nx * sx * S + (nx - 1) * 6), 236 / (ny * sy * S + (ny - 1) * 6));
    const w = sx * S * k, h = sy * S * k, W = nx * w + (nx - 1) * 6 * k, H = ny * h + (ny - 1) * 6 * k;
    while (g.children.length > n) g.lastChild!.remove();
    while (g.children.length < n) { const r = document.createElementNS(NS, 'rect'); r.setAttribute('class', 't'); r.setAttribute('rx', '4'); g.append(r); }
    [...g.children].forEach((r, i) => {
      const c = i % Math.min(nx, 12), z = Math.floor(i / Math.min(nx, 12));
      const st = (r as SVGRectElement).style;
      st.setProperty('x', `${-W / 2 + c * (w + 6 * k)}px`);
      st.setProperty('y', `${vonUnten ? 120 - h - z * (h + 6 * k) : -H / 2 + z * (h + 6 * k)}px`);
      st.setProperty('width', `${Math.max(1, w)}px`); st.setProperty('height', `${Math.max(1, h)}px`);
    });
  };
  const oben = root.querySelector('[data-oben]')!, seite = root.querySelector('[data-seite]')!;
  const zeichne = () => {
    // Längste Seite des Teils an die längste Seite des Druckraums legen
    const d = felder.map((i) => Math.max(1, Math.min(2000, +i.value || 1))).sort((a, b) => b - a), m = [0, 0, 0];
    rang.forEach((achse, i) => (m[achse] = d[i]));
    const n = m.map((v, i) => Math.ceil(v / raum[i])), s = m.map((v, i) => v / n[i]), anzahl = n[0] * n[1] * n[2];
    male(oben, s[0], s[1], n[0], n[1], false);
    male(seite, s[0], s[2], n[0], n[2], true);
    urteil.textContent = anzahl === 1 ? 'Passt in einem Stück.' : `Zu groß für ein Stück. Es werden etwa ${anzahl} Teile, die ich verbinde.`;
    urteil.classList.toggle('split', anzahl > 1);
  };
  felder.forEach((i) => i.addEventListener('input', zeichne));
  zeichne();
}
