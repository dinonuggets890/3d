/** Gemeinsamer Kern: Renderer, Studiolicht, Druckmaterial mit Schichtlinien, Punktwolke und CAD-Linien. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, Points, MeshPhysicalMaterial, MeshBasicMaterial, ShaderMaterial,
  ExtrudeGeometry, ShapeGeometry, BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute, BoxGeometry, PMREMGenerator,
  DirectionalLight, HemisphereLight, ShadowMaterial, PlaneGeometry, Vector2, Vector3, SRGBColorSpace, NeutralToneMapping, PCFShadowMap, DoubleSide, BackSide,
  AdditiveBlending, NormalBlending, type IUniform, type Shape, type Path,
} from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Teil } from './teile';

export const ORANGE = '#FF5A1F';
export const klemme = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const stufe = (a: number, b: number, x: number) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const misch = (a: number, b: number, t: number) => a + (b - a) * t;
/** Bildratenunabhängiges Nachziehen. */
export const ziehe = (a: number, b: number, k: number, dt: number) => misch(a, b, 1 - Math.exp(-k * dt));

/* ---------- Bühne ---------- */
/**
 * Wirft, wenn der Browser 3D nur auf dem Prozessor rechnen könnte. Die Inseln zeigen dann Standbilder.
 * Mit #gl in der Adresse läuft die 3D-Fassung trotzdem (für Standbilder und Tests ohne Grafikchip).
 */
export function buehne(canvas: HTMLCanvasElement, fov = 26) {
  const r = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: location.hash !== '#gl' });
  const gl = r.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  if (location.hash !== '#gl' && info && /swiftshader|llvmpipe|softpipe|basic render/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) {
    r.dispose();
    throw new Error('kein Grafikchip');
  }
  r.outputColorSpace = SRGBColorSpace;
  r.toneMapping = NeutralToneMapping;
  r.toneMappingExposure = 0.94;
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const cam = new PerspectiveCamera(fov, 1, 0.1, 80);
  scene.environment = studio(r);
  scene.environmentIntensity = 0.62;
  const key = new DirectionalLight('#fff6ec', 2.5);
  key.position.set(-5.5, 8, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7;
  key.shadow.normalBias = 0.03;
  const c = key.shadow.camera;
  c.left = c.bottom = -8; c.right = c.top = 8; c.near = 1; c.far = 34;
  const fill = new HemisphereLight('#ffffff', '#c9d3cd', 0.55);
  scene.add(key, key.target, fill);
  let w = 0, h = 0, guete = 1, mittel = 16, bilder = 0;
  const groesse = (maxDpr = 2) => {
    const b = canvas.getBoundingClientRect();
    const nw = Math.max(1, Math.round(canvas.clientWidth || b.width)), nh = Math.max(1, Math.round(canvas.clientHeight || b.height));
    if (nw === w && nh === h) return false;
    w = nw; h = nh;
    r.setPixelRatio(Math.max(1, Math.min(devicePixelRatio || 1, maxDpr) * guete));
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    aufloesung.value.set(w, h);
    return true;
  };
  /** Je Bild aufrufen: Läuft es dauerhaft zäh, sinkt die Auflösung stufenweise statt der Bildrate. */
  const tempo = (dt: number) => {
    mittel += (dt * 1000 - mittel) * 0.06;
    if (++bilder > 50 && mittel > 24 && guete > 0.5) { guete -= 0.25; bilder = 0; mittel = 16; w = 0; }
  };
  const aufloesung = { value: new Vector2(1, 1) };
  return { r, scene, cam, key, groesse, tempo, aufloesung, get w() { return w; }, get h() { return h; } };
}
export type Buehne = ReturnType<typeof buehne>;

/** Weiches Studio aus Lichtflächen, ohne Bilddatei. */
function studio(r: WebGLRenderer) {
  const s = new Scene();
  s.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: new Color(0.42, 0.44, 0.43), side: BackSide })));
  const feld = (x: number, y: number, z: number, w: number, h: number, i: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(i, i, i), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  feld(0, 9, 2, 11, 9, 5.5);
  feld(-9, 3, 3, 5, 9, 4.2);
  feld(9, 1, 4, 3, 8, 2.6);
  feld(0, -9, 0, 14, 14, 0.5);
  feld(3, 3, 9, 4, 2, 2.2);
  const g = new PMREMGenerator(r);
  const t = g.fromScene(s, 0.035).texture;
  g.dispose();
  return t;
}

