/**
 * Der Film auf der Startseite: ein Getriebe läuft, ein Zahn bricht, das Teil wird gescannt,
 * konstruiert, gedruckt und sitzt wieder. Alles hängt an einer Zeitachse p, die der Scrollweg steuert:
 * 0 Auftakt · 1 Bruch · 2 Scan · 3 CAD · 4 Druck · 5 Passprobe.
 */
import { Color, Group, Mesh, MeshPhysicalMaterial, CylinderGeometry, PointLight, Vector3, type ShadowMaterial } from 'three';
import { still, onMotion, whenVisible } from '../motion';
import { buehne, Modell, punktwolke, linien, kanten, schattenflaeche, koerperGeo, schein, farbgrund, ORANGE as SIGNAL, klemme, stufe, misch, ziehe, type Strecke } from '../gl/kern';
import { HAUPT, rad, bruchstueck, rrect, teilkreis, type Rad } from '../gl/teile';

type Spur = [number, number][];
/** Wert einer Spur zum Zeitpunkt t, weich zwischen den Schlüsselbildern. */
const wert = (s: Spur, t: number) => {
  if (t <= s[0][0]) return s[0][1];
  for (let i = 1; i < s.length; i++) if (t <= s[i][0]) return misch(s[i - 1][1], s[i][1], stufe(s[i - 1][0], s[i][0], t));
  return s[s.length - 1][1];
};
/** Schwingt leicht über, für Einrasten und Auftritt. */
const rueck = (t: number) => { const c = 1.5, x = klemme(t) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };

export const ENDE = 5.35;
const TAU = Math.PI * 2;
/** Teilfarbe etwas satter als das Signalorange, weil das Studiolicht sie aufhellt. */
const ORANGE = '#FF4A0C';

// Kamera und Lage. s: halbe Bildhöhe in Einheiten, x/y: Lage im Bild (-1 bis 1)
const BREIT = {
  s: [[0, 3.55], [0.35, 3.5], [0.8, 2.6], [1.3, 2.7], [1.75, 3.1], [2.45, 3.0], [2.9, 3.35], [3.4, 3.3], [3.85, 3.3], [4.45, 3.0], [4.95, 3.55], [5.3, 3.3]] as Spur,
  x: [[0, 0.38], [0.35, 0.38], [0.8, 0.34], [1.3, 0.34], [1.75, 0.4], [2.45, 0.4], [2.9, 0.33], [3.4, 0.33], [3.85, 0.4], [4.45, 0.4], [4.95, 0.36]] as Spur,
  y: [[0, 0.02], [0.8, -0.2], [1.3, -0.2], [1.75, 0], [3.4, 0.06], [3.85, -0.1], [4.45, -0.14], [4.95, 0.04]] as Spur,
};
const SCHMAL = {
  s: [[0, 5.9], [0.35, 5.8], [0.8, 4.5], [1.3, 4.6], [1.75, 5.2], [2.45, 5.1], [2.9, 5.7], [3.4, 5.6], [3.85, 5.6], [4.45, 5.4], [4.95, 5.6]] as Spur,
  x: [[0, 0.16], [0.35, 0.16], [0.8, 0], [4.45, 0], [4.95, 0.1]] as Spur,
  y: [[0, -0.02], [0.35, 0.02], [0.8, 0.3], [1.75, 0.34], [3.4, 0.36], [3.85, 0.28], [4.95, 0.36]] as Spur,
};
const RX: Spur = [[0, -0.42], [0.35, -0.42], [0.8, -0.5], [1.3, -0.44], [1.75, -0.2], [2.45, -0.32], [2.95, -0.3], [3.4, -0.36], [3.85, -1.02], [4.45, -0.98], [4.95, -0.42], [5.3, -0.3]];
const RY: Spur = [[0, 0.42], [0.35, 0.38], [0.8, 0.5], [1.3, 0.24], [1.75, -0.5], [2.45, 0.42], [2.95, 0.34], [3.4, 0.2], [3.85, 0], [4.45, 0], [4.95, -0.36], [5.3, -0.28]];
const RZ: Spur = [[3.4, 0], [3.85, 0.42], [4.45, 0.9], [4.95, 0]];
const FOV: Spur = [[0, 26], [2.45, 26], [2.95, 9], [3.4, 9], [3.85, 28], [4.95, 26]];
/** Farbwelten: ab t0 öffnet sich die neue Farbe, bei t1 füllt sie das Bild. */
const WELT = [
  { t0: -2, t1: -1, c: '#ECEFEB' }, { t0: 1.36, t1: 1.74, c: '#0B1F18' }, { t0: 2.46, t1: 2.84, c: '#124132' },
  { t0: 3.4, t1: 3.76, c: '#08150F' }, { t0: 4.46, t1: 4.86, c: '#ECEFEB' },
];
const DUNKEL: Spur = [[1.4, 0], [1.7, 1], [4.5, 1], [4.82, 0]];

