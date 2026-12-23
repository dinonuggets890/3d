/**
 * 3D-Schaufenster: zeigt ein Teil als Druck, Punktwolke oder CAD-Modell, wechselt Teil, Ansicht und Material.
 * Genutzt für Leistungen, Materialbühne, Leistungsseiten und die Werkbank auf der Scan-Seite.
 * Steuerung über data-Attribute im Element: data-zeig-teil, data-zeig-ansicht, data-zeig-farbe.
 */
import { Color, Group, Vector3, type ShadowMaterial } from 'three';
import { still, onMotion, whenVisible } from '../motion';
import { buehne, Modell, punktwolke, linien, kanten, schattenflaeche, schein, ORANGE, klemme, misch, ziehe, stufe } from '../gl/kern';
import { teile, massKnopf, type Teil } from '../gl/teile';

type Ansicht = 'druck' | 'scan' | 'cad';
interface Lage { rx: number; ry: number; rz: number; s?: number; schwenk?: boolean }
const LAGE: Record<string, Lage> = {
  ersatzteil: { rx: -0.42, ry: 0.5, rz: 0.06, schwenk: true, s: 1.06 },
  scan: { rx: -0.98, ry: 0.1, rz: 0.5, s: 0.95 },
  cad: { rx: -0.98, ry: 0.12, rz: 0.5, s: 1.02 },
  serie: { rx: -0.8, ry: 0.1, rz: 0.4, s: 0.8 },
  vorrichtung: { rx: -0.94, ry: 0.1, rz: 0.55, s: 1.04 },
  mehrfarb: { rx: -0.86, ry: 0.1, rz: 0.4, s: 0.95 },
  zahnrad: { rx: -0.72, ry: 0.26, rz: 0, s: 1.02 },
  bruch: { rx: -0.72, ry: 0.26, rz: 0, s: 1.02 },
  form: { rx: -0.95, ry: 0.14, rz: 0.3, s: 1.12 },
};
export const ansichtFuer = (t: string): Ansicht => (t === 'scan' ? 'scan' : t === 'cad' ? 'cad' : 'druck');

interface Satz { m: Modell; g: Group; w: ReturnType<typeof punktwolke>; c: ReturnType<typeof linien> }
/** Kleine Zeitachse: Wert läuft in d Sekunden weich zum Ziel. */
class Lauf { v: number; private a = 0; private z = 0; private t = 1; private d = 1; private w = 0;
  constructor(v: number) { this.v = this.z = v; }
  zu(z: number, d = 1, w = 0) { this.a = this.v; this.z = z; this.d = Math.max(0.001, d); this.t = 0; this.w = w; }
  setz(v: number) { this.v = this.z = v; this.t = 1; }
  get ziel() { return this.z; }
  tick(dt: number) {
    if (this.w > 0) { this.w -= dt; return; }
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / this.d);
    const x = this.t, e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    this.v = misch(this.a, this.z, e);
  }
  get ruht() { return this.t >= 1; }
}