/** Schattenfänger, unsichtbar bis auf den Schatten. */
export function schattenflaeche(deckung = 0.2) {
  const m = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: deckung, color: '#0b1f18' }));
  m.receiveShadow = true;
  return m;
}

/* ---------- Druckmaterial ---------- */
export interface DruckUniforms {
  [k: string]: IUniform;
  uCut: IUniform<number>; uSweep: IUniform<number>; uSchicht: IUniform<number>; uRelief: IUniform<number>;
  uDuese: IUniform<Vector3>; uGlut: IUniform<number>; uLaser: IUniform<number>; uFaser: IUniform<number>;
}
export function druckUniforms(): DruckUniforms {
  return {
    uCut: { value: 99 }, uSweep: { value: 99 }, uSchicht: { value: 0.036 }, uRelief: { value: 0 },
    uDuese: { value: new Vector3(0, 0, 0) }, uGlut: { value: 0 }, uLaser: { value: 0 }, uFaser: { value: 0 },
  };
}
export function druckMaterial(farbe: string, u: DruckUniforms, opt: { rauh?: number; lack?: number } = {}) {
  const m = new MeshPhysicalMaterial({ color: farbe, roughness: opt.rauh ?? 0.46, metalness: 0, clearcoat: opt.lack ?? 0, clearcoatRoughness: 0.3, side: DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLok;varying vec3 vLokN;varying vec3 vAchse;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLok=position;vLokN=normal;vAchse=normalize(normalMatrix*vec3(0.,0.,1.));');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vLok;varying vec3 vLokN;varying vec3 vAchse;
uniform float uCut,uSweep,uSchicht,uRelief,uGlut,uLaser,uFaser;uniform vec3 uDuese;
float zwH(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5453);}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if(vLok.z>uCut||(uSweep<98.&&vLok.x>uSweep))discard;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  float seite=1.-smoothstep(.3,.8,abs(vLokN.z));
  float s1=vLok.z/uSchicht;float w1=fwidth(s1);
  float rille=sin(s1*6.28318)*(1.-smoothstep(.22,.6,w1));
  normal=normalize(normal+vAchse*rille*uRelief*seite);
  float s2=(vLok.x+vLok.y)/(uSchicht*1.5);float w2=fwidth(s2);
  float bahn=sin(s2*6.28318)*(1.-smoothstep(.2,.55,w2));
  vec3 quer=normalize(dFdx(vViewPosition)*dFdy(s2)-dFdy(vViewPosition)*dFdx(s2)+1e-6);
  normal=normalize(normal+quer*bahn*uRelief*.16*(1.-seite));
  float korn=zwH(floor(vLok*52.));
  normal=normalize(normal+(korn-.5)*uFaser*vec3(.5,.35,.0));
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float seite=1.-smoothstep(.3,.8,abs(vLokN.z));
  float f=fract(vLok.z/uSchicht);float w=fwidth(vLok.z/uSchicht);
  diffuseColor.rgb*=1.-seite*uRelief*.42*smoothstep(.62,1.,abs(f-.5)*2.)*(1.-smoothstep(.22,.6,w));
  float k2=zwH(floor(vLok*vec3(70.,26.,70.)));
  diffuseColor.rgb+=uFaser*step(.93,k2)*.16;
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float d=distance(vLok,uDuese);
  float kante=smoothstep(uSchicht*2.6,0.,uCut-vLok.z);
  totalEmissiveRadiance+=uGlut*(vec3(1.,.42,.1)*2.4*exp(-d*3.2)*kante+vec3(1.,.8,.45)*2.*exp(-d*9.)*kante);
  if(uSweep<98.)totalEmissiveRadiance+=uLaser*vec3(1.,.3,.06)*3.*smoothstep(.07,0.,uSweep-vLok.x);
}`);
  };
  return m;
}

/* ---------- Geometrie ---------- */
const BEV = 0.028;
export function koerperGeo(shape: Shape, z0: number, z1: number, bev = BEV) {
  const b = Math.min(bev, (z1 - z0) / 3);
  const g = new ExtrudeGeometry(shape, { depth: z1 - z0 - 2 * b, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 3, curveSegments: 44 });
  g.translate(0, 0, z0 + b);
  g.deleteAttribute('uv');
  const n = toCreasedNormals(g, 0.22);
  g.dispose();
  return n;
}

/** Schnittfläche beim Drucken: Wandlinien und Füllmuster, heiß in der Nähe der Düse. */
function schnittMaterial(u: DruckUniforms, farbe: Color) {
  return new ShaderMaterial({
    uniforms: { ...u, uFarbe: { value: farbe } },
    side: DoubleSide,
    vertexShader: 'varying vec3 vP;void main(){vP=vec3(position.xy,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vP;uniform vec3 uFarbe,uDuese;uniform float uGlut,uCut;
float linie(float x,float b){float w=fwidth(x);float f=abs(fract(x)-.5);return 1.-smoothstep(b-w,b+w,f);}
void main(){
  vec2 q=vP.xy*9.;float s=mod(floor(uCut*19.),2.);
  float a=linie(q.x+q.y+.6*sin(q.x-q.y+s),.17),b=linie(q.x-q.y+.6*sin(q.x+q.y-s),.17);
  float m=max(a*(1.-s*.5),b*(.5+s*.5));
  vec3 c=uFarbe*mix(.2,.92,m);
  float d=distance(vP.xy,uDuese.xy);
  c+=uGlut*(vec3(1.,.36,.08)*1.1*exp(-d*2.4)+vec3(1.,.8,.5)*.9*exp(-d*7.));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}

/** Punkte gleichmäßig über die Oberfläche verteilen. */
function streue(geos: BufferGeometry[], n: number) {
  const tri: { a: Vector3; b: Vector3; c: Vector3; n: Vector3; f: number }[] = [];
  let sum = 0;
  for (const g of geos) {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i += 3) {
      const a = new Vector3().fromBufferAttribute(p, i), b = new Vector3().fromBufferAttribute(p, i + 1), c = new Vector3().fromBufferAttribute(p, i + 2);
      const k = b.clone().sub(a).cross(c.clone().sub(a));
      sum += k.length() / 2;
      tri.push({ a, b, c, n: k.normalize(), f: sum });
    }
  }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rnd = new Float32Array(n);
  let seed = 7;
  const z = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < n; i++) {
    const f = ((i + z()) / n) * sum;
    let lo = 0, hi = tri.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (tri[m].f < f) lo = m + 1; else hi = m; }
    const t = tri[lo];
    let u = z(), v = z(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    for (let k = 0; k < 3; k++) {
      const c = 'xyz'[k] as 'x';
      pos[i * 3 + k] = t.a[c] + (t.b[c] - t.a[c]) * u + (t.c[c] - t.a[c]) * v;
      nor[i * 3 + k] = t.n[c];
    }
    rnd[i] = z();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.setAttribute('z', new BufferAttribute(rnd, 1));
  return g;
}
export function punktwolke(geos: BufferGeometry[], n: number, farbe = '#ffffff', heiss = ORANGE) {
  const u = { uSweep: { value: -99 }, uDeck: { value: 1 }, uPx: { value: 3 }, uZeit: { value: 0 }, uF: { value: new Color(farbe) }, uH: { value: new Color(heiss) } };
  const m = new ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: true,
    vertexShader: `attribute float z;uniform float uSweep,uPx,uZeit,uDeck;varying float vL,vH;
void main(){
  float da=position.x-uSweep;
  float neu=smoothstep(.9,0.,da);
  vec3 p=position+normal*(neu*.16*z+sin(uZeit*1.3+z*40.)*.006);
  vec4 mv=modelViewMatrix*vec4(p,1.);vec3 nn=normalize(normalMatrix*normal);
  vL=.34+.66*max(0.,dot(nn,normalize(vec3(-.3,.5,.8))));vH=smoothstep(.55,0.,da);
  gl_PointSize=(da<0.||z>uDeck)?0.:uPx*(.6+.7*z+vH*.9)*(9./-mv.z);
  gl_Position=da<0.?vec4(2.,2.,2.,1.):projectionMatrix*mv;
}`,
    fragmentShader: `uniform vec3 uF,uH;uniform float uDeck;varying float vL,vH;
void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;
  gl_FragColor=vec4(mix(uF*vL,uH*1.25,vH),smoothstep(.5,.36,d)*min(1.,uDeck*3.));
  #include <colorspace_fragment>
}`,
  });
  const p = new Points(streue(geos, n), m);
  p.frustumCulled = false;
  return { p, u };
}

/* ---------- Linien mit fester Strichstärke, die sich zeichnen lassen ---------- */
export type Strecke = [Vector3, Vector3];
export function linien(seg: Strecke[], farbe: string, px: number, aufl: IUniform<Vector2>) {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0]), 3));
  g.setIndex([0, 2, 1, 2, 3, 1]);
  const a = new Float32Array(seg.length * 3), b = new Float32Array(seg.length * 3), t = new Float32Array(seg.length * 2);
  let L = 0;
  const len = seg.map(([p, q]) => { const l = p.distanceTo(q); L += l; return l; });
  let s = 0;
  seg.forEach(([p, q], i) => { p.toArray(a, i * 3); q.toArray(b, i * 3); t[i * 2] = s / L; s += len[i]; t[i * 2 + 1] = s / L; });
  g.setAttribute('pa', new InstancedBufferAttribute(a, 3));
  g.setAttribute('pb', new InstancedBufferAttribute(b, 3));
  g.setAttribute('pt', new InstancedBufferAttribute(t, 2));
  g.instanceCount = seg.length;
  const u = { uZug: { value: 1 }, uDeck: { value: 1 }, uPx: { value: px }, uRes: aufl, uF: { value: new Color(farbe) } };
  const m = new ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: NormalBlending,
    vertexShader: `attribute vec3 pa,pb;attribute vec2 pt;uniform float uZug,uPx;uniform vec2 uRes;varying float vS;