export default function film(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('canvas')!;
  const buehneEl = root.querySelector<HTMLElement>('.f-stage')!;
  const kap = [...root.querySelectorAll<HTMLElement>('[data-kap]')];
  const marken = [...root.querySelectorAll<HTMLElement>('[data-marke]')];
  const kopf = root.querySelector<HTMLElement>('[data-kopf]');
  const schicht = root.querySelector<HTMLElement>('[data-schicht]');

  // Zustand steht vor der Bühne, weil ihn auch die Fassung ohne WebGL braucht
  let ziel = 0, p = 0, start = 0, lauf = 0.35, lauf2 = 0, nase = 0, px = 0, py = 0, tx = 0, ty = 0, sicht = false, raf = 0, letzte = 0, fertig = false, test = false;
  let tonAlt = '';
  const lies = () => { const r = root.getBoundingClientRect(); ziel = klemme(-r.top / Math.max(1, r.height - buehneEl.clientHeight)) * ENDE; };

  let b: ReturnType<typeof buehne>;
  try { b = buehne(canvas); } catch { root.classList.add('ohne-gl'); return nurText(); }

  const rig = new Group();
  b.scene.add(rig);
  const grund = farbgrund();
  b.scene.add(grund.m);
  const wand = schattenflaeche(0.17);
  wand.position.z = -0.42;
  rig.add(wand);

  /* Getriebe: zwei Nachbarräder, die mit dem Hauptrad kämmen */
  const nachbar = (r: Rad, phi: number, farbe: string) => {
    const m = new Modell(rad(r), farbe, { rauh: 0.5 });
    const ab = teilkreis(HAUPT) + teilkreis(r) + 0.025;
    const halt = new Group();
    halt.add(m.g);
    rig.add(halt);
    const achse = new Mesh(new CylinderGeometry(0.23, 0.23, 1.5, 40), stahl);
    achse.rotation.x = Math.PI / 2; achse.position.z = 0.28; achse.castShadow = true;
    halt.add(achse);
    return { m, r, phi, halt, ort: new Vector3(Math.cos(phi) * ab, Math.sin(phi) * ab, 0) };
  };
  const stahl = new MeshPhysicalMaterial({ color: '#c9cfcc', metalness: 1, roughness: 0.28 });
  const raeder = [
    nachbar({ n: 28, m: HAUPT.m, dicke: 0.44, nabe: 0.8, bohrung: 0.27, fenster: 6 }, -0.66, '#EBEEEA'),
    nachbar({ n: 10, m: HAUPT.m, dicke: 0.6, nabe: 0.46, bohrung: 0.24 }, 2.36, '#EBEEEA'),
    nachbar({ n: 20, m: HAUPT.m, dicke: 0.4, nabe: 0.6, bohrung: 0.24, fenster: 5 }, 1.05, '#D3DAD5'),
  ];
  // Das dritte Rad hängt am kleinen, nicht am Hauptrad
  {
    const k = raeder[1], g = raeder[2], ab = teilkreis(k.r) + teilkreis(g.r) + 0.025, w = 1.02;
    g.phi = w; g.ort.set(k.ort.x + Math.cos(w) * ab, k.ort.y + Math.sin(w) * ab, 0);
  }
  const kaemmen = (phi: number, a: number, na: number, nb: number) => phi + Math.PI - (TAU / nb) * (0.5 - ((phi - a) * na) / TAU);

  /* Hauptrad in allen Zuständen */
  const haupt = new Group();
  rig.add(haupt);
  const alt = new Modell(rad(HAUPT), ORANGE, { relief: 0 });
  const kaputt = new Modell(rad(HAUPT, true), ORANGE, { relief: 0 });
  const stueck = new Modell(bruchstueck(HAUPT), ORANGE, { relief: 0 });
  const neu = new Modell(rad(HAUPT), ORANGE, { relief: 0.42, deckel: true, rauh: 0.42 });
  const klein = innerWidth < 760;
  const wolke = punktwolke(kaputt.geos, klein ? 16000 : 34000, '#d9f2e6');
  const cadAlt = linien(kanten(rad(HAUPT, true)), '#eafff5', 1.25, b.aufloesung);
  const cadZahn = linien(kanten(bruchstueck(HAUPT)), SIGNAL, 2.6, b.aufloesung);
  haupt.add(alt.g, kaputt.g, stueck.g, neu.g, wolke.p, cadAlt.o, cadZahn.o);
  const welle = new Mesh(new CylinderGeometry(0.255, 0.255, 1.7, 40), stahl);
  welle.rotation.x = Math.PI / 2; welle.position.z = 0.25; welle.castShadow = true;
  rig.add(welle);

  /* Bemaßung */
  const ra = teilkreis(HAUPT) + HAUPT.m * 0.95, V = (x: number, y: number, z = HAUPT.dicke!) => new Vector3(x, y, z);
  const yM = -ra - 0.42;
  const massS: Strecke[] = [
    [V(-ra, -0.15), V(-ra, yM - 0.12)], [V(ra, -0.15), V(ra, yM - 0.12)], [V(-ra, yM), V(ra, yM)],
    [V(-ra + 0.12, yM + 0.05), V(-ra, yM)], [V(-ra, yM), V(-ra + 0.12, yM - 0.05)], [V(ra - 0.12, yM + 0.05), V(ra, yM)], [V(ra, yM), V(ra - 0.12, yM - 0.05)],
  ];
  const leitS: Strecke[] = [[V(0.2, 0.2, 0.82), V(1.62, 1.8, 0.82)], [V(1.62, 1.8, 0.82), V(2.0, 1.8, 0.82)]];
  const mass = linien(massS, '#9fd8bf', 1.2, b.aufloesung), leit = linien(leitS, '#9fd8bf', 1.2, b.aufloesung);
  rig.add(mass.o, leit.o);
  const ankerOrt: Record<string, Vector3> = { d: V(0, yM), b: V(2.06, 1.8, 0.82), z: V(0, ra + 0.16, 0.3) };
  const anker = [...root.querySelectorAll<HTMLElement>('[data-anker]')].map((el) => ({ el, v: ankerOrt[el.dataset.anker!] }));

  /* Druckbett und Düse */
  const bett = new Group();
  const platte = new Mesh(koerperGeo(rrect(6.4, 6.4, 0.35), -0.2, 0, 0.03), new MeshPhysicalMaterial({ color: '#16352a', roughness: 0.62, metalness: 0.15 }));
  platte.receiveShadow = true;
  const rasterS: Strecke[] = [];
  for (let i = -5; i <= 5; i++) { const q = i * 0.55; rasterS.push([V(q, -2.9, 0.004), V(q, 2.9, 0.004)], [V(-2.9, q, 0.004), V(2.9, q, 0.004)]); }
  const raster = linien(rasterS, '#2f6b55', 1, b.aufloesung);
  raster.o.position.z = 0.004;
  bett.add(platte, raster.o);
  rig.add(bett);
  const duese = new Group();
  const messing = new MeshPhysicalMaterial({ color: '#d8a441', metalness: 1, roughness: 0.3 });
  const dunkel = new MeshPhysicalMaterial({ color: '#20302a', metalness: 0.5, roughness: 0.45 });
  const zyl = (r0: number, r1: number, h: number, z: number, m: MeshPhysicalMaterial, seg = 40) => {
    const o = new Mesh(new CylinderGeometry(r1, r0, h, seg), m);
    o.rotation.x = Math.PI / 2; o.position.z = z + h / 2; o.castShadow = true; duese.add(o);
  };
  zyl(0.045, 0.2, 0.26, 0.02, messing); zyl(0.23, 0.23, 0.16, 0.28, messing, 6);
  duese.add(new Mesh(koerperGeo(rrect(0.86, 0.6, 0.09), 0.46, 0.84), dunkel));
  zyl(0.12, 0.12, 0.2, 0.84, stahl);
  for (let i = 0; i < 7; i++) zyl(0.36, 0.36, 0.055, 1.04 + i * 0.13, stahl);
  zyl(0.15, 0.15, 1, 1.04, stahl);
  rig.add(duese);
  const glut = schein(SIGNAL, 2.6), glut2 = schein('#ffd9a0', 0.55);
  rig.add(glut.m, glut2.m);
  const licht = new PointLight('#ff7a30', 0, 6, 1.6);
  rig.add(licht);

  /* Zustand */
  const Z = new Vector3(0, 0, 1);
  const grau = new Color('#a3aaa6'), orange = new Color(ORANGE), f = new Color(), v = new Vector3(), dOrt = new Vector3();


  function zeichne(jetzt: number, dt: number) {
    b.groesse(klein ? 1.75 : 2);
    const ruhig = still(), schmal = b.w / b.h < 0.86, L = schmal ? SCHMAL : BREIT;
    p = test ? ziel : ziehe(p, ziel, 7, dt);
    if (Math.abs(p - ziel) < 0.0004) p = ziel;
    const auf = test || ruhig ? 9 : (jetzt - start) / 1000;

    /* Grund und Lage */
    let k = 0; while (k < WELT.length - 1 && p > WELT[k + 1].t0) k++;
    const welt = WELT[k], dunkelheit = wert(DUNKEL, p);
    grund.u.uA.value.set(WELT[Math.max(0, k - 1)].c); grund.u.uB.value.set(welt.c);
    grund.u.uT.value = klemme((p - welt.t0) / (welt.t1 - welt.t0)) ** 1.6;
    grund.u.uV.value = b.w / b.h; grund.u.uM.value.set(0.5 + wert(L.x, p) / 2, 0.5 + wert(L.y, p) / 2);
    grund.m.visible = !test;
    b.r.setClearColor('#000', 0);
    b.scene.environmentIntensity = misch(0.62, 0.4, dunkelheit);
    b.key.intensity = misch(2.5, 1.9, dunkelheit);
    px = ziehe(px, ruhig ? 0 : tx, 3.2, dt); py = ziehe(py, ruhig ? 0 : ty, 3.2, dt);
    const atem = ruhig || test ? 0 : Math.sin(jetzt / 2600) * 0.018;
    rig.rotation.set(wert(RX, p) + py * 0.07 + atem, wert(RY, p) + px * 0.1 + atem, wert(RZ, p), 'XYZ');
    const fov = wert(FOV, p), s = wert(L.s, p) * (schmal ? klemme(0.56 / (b.w / b.h), 0.8, 1.25) : klemme(1.5 / (b.w / b.h), 1, 1.35));
    b.cam.fov = fov;
    b.cam.position.set(0, 0, s / Math.tan((fov * Math.PI) / 360));
    b.cam.near = Math.max(0.1, b.cam.position.z - 14); b.cam.far = b.cam.position.z + 30;
    b.cam.setViewOffset(b.w, b.h, (-wert(L.x, p) * b.w) / 2, (wert(L.y, p) * b.h) / 2, b.w, b.h);

    /* Drehung: läuft, wird abgebremst, steht, läuft am Ende wieder */
    const brems = stufe(0.5, 0.8, p), los = stufe(4.93, 5.05, p);
    const tempo = ruhig || test ? 0 : 0.55 * stufe(0, 1.6, auf);
    if (brems === 0) lauf += dt * tempo;
    if (los > 0) lauf2 += dt * tempo * los * 1.25; else lauf2 = 0;
    const halt0 = 0.96, stopp = Math.round((lauf - halt0) / TAU) * TAU + halt0;
    let a = misch(lauf, stopp, brems);
    if (!ruhig) a += Math.sin(klemme((p - 0.78) / 0.12) * Math.PI * 5) * 0.03 * (1 - klemme((p - 0.78) / 0.12)) * (p > 0.78 ? 1 : 0);
    a = misch(a, stopp - halt0 + Math.PI / 2, stufe(1.3, 1.7, p)) + lauf2;
    haupt.rotation.z = a;

    /* Nachbarräder */
    const weg = stufe(1.32, 1.66, p) * (1 - stufe(4.52, 4.92, p));
    raeder.forEach((r, i) => {
      const e = rueck((auf - 0.12 - i * 0.14) / 1.15);
      const n = r.ort;
      r.halt.position.set(n.x * (1 + weg * 1.7), n.y * (1 + weg * 1.7), (1 - e) * 5 + weg * 2.5);
      r.halt.scale.setScalar(Math.max(0.001, klemme(e, 0, 2) * (1 - weg * 0.25)));
      r.halt.visible = weg < 0.999;
    });
    const [gross, kl, dritt] = raeder;
    gross.m.g.rotation.z = kaemmen(gross.phi, a, HAUPT.n, gross.r.n);
    kl.m.g.rotation.z = kaemmen(kl.phi, a, HAUPT.n, kl.r.n);
    dritt.m.g.rotation.z = kaemmen(dritt.phi, kl.m.g.rotation.z, kl.r.n, dritt.r.n);
    (wand.material as ShadowMaterial).opacity = 0.17 * (1 - klemme(weg * 1.6));

    /* Bruch */
    const riss = p > 0.8, scan = stufe(1.72, 2.3, p);
    const sweep = p < 1.7 ? 99 : misch(ra + 0.12, -ra - 0.3, scan);
    const e0 = rueck((auf - 0.02) / 1.1);
    alt.g.visible = !riss;
    kaputt.g.visible = riss && p < 2.32;
    stueck.g.visible = riss && p < 1.62;
    f.copy(orange).lerp(grau, stufe(0.8, 0.97, p));
    kaputt.faerbe(f);
    const flug = 1 - Math.pow(1 - klemme((p - 0.8) / 0.42), 3), fort = stufe(1.3, 1.6, p);
    stueck.g.position.set(0.42 * flug + fort * 3, 0.34 * flug * flug, 0.55 * flug + fort * 2);
    stueck.g.rotation.set(flug * 0.7 + fort, -flug * 0.45, flug * 0.28 + fort * 2);
    kaputt.u.uSweep.value = sweep; kaputt.u.uLaser.value = 1;
    haupt.scale.setScalar(p < 0.5 ? Math.max(0.001, e0) : 1);

    // Die Bruchstelle glüht nach
    v.set(teilkreis(HAUPT) - HAUPT.m, 0, HAUPT.dicke! / 2).applyAxisAngle(Z, a);
    if (riss && p < 1.7) { glut.m.position.copy(v); glut.m.visible = true; }
    const bruchGlut = riss && p < 1.7 ? (1 - stufe(1.35, 1.65, p)) * (0.35 + 0.65 * Math.exp(-(p - 0.8) * 9)) : 0;

    /* Punktwolke und CAD */
    const cad = stufe(2.42, 3.02, p), cadWeg = 1 - stufe(3.45, 3.7, p);
    wolke.p.visible = p > 1.7 && p < 3.3;
    wolke.u.uSweep.value = sweep; wolke.u.uZeit.value = ruhig ? 0 : jetzt / 1000;
    wolke.u.uPx.value = (b.h / 900) * (schmal ? 2.1 : 2.7) * Math.min(devicePixelRatio, 2) * (b.cam.position.z / 9) * (3.1 / s);
    wolke.u.uDeck.value = 1 - stufe(2.5, 3.1, p) * 0.94;
    cadAlt.o.visible = cad > 0 && cadWeg > 0; cadAlt.u.uZug.value = cad; cadAlt.u.uDeck.value = 0.9 * cadWeg;
    const zahnZug = stufe(2.86, 3.12, p);
    cadZahn.o.visible = zahnZug > 0 && cadWeg > 0; cadZahn.u.uZug.value = zahnZug; cadZahn.u.uDeck.value = cadWeg;
    const mz = stufe(2.92, 3.14, p) * (1 - stufe(3.38, 3.5, p));
    mass.o.visible = mz > 0; leit.o.visible = mz > 0 && !schmal;
    mass.u.uZug.value = leit.u.uZug.value = mz; mass.u.uDeck.value = leit.u.uDeck.value = mz;

    /* Druck */
    const da = stufe(3.5, 3.82, p), ab = stufe(4.5, 4.74, p), druck = klemme((p - 3.82) / 0.6);
    bett.visible = da > 0 && ab < 1;
    bett.position.z = -(1 - da) * 5 - ab * 6;
    const h = neu.drucke(p >= 4.42 ? 1 : druck);
    if (p < 3.82) neu.g.visible = false;
    nase += dt * (ruhig ? 0 : 0.32);
    const anD = stufe(3.72, 3.86, p) * (1 - stufe(4.42, 4.54, p));
    neu.duese(nase, dOrt, h);
    neu.u.uDuese.value.copy(dOrt); neu.u.uGlut.value = anD * klemme(druck * 20);
    v.copy(dOrt).applyAxisAngle(Z, haupt.rotation.z);
    duese.visible = anD > 0.001;
    duese.position.set(v.x, v.y, v.z + (1 - anD) * 3.4);
    if (!bruchGlut) glut.m.position.copy(v);
    glut2.m.position.copy(v); licht.position.set(v.x, v.y, v.z + 0.3);
    const fl = anD * klemme(druck * 20) * (ruhig ? 1 : 0.92 + 0.08 * Math.sin(jetzt / 47));
    glut.u.uI.value = Math.max(0.6 * fl, bruchGlut * 0.55); glut2.u.uI.value = 1.1 * fl; licht.intensity = 9 * fl;
    glut.m.visible = fl > 0.01 || bruchGlut > 0.01; glut2.m.visible = fl > 0.01;

    /* Passprobe: abheben, auf die Welle setzen */
    neu.g.position.z = p < 4.42 ? 0 : wert([[4.44, 0], [4.66, 1.5], [4.76, 1.5], [4.93, 0]], p);
    const wAuf = 1 - stufe(1.36, 1.62, p) + stufe(4.55, 4.78, p);
    welle.visible = wAuf > 0.01; welle.scale.setScalar(klemme(wAuf, 0.001, 1) * Math.max(0.001, p < 0.5 ? klemme(e0) : 1));

    b.r.render(b.scene, b.cam);

    /* Beschriftung im Raum */
    for (const { el, v: o } of anker) {
      v.copy(o); rig.localToWorld(v).project(b.cam);
      el.style.transform = `translate(${(((v.x + 1) / 2) * b.w).toFixed(1)}px,${(((1 - v.y) / 2) * b.h).toFixed(1)}px)`;
      el.style.opacity = String(stufe(0.55, 1, mz));
    }
    if (schicht) { const n = Math.round(druck * 64); schicht.textContent = `Schicht ${n} von 64`; schicht.style.opacity = String(anD); }
    text(p);
  }

  /* Texte und Zeitleiste */
  function text(t: number) {
    kap.forEach((el, i) => {
      const [von, bis] = FENSTER[i];
      const an = i === 0 ? 1 : stufe(von, von + 0.16, t), aus = i === FENSTER.length - 1 ? 0 : stufe(bis - 0.14, bis, t);
      const o = an * (1 - aus);
      el.style.setProperty('--an', an.toFixed(3));
      el.style.setProperty('--aus', aus.toFixed(3));
      const sichtbar = o > 0.01;
      if (el.classList.contains('da') !== sichtbar) { el.classList.toggle('da', sichtbar); el.inert = !sichtbar; }
    });
    marken.forEach((m, i) => m.classList.toggle('an', t >= MARKE[i] - 0.35 && (i === MARKE.length - 1 || t < MARKE[i + 1] - 0.35)));
    if (kopf) kopf.style.transform = `scaleX(${klemme(t / 5.1)})`;
    const ton = t > 1.52 && t < 4.7 ? 'dunkel' : 'hell';
    if (ton !== tonAlt) { tonAlt = ton; buehneEl.dataset.ton = ton; dispatchEvent(new Event('zw:ton')); }
  }
  function nurText() {
    // Ohne WebGL: Standbilder blenden über, Text und Zeitleiste laufen trotzdem mit
    const bild = [...root.querySelectorAll<HTMLElement>('.f-still')];
    const f = () => {
      lies(); text(ziel);
      buehneEl.style.setProperty('--grund', WELT[Math.max(0, WELT.findLastIndex((x) => ziel >= (x.t0 + x.t1) / 2))].c);
      const i = klemme(Math.round(ziel), 0, bild.length - 1);
      bild.forEach((x, k) => x.classList.toggle('an', k === i));
    };
    addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
  }

  function takt(jetzt: number) {
    raf = 0;
    const dt = Math.min(0.05, (jetzt - letzte) / 1000 || 0.016);
    letzte = jetzt;
    b.tempo(dt);
    zeichne(jetzt, dt);
    if (!fertig) { fertig = true; root.classList.add('gl-an'); }
    if (sicht && (!still() || Math.abs(p - ziel) > 0.0004)) raf = requestAnimationFrame(takt);
  }
  const wecke = () => { if (!raf && sicht && !test) raf = requestAnimationFrame(takt); };

  marken.forEach((m, i) => m.addEventListener('click', (e) => {
    e.preventDefault();
    const r = root.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + (MARKE[i] / ENDE) * (r.height - buehneEl.clientHeight), behavior: still() ? 'auto' : 'smooth' });
  }));
  if (matchMedia('(hover: hover)').matches)
    addEventListener('pointermove', (e) => { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; wecke(); }, { passive: true });
  addEventListener('scroll', () => { lies(); wecke(); }, { passive: true });
  addEventListener('resize', () => { lies(); wecke(); });
  onMotion(wecke);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('gl-an'); root.classList.add('ohne-gl'); sicht = false; nurText(); });
  lies(); p = ziel;
  // Erst alle Shader übersetzen, dann loslegen: so ruckelt der Auftritt nicht
  start = performance.now() + 1e9;
  b.groesse(klein ? 1.75 : 2);
  const warm = () => { start = performance.now(); if (p > 0.3) start -= 9000; whenVisible(buehneEl, (s) => { sicht = s; if (s) { letzte = performance.now(); wecke(); } }); };
  const alle = [neu.g, kaputt.g, wolke.p, cadAlt.o, cadZahn.o, bett, duese, stueck.g];
  alle.forEach((o) => (o.visible = true));
  b.r.compileAsync(b.scene, b.cam).then(warm, warm);

  /* Standbilder für die Fassung ohne WebGL (scripts/stills.mjs) */
  root.addEventListener('film:still', (e) => { test = true; ziel = (e as CustomEvent<number>).detail; zeichne(0, 0.016); });
}
/** Zeitfenster der Texte und Marken auf der Zeitachse. */
const FENSTER: [number, number][] = [[0, 0.34], [0.62, 1.42], [1.66, 2.5], [2.66, 3.5], [3.74, 4.54], [4.74, 9]];
const MARKE = [0, 1, 2.1, 3.15, 4.15, 5.1];