/** Ohne Grafikchip: vorbereitete Bilder in derselben Fläche, die Knöpfe schalten sie um. */
function nurBilder(root: HTMLElement, canvas: HTMLCanvasElement) {
  root.classList.add('ohne-gl');
  if (root.querySelector('.still')) return;
  let teil = root.dataset.teil!, ansicht = (root.dataset.ansicht as Ansicht) ?? ansichtFuer(teil);
  const zeige = () => {
    const t = teil === 'form' ? 'scan' : teil, a = teil === 'form' ? 'druck' : ansicht;
    const datei = a === 'druck' && ansichtFuer(t) !== 'druck' ? `${t}-druck` : t;
    const strich = !datei.endsWith('-druck') && ansichtFuer(t) !== 'druck' && root.dataset.grund === 'dunkel';
    canvas.style.cssText += `;opacity:1;background:url("${import.meta.env.BASE_URL.replace(/\/$/, '')}/stills/${datei}.webp") center/contain no-repeat;filter:${strich ? 'brightness(0) invert(.92)' : 'none'}`;
    root.querySelectorAll<HTMLElement>('[data-zeig-teil]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.zeigTeil === teil)));
    root.querySelectorAll<HTMLElement>('[data-zeig-ansicht]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.zeigAnsicht === ansicht)));
  };
  root.querySelectorAll<HTMLElement>('[data-zeig-teil]').forEach((el) => {
    const f = () => { teil = el.dataset.zeigTeil!; if (!root.dataset.ansicht) ansicht = ansichtFuer(teil); zeige(); };
    if (el.tagName === 'A') { el.addEventListener('pointerenter', f); el.addEventListener('focus', f); } else el.addEventListener('click', f);
  });
  root.querySelectorAll<HTMLElement>('[data-zeig-ansicht]').forEach((el) => el.addEventListener('click', () => { ansicht = el.dataset.zeigAnsicht as Ansicht; zeige(); }));
  root.addEventListener('zeig', (e) => { ({ teil, ansicht } = (e as CustomEvent<{ teil: string; ansicht: Ansicht }>).detail); zeige(); });
  zeige();
}

export default function show(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('canvas')!;
  const dunkel = root.dataset.grund === 'dunkel';
  let b: ReturnType<typeof buehne>;
  try { b = buehne(canvas, 24); } catch { return nurBilder(root, canvas); }
  const rig = new Group(), dreh = new Group();
  rig.add(dreh);
  b.scene.add(rig);
  const boden = schattenflaeche(0.2);
  boden.position.z = -0.012;
  rig.add(boden);
  const g1 = schein(ORANGE, 2.2), g2 = schein('#ffd9a0', 0.42);
  dreh.add(g1.m, g2.m);

  const satz = new Map<string, Satz>();
  const linienFarbe = dunkel ? '#dff7ec' : '#123a2e', punktFarbe = dunkel ? '#d9f2e6' : '#1c4a3a';
  const hole = (name: string, form?: Teil): Satz => {
    let s = satz.get(name);
    if (!s) {
      const t = form ?? teile[name]();
      const m = new Modell(t, farbe, { relief: 0.42, deckel: true });
      const w = punktwolke(m.geos, form ? 60 : innerWidth < 760 ? 12000 : 24000, punktFarbe), c = linien(kanten(t), linienFarbe, 1.3, b.aufloesung);
      const g = new Group();
      g.add(m.g, w.p, c.o);
      g.visible = false;
      dreh.add(g);
      s = { m, g, w, c };
      satz.set(name, s);
    }
    return s;
  };

  let farbe = root.dataset.farbe || '#FF4A0C';
  let akt: Satz;
  let name = root.dataset.teil || 'zahnrad', ansicht = (root.dataset.ansicht as Ansicht) || ansichtFuer(name);
  akt = name === 'form' ? hole('form', massKnopf(JSON.parse(root.dataset.form!))) : hole(name);
  const druck = new Lauf(0), sweep = new Lauf(0), punkteD = new Lauf(0), cad = new Lauf(0), weg = new Lauf(0);
  const zf = new Color(farbe), cf = new Color(farbe);
  let rauh = 0.46, lack = 0, faser = 0, nase = 0, winkel = 0, neig = 0, vw = 0, zieht = false, lx = 0, ly = 0, tx = 0, ty = 0, px = 0, py = 0;
  let fertigStart = false, raf = 0, sicht = false, letzte = 0, wartet = 0;
  const v = new Vector3();

  function zeige(a: Ansicht, frisch = false) {
    ansicht = a;
    const flott = still() ? 0.001 : 1;
    if (a === 'druck') {
      if (frisch || sweep.ziel > 0 || cad.ziel > 0) { sweep.setz(0); druck.setz(0); }
      druck.zu(1, 2.6 * flott); punkteD.zu(0, 1.4 * flott); cad.zu(0, 0.9 * flott, 1.2 * flott);
    } else if (a === 'scan') {
      if (frisch || druck.v < 1) druck.setz(frisch ? 0 : 1);
      if (sweep.v >= 1) sweep.setz(0);
      punkteD.setz(1); sweep.zu(1, 2.1 * flott); cad.zu(0, 0.7 * flott);
    } else {
      if (sweep.ziel < 1) { sweep.zu(1, 1.2 * flott); punkteD.setz(0); } else punkteD.zu(0.08, 1.4 * flott);
      cad.setz(0); cad.zu(1, 2 * flott, 0.1);
    }
    root.querySelectorAll('[data-zeig-ansicht]').forEach((x) => x.setAttribute('aria-pressed', String((x as HTMLElement).dataset.zeigAnsicht === a)));
    wecke();
  }
  /** Teil wechseln: altes Teil taucht weg, neues baut sich auf. */
  function wechsle(n: string, a: Ansicht, fertigTeil = false) {
    if (n === name && a === ansicht) return;
    root.querySelectorAll('[data-zeig-teil]').forEach((x) => x.setAttribute('aria-pressed', String((x as HTMLElement).dataset.zeigTeil === n)));
    if (n === name) return zeige(a);
    name = n;
    weg.zu(1, still() ? 0.001 : 0.3);
    clearTimeout(wartet);
    wartet = window.setTimeout(() => {
      akt.g.visible = false;
      akt = hole(n);
      akt.m.faerbe(cf);
      sweep.setz(a === 'druck' ? 0 : 1); punkteD.setz(0); cad.setz(0); druck.setz(0);
      weg.setz(-0.6); weg.zu(0, still() ? 0.001 : 0.9);
      if (a === 'scan') { sweep.setz(0); }
      zeige(a, true);
      if (fertigTeil) druck.setz(1);
    }, still() ? 0 : 280);
    wecke();
  }
  function faerbe(el: { dataset: DOMStringMap }) {
    farbe = el.dataset.zeigFarbe!;
    zf.set(farbe);
    rauh = +(el.dataset.rauh ?? 0.46); lack = +(el.dataset.lack ?? 0); faser = +(el.dataset.faser ?? 0);
    wecke();
  }

  function zeichne(jetzt: number, dt: number) {
    b.groesse(innerWidth < 760 ? 1.75 : 2);
    const ruhig = still(), l = LAGE[name] ?? LAGE.zahnrad;
    [druck, sweep, punkteD, cad, weg].forEach((x) => x.tick(dt));
    px = ziehe(px, ruhig ? 0 : tx, 4, dt); py = ziehe(py, ruhig ? 0 : ty, 4, dt);
    if (!zieht) { winkel += vw * dt; vw *= Math.exp(-2.4 * dt); neig = ziehe(neig, 0, 1.2, dt); if (!ruhig && !l.schwenk) winkel += dt * 0.16; }
    const pendel = l.schwenk && !ruhig ? Math.sin(jetzt / 2400) * 0.16 : 0;
    rig.rotation.set(l.rx + py * 0.09 + neig, l.ry + px * 0.14 + pendel + (l.schwenk ? winkel : 0), l.rz);
    dreh.rotation.z = l.schwenk ? 0 : winkel;
    const w = weg.v;
    dreh.scale.setScalar(w > 0 ? 1 - w * 0.35 : 1 + w * 0.12);
    dreh.position.z = w > 0 ? -w * 0.4 : 0;
    canvas.style.opacity = String(w > 0 ? 1 - w : 1);

    const { m, w: wo, c } = akt, r = m.teil.r;
    akt.g.visible = true;
    akt.g.position.set(0, 0, 0);
    if (faerbt()) { cf.lerp(zf, 1 - Math.exp(-6 * dt)); m.faerbe(cf); }
    for (const mat of m.mats) { mat.roughness = ziehe(mat.roughness, rauh, 6, dt); mat.clearcoat = ziehe(mat.clearcoat, lack, 6, dt); }
    m.u.uFaser.value = ziehe(m.u.uFaser.value, faser, 6, dt);

    const h = m.drucke(druck.v), sw = misch(r + 0.4, -r - 0.4, sweep.v);
    m.u.uSweep.value = sweep.v <= 0 ? 99 : sw; m.u.uLaser.value = 1;
    m.g.visible = m.g.visible && sweep.v < 1;
    if (sweep.v > 0) m.deckel.forEach((d) => (d.m.visible = false));
    wo.p.visible = sweep.v > 0 && punkteD.v > 0.01;
    wo.u.uSweep.value = sweep.v >= 1 ? -99 : sw; wo.u.uDeck.value = punkteD.v; wo.u.uZeit.value = ruhig ? 0 : jetzt / 1000;
    c.o.visible = cad.v > 0.001; c.u.uZug.value = cad.v; c.u.uDeck.value = Math.min(1, cad.v * 4);

    nase += dt * 0.55;
    const an = druck.v > 0.002 && druck.v < 0.995 && sweep.v <= 0 ? klemme(druck.v * 14) * stufe(1, 0.94, druck.v) : 0;
    m.duese(nase, v, h);
    m.u.uDuese.value.copy(v); m.u.uGlut.value = an;
    g1.m.position.copy(v); g2.m.position.copy(v); g1.u.uI.value = an * (dunkel ? 0.6 : 0.35); g2.u.uI.value = an;
    g1.m.visible = g2.m.visible = an > 0.01;
    const solide = sweep.v <= 0 ? klemme(druck.v * 3) : 1 - sweep.v;
    (boden.material as ShadowMaterial).opacity = (dunkel ? 0.42 : 0.2) * solide * (1 - Math.max(0, w));

    const hoch = m.hoehe / 2;
    const s = (r * 1.32) / (l.s ?? 1) / Math.min(1, b.w / b.h);
    b.cam.position.set(0, 0, s / Math.tan((b.cam.fov * Math.PI) / 360));
    wo.u.uPx.value = (b.h / 640) * 1.9 * Math.min(devicePixelRatio, 2) * (b.cam.position.z / 9) * Math.min(1, b.w / b.h + 0.2);
    // Drehpunkt auf die halbe Höhe legen
    v.set(0, 0, hoch).applyEuler(rig.rotation);
    rig.position.set(-v.x, -v.y, -v.z);
    b.r.render(b.scene, b.cam);
  }
  const faerbt = () => Math.abs(cf.r - zf.r) + Math.abs(cf.g - zf.g) + Math.abs(cf.b - zf.b) > 0.001;
  const lebt = () => !still() || zieht || Math.abs(vw) > 0.01 || faerbt() || [druck, sweep, punkteD, cad, weg].some((x) => !x.ruht);
  function takt(jetzt: number) {
    raf = 0;
    const dt = Math.min(0.05, (jetzt - letzte) / 1000 || 0.016);
    letzte = jetzt;
    b.tempo(dt); zeichne(jetzt, dt);
    root.classList.add('gl-an');
    if (sicht && lebt()) raf = requestAnimationFrame(takt);
  }
  function wecke() { if (!raf && sicht) { letzte = performance.now(); raf = requestAnimationFrame(takt); } }

  /* Bedienung */
  if (root.dataset.ziehen !== undefined) {
    canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', (e) => { zieht = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
    canvas.addEventListener('pointermove', (e) => {
      if (!zieht) return;
      const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
      winkel += dx * 0.009; vw = dx * 0.35; neig = klemme(neig + dy * 0.006, -0.5, 0.7); wecke();
    });
    const los = () => { zieht = false; canvas.style.cursor = 'grab'; };
    canvas.addEventListener('pointerup', los); canvas.addEventListener('pointercancel', los);
    canvas.addEventListener('keydown', (e) => {
      const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (k) { vw += k * 1.6; e.preventDefault(); wecke(); }
    });
  }
  if (matchMedia('(hover: hover)').matches)
    root.addEventListener('pointermove', (e) => { const q = root.getBoundingClientRect(); tx = ((e.clientX - q.left) / q.width) * 2 - 1; ty = ((e.clientY - q.top) / q.height) * 2 - 1; wecke(); }, { passive: true });
  root.querySelectorAll<HTMLElement>('[data-zeig-teil]').forEach((el) => {
    const f = () => wechsle(el.dataset.zeigTeil!, root.dataset.ansicht ? ansicht : ansichtFuer(el.dataset.zeigTeil!));
    if (el.tagName === 'A') { el.addEventListener('pointerenter', f); el.addEventListener('focus', f); } else el.addEventListener('click', f);
  });
  root.querySelectorAll<HTMLElement>('[data-zeig-ansicht]').forEach((el) => el.addEventListener('click', () => zeige(el.dataset.zeigAnsicht as Ansicht)));
  root.addEventListener('zeig:farbe', (e) => faerbe((e as CustomEvent<HTMLElement>).detail));
  root.addEventListener('zeig', (e) => {
    const d = (e as CustomEvent<{ teil: string; ansicht: Ansicht; farbe: string; fertig?: boolean }>).detail;
    faerbe({ dataset: { zeigFarbe: d.farbe } });
    wechsle(d.teil, d.ansicht, d.fertig);
    if (d.fertig && d.ansicht === 'druck') { if (druck.v < 1) druck.zu(1, 0.7); vw += 2.4; }
  });
  root.addEventListener('zeig:form', (e) => {
    const alt = satz.get('form');
    if (alt) { dreh.remove(alt.g); alt.m.geos.forEach((g) => g.dispose()); alt.c.o.geometry?.dispose(); satz.delete('form'); }
    akt = hole('form', (e as CustomEvent<Teil>).detail);
    akt.m.faerbe(cf);
    wecke();
  });
  root.addEventListener('zeig:druck', () => { druck.setz(0); zeige('druck'); });
  onMotion(wecke);
  addEventListener('resize', wecke);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sicht = false; root.classList.remove('gl-an'); nurBilder(root, canvas); });

  /* Standbilder (scripts/stills.mjs) */
  root.addEventListener('show:still', (e) => {
    sicht = false; cancelAnimationFrame(raf); raf = 1;
    const [n, wi, an, f] = (e as CustomEvent<[string, number, Ansicht?, string?]>).detail;
    cf.set(f ?? ORANGE);
    akt.g.visible = false; name = n; akt = hole(n); winkel = wi; px = py = tx = ty = 0;
    const a = an ?? ansichtFuer(n);
    akt.m.faerbe(cf); zf.copy(cf);
    druck.setz(1); sweep.setz(a === 'druck' ? 0 : 1); punkteD.setz(a === 'scan' ? 1 : 0); cad.setz(a === 'cad' ? 1 : 0); weg.setz(0);
    zeichne(0, 0.0001);
  });

  const los = () => {
    zeige(ansicht, true);
    if (fertigStart) druck.setz(1);
    whenVisible(canvas, (s) => { sicht = s; if (s) wecke(); });
  };
  b.groesse(2);
  akt.g.visible = true;
  if (root.dataset.fertig !== undefined) fertigStart = true;
  b.r.compileAsync(b.scene, b.cam).then(los, los);
}