void main(){
  float k=clamp((uZug-pt.x)/max(1e-5,pt.y-pt.x),0.,1.);
  vec4 A=projectionMatrix*modelViewMatrix*vec4(pa,1.),B=projectionMatrix*modelViewMatrix*vec4(mix(pa,pb,k),1.);
  vec2 d=(B.xy/B.w-A.xy/A.w)*uRes;d=length(d)>1e-4?normalize(d):vec2(1.,0.);
  vec4 P=mix(A,B,position.x);vS=position.y;
  vec2 o=vec2(-d.y,d.x)*position.y+d*(position.x*2.-1.)*.5;
  P.xy+=o*(uPx+1.)/uRes*P.w;P.z-=.0006*P.w;
  gl_Position=k<=0.?vec4(2.,2.,2.,1.):P;
}`,
    fragmentShader: `uniform vec3 uF;uniform float uDeck,uPx;varying float vS;
void main(){float e=1.-smoothstep(uPx/(uPx+1.)-.3,1.,abs(vS));gl_FragColor=vec4(uF,uDeck*e);
  #include <colorspace_fragment>
}`,
  });
  const o = new Mesh(g, m);
  o.frustumCulled = false;
  return { o, u };
}

const punkte = (s: Shape | Path) => {
  const p = s.getPoints(30);
  if (p.length > 2 && p[0].distanceTo(p[p.length - 1]) < 1e-4) p.pop();
  return p;
};
/** Kanten eines Körpers: Umriss unten und oben, dazu Senkrechte an echten Ecken. */
export function kanten(t: Teil): Strecke[] {
  const out: Strecke[] = [];
  for (const k of t.koerper) for (const c of [k.shape, ...k.shape.holes]) {
    const p = punkte(c), n = p.length;
    for (const z of [k.z0, k.z1]) for (let i = 0; i < n; i++) out.push([new Vector3(p[i].x, p[i].y, z), new Vector3(p[(i + 1) % n].x, p[(i + 1) % n].y, z)]);
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n], b = p[i], d = p[(i + 1) % n];
      const w = Math.abs(Math.atan2((b.x - a.x) * (d.y - b.y) - (b.y - a.y) * (d.x - b.x), (b.x - a.x) * (d.x - b.x) + (b.y - a.y) * (d.y - b.y)));
      if (w > 0.6) out.push([new Vector3(b.x, b.y, k.z0), new Vector3(b.x, b.y, k.z1)]);
    }
  }
  return out;
}

/* ---------- Modell: ein Teil in allen Zuständen ---------- */
export class Modell {
  g = new Group();
  u = druckUniforms();
  mats: MeshPhysicalMaterial[] = [];
  koerper: Mesh[] = [];
  deckel: { m: Mesh; z0: number; z1: number; farbe: Color }[] = [];
  hoehe: number;
  bahn: Vector2[];
  bahnL: number[];
  constructor(public teil: Teil, public farbe: string, opt: { rauh?: number; lack?: number; relief?: number; deckel?: boolean } = {}) {
    this.u.uRelief.value = opt.relief ?? 0;
    this.hoehe = Math.max(...teil.koerper.map((k) => k.z1));
    const nachFarbe = new Map<string, MeshPhysicalMaterial>();
    for (const k of teil.koerper) {
      const f = k.farbe ?? farbe;
      let mat = nachFarbe.get(f);
      if (!mat) { mat = druckMaterial(f, this.u, opt); mat.userData.fest = !!k.farbe; nachFarbe.set(f, mat); this.mats.push(mat); }
      const m = new Mesh(koerperGeo(k.shape, k.z0, k.z1), mat);
      m.castShadow = m.receiveShadow = true;
      this.koerper.push(m);
      this.g.add(m);
      if (opt.deckel) {
        const c = new Color(f);
        const d = new Mesh(new ShapeGeometry(k.shape, 24), schnittMaterial(this.u, c));
        d.visible = false;
        this.g.add(d);
        this.deckel.push({ m: d, z0: k.z0, z1: k.z1, farbe: c });
      }
    }
    // Bahn der Düse: äußerer Umriss des ersten Körpers
    this.bahn = punkte(teil.koerper[0].shape);
    this.bahn.push(this.bahn[0]);
    this.bahnL = [0];
    for (let i = 1; i < this.bahn.length; i++) this.bahnL.push(this.bahnL[i - 1] + this.bahn[i].distanceTo(this.bahn[i - 1]));
  }
  get geos() { return this.koerper.map((k) => k.geometry); }
  faerbe(c: Color) { for (const m of this.mats) if (!m.userData.fest) m.color.copy(c); this.deckel.forEach((d, i) => { if (!this.teil.koerper[i].farbe) d.farbe.copy(c); }); }
  /** Druckhöhe setzen, 0 bis 1. Ab 1 ist das Teil fertig und die Schnittfläche verschwindet. */
  drucke(f: number) {
    const h = this.hoehe, cut = f >= 1 ? 99 : Math.floor((f * h) / this.u.uSchicht.value) * this.u.uSchicht.value;
    this.u.uCut.value = cut;
    this.g.visible = f > 0.0001;
    for (const d of this.deckel) { d.m.visible = f < 1 && cut > d.z0 + 0.001 && cut < d.z1; d.m.position.z = cut; }
    return Math.min(cut, h);
  }
  /** Ort der Düse auf der Bahn, s läuft endlos. */
  duese(s: number, out: Vector3, z: number) {
    // oberhalb des ersten Körpers auf den dort gedruckten Umriss wechseln
    const L = this.bahnL[this.bahnL.length - 1], d = ((s % 1) + 1) % 1 * L;
    let i = 1; while (i < this.bahnL.length - 1 && this.bahnL[i] < d) i++;
    const a = this.bahn[i - 1], b = this.bahn[i], t = (d - this.bahnL[i - 1]) / Math.max(1e-6, this.bahnL[i] - this.bahnL[i - 1]);
    out.set(misch(a.x, b.x, t), misch(a.y, b.y, t), z);
    if (z > this.teil.koerper[0].z1) {
      const k = this.teil.koerper.find((q) => z <= q.z1 && z >= q.z0) ?? this.teil.koerper[this.teil.koerper.length - 1];
      const p = k.shape.getPointAt(((s % 1) + 1) % 1);
      if (p) { out.x = p.x; out.y = p.y; }
    }
    return out;
  }
  dispose() { this.koerper.forEach((k) => k.geometry.dispose()); this.mats.forEach((m) => m.dispose()); this.deckel.forEach((d) => { d.m.geometry.dispose(); (d.m.material as ShaderMaterial).dispose(); }); }
}

/** Leuchtender Schein, additiv. */
export function schein(farbe = ORANGE, groesse = 1) {
  const u = { uF: { value: new Color(farbe) }, uI: { value: 0 } };
  const m = new Mesh(new PlaneGeometry(groesse, groesse), new ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending,
    vertexShader: 'varying vec2 v;void main(){v=uv-.5;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy;gl_Position=projectionMatrix*c;}',
    fragmentShader: 'varying vec2 v;uniform vec3 uF;uniform float uI;void main(){float d=length(v)*2.;float a=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(uF*a*uI,a*uI);}',
  }));
  return { m, u };
}

/** Farbiger Grund: die nächste Farbe öffnet sich als Kreis über der alten. */
export function farbgrund() {
  const u = { uA: { value: new Color() }, uB: { value: new Color() }, uT: { value: 0 }, uM: { value: new Vector2(0.5, 0.5) }, uV: { value: 1 } };
  const m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 v;uniform vec3 uA,uB;uniform float uT,uV;uniform vec2 uM;
void main(){vec2 d=v-uM;d.x*=uV;float r=uT*(1.15+uV);float e=length(d);float w=fwidth(e);
  gl_FragColor=vec4(mix(uB,uA,uT<=0.?1.:smoothstep(r-w,r+w,e)),1.);
  #include <colorspace_fragment>
}`,
  }));
  m.renderOrder = -10; m.frustumCulled = false;
  return { m, u };
}
