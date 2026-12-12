/**
 * Editor-Oberfläche: baut Formulare aus schema.js, speichert automatisch,
 * steuert die Vorschau und das Veröffentlichen. Ohne Framework.
 */
import { SEITEN, GRUPPEN, MD, BEREICH_NAMEN } from '/schema.js';

const TOKEN = document.querySelector('meta[name="zw-token"]').content;
const VORSCHAU = document.querySelector('meta[name="zw-vorschau"]').content;
const $ = (s, r = document) => r.querySelector(s);

/* ---------- Kleine Helfer ---------- */

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return el;
}
/** Wie replaceChildren, lässt aber leere Einträge weg */
const setze = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false));
const api = async (pfad, opt = {}) => {
  const headers = { 'x-zw-token': TOKEN, ...(opt.headers ?? {}) };
  if (typeof opt.body === 'string') headers['Content-Type'] = 'application/json';
  const r = await fetch(pfad, { ...opt, headers });
  return r;
};
const apiJson = async (pfad, opt) => {
  const r = await api(pfad, opt);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.fehler || `Fehler ${r.status}`);
  return j;
};
let fragenAktiv = null;
const frage = (text, ja = 'Weiter') =>
  new Promise((resolve) => {
    const d = $('#frage');
    $('#frage-text').textContent = text;
    $('#frage-ja').textContent = ja;
    d.returnValue = '';
    fragenAktiv = resolve;
    d.showModal();
  });
$('#frage').addEventListener('close', () => { fragenAktiv?.($('#frage').returnValue === 'ja'); fragenAktiv = null; });

/* ---------- Daten und Speichern ---------- */

let alle = {};
const timer = {};
const offen = new Set();
const statusEl = $('#status');
const status = (art, text) => {
  statusEl.className = `status ${art}`;
  statusEl.querySelector('span').textContent = text;
};

function geaendert(datei) {
  offen.add(datei);
  status('laeuft', 'Speichert …');
  clearTimeout(timer[datei]);
  timer[datei] = setTimeout(() => speichern(datei), 650);
}
async function speichern(datei) {
  clearTimeout(timer[datei]);
  try {
    await apiJson(`/api/inhalte/${datei}`, { method: 'PUT', body: JSON.stringify(alle[datei]) });
    offen.delete(datei);
    if (!offen.size) status('ok', 'Alles gespeichert');
    nav();
    gitStandVeraltet = true;
  } catch (e) {
    status('fehler', `Nicht gespeichert: ${e.message}`);
  }
}
const allesSpeichern = () => Promise.all([...offen].map(speichern));
addEventListener('beforeunload', (e) => { if (offen.size) { allesSpeichern(); e.preventDefault(); } });
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); allesSpeichern(); }
});

/* ---------- Felder ---------- */

const optionen = (def) => (typeof def.options === 'function' ? def.options(alle) : def.options) ?? [];
let idZaehler = 0;
const neueId = () => `f${++idZaehler}`;

function tokenLeiste(def, feld) {
  if (!def.tokens?.length) return null;
  return h('div', { class: 'tokens', 'aria-label': 'Platzhalter einfügen' },
    def.tokens.map((t) => h('button', {
      type: 'button', text: t, title: `${t} einfügen`,
      onclick: () => {
        const a = feld.selectionStart ?? feld.value.length;
        const b = feld.selectionEnd ?? a;
        feld.setRangeText(t, a, b, 'end');
        feld.dispatchEvent(new Event('input', { bubbles: true }));
        feld.focus();
      },
    })));
}

function zaehler(def, feld) {
  if (!def.max) return null;
  const z = h('span', { class: 'zahl' });
  const upd = () => { z.textContent = `${feld.value.length}/${def.max}`; z.classList.toggle('zu-lang', feld.value.length > def.max); };
  feld.addEventListener('input', upd);
  upd();
  return z;
}

function feld(def, obj, ctx) {
  if (def.when && !def.when(obj)) return null;
  const id = neueId();
  const setzen = (v) => { obj[def.key] = v; ctx.aendern(); };
  const hint = def.hint ? h('p', { class: 'hint', text: def.hint }) : null;

  switch (def.type) {
    case 'info':
      return h('p', { class: `info${def.wichtig ? ' wichtig' : ''}`, text: def.text });

    case 'text':
    case 'textarea': {
      const el = def.type === 'text'
        ? h('input', { id, type: 'text', value: obj[def.key] ?? '', placeholder: def.placeholder, inputmode: def.inputmode, autocomplete: 'off', spellcheck: 'true' })
        : h('textarea', { id, rows: def.rows ?? 3, placeholder: def.placeholder, spellcheck: 'true' });
      if (def.type === 'textarea') el.value = obj[def.key] ?? '';
      el.addEventListener('input', () => setzen(el.value));
      let liste = null;
      if (def.vorschlaege) {
        liste = h('datalist', { id: `${id}-dl` }, [...new Set(def.vorschlaege(alle).filter(Boolean))].map((v) => h('option', { value: v })));
        el.setAttribute('list', `${id}-dl`);
      }
      return h('div', { class: 'f' },
        h('label', { for: id }, def.label ?? '', zaehler(def, el)),
        el, liste, tokenLeiste(def, el),
        def.md ? h('p', { class: 'hint', text: MD }) : null,
        hint);
    }

    case 'number': {
      const el = h('input', { id, type: 'number', value: obj[def.key] ?? '', min: def.min, max: def.max, step: def.step ?? 1, inputmode: 'numeric' });
      el.addEventListener('input', () => { if (el.value !== '') setzen(Number(el.value)); });
      return h('div', { class: 'f' }, h('label', { for: id, text: def.label }), el, hint);
    }

    case 'toggle': {
      const el = h('input', { id, type: 'checkbox', checked: obj[def.key] !== false && obj[def.key] !== undefined ? Boolean(obj[def.key]) : false });
      el.addEventListener('change', () => setzen(el.checked));
      return h('div', { class: 'f' },
        h('label', { class: 'schalter', for: id }, el, h('span', { class: 'knopf', 'aria-hidden': 'true' }),
          h('span', { class: 't' }, h('span', { text: def.label }), hint)));
    }

    case 'select': {
      const opts = optionen(def);
      const wert = obj[def.key] ?? '';
      if (wert && !opts.some(([v]) => v === wert)) opts.push([wert, wert]);
      const el = h('select', { id }, opts.map(([v, l]) => h('option', { value: v, text: l, selected: v === wert })));
      el.addEventListener('change', () => setzen(el.value));
      return h('div', { class: 'f' }, h('label', { for: id, text: def.label }), el, hint);
    }

    case 'color': {
      const wert = /^#[0-9a-f]{6}$/i.test(obj[def.key] ?? '') ? obj[def.key] : '#8a8f98';
      const farbe = h('input', { id, type: 'color', value: wert });
      const text = h('input', { type: 'text', value: obj[def.key] ?? '', 'aria-label': `${def.label} als Hex-Wert` });
      farbe.addEventListener('input', () => { text.value = farbe.value; setzen(farbe.value); });
      text.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(text.value)) farbe.value = text.value; setzen(text.value); });
      return h('div', { class: 'f' }, h('label', { for: id, text: def.label }), h('div', { class: 'farbe' }, farbe, text), hint);
    }

    case 'scale': {
      const knoepfe = [];
      for (let n = def.min; n <= def.max; n++) {
        const b = h('button', { type: 'button', text: def.labels ? def.labels[n - def.min] : String(n), 'aria-pressed': String(Number(obj[def.key]) === n) });
        b.addEventListener('click', () => { knoepfe.forEach((k) => k.setAttribute('aria-pressed', String(k === b))); setzen(n); });
        knoepfe.push(b);
      }
      return h('div', { class: 'f' }, h('span', { class: 'lbl', text: def.label }), h('div', { class: 'skala', role: 'group', 'aria-label': def.label }, knoepfe), hint);
    }

    case 'image':
      return bildFeld(def, obj, ctx, hint);

    case 'strings': {
      if (!Array.isArray(obj[def.key])) obj[def.key] = [];
      const arr = obj[def.key];
      const box = h('div', { class: 'strings' });
      const zeichnen = () => {
        setze(box, ...arr.map((wert, i) => {
          const el = h('input', { type: 'text', value: wert, 'aria-label': `${def.label} ${i + 1}` });
          el.addEventListener('input', () => { arr[i] = el.value; ctx.aendern(); });
          return h('div', { class: 'zeile' }, el,
            def.fixed ? null : h('button', { type: 'button', class: 'mini', text: '↑', title: 'Nach oben', disabled: i === 0, onclick: () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; ctx.aendern(); zeichnen(); } }),
            def.fixed ? null : h('button', { type: 'button', class: 'mini', text: '✕', title: 'Entfernen', onclick: () => { arr.splice(i, 1); ctx.aendern(); zeichnen(); } }));
        }));
        if (!def.fixed) box.append(h('button', { type: 'button', class: 'ghost small dazu', text: `+ ${def.neu ?? 'Hinzufügen'}`, onclick: () => { arr.push(''); ctx.aendern(); zeichnen(); box.querySelector('.zeile:last-of-type input')?.focus(); } }));
      };
      zeichnen();
      return h('div', { class: 'f' }, h('span', { class: 'lbl', text: def.label }), box, hint);
    }

    case 'group': {
      if (!obj[def.key] || typeof obj[def.key] !== 'object') obj[def.key] = {};
      const kinder = def.felder.map((f) => feld(f, obj[def.key], ctx));
      if (!def.label) return h('div', {}, kinder);
      const drei = def.felder.length === 3 && def.felder.every((f) => f.type === 'number');
      return h('fieldset', { class: `g${drei ? ' drei' : ''}` }, h('legend', { text: def.label }), def.hint ? h('p', { class: 'hint', text: def.hint }) : null, kinder);
    }

    case 'list':
      return listenFeld(def, obj, ctx);
  }
  return null;
}

function listenFeld(def, obj, ctx) {
  if (!Array.isArray(obj[def.key])) obj[def.key] = [];
  const arr = obj[def.key];
  const box = h('div', { class: 'liste' });
  const titel = (item) => (def.itemTitle ? def.itemTitle(item) : item.titel || item.name || 'Eintrag');
  const zeichnen = (aufIndex) => {
    const kinder = arr.map((item, i) => {
      const tt = h('span', { class: 'tt', text: titel(item) });
      const sub = { ...ctx, aendern: () => { tt.textContent = titel(item); ctx.aendern(); } };
      const schalter = def.aktiv || 'aktiv' in item && def.fixed
        ? (() => {
            const cb = h('input', { type: 'checkbox', checked: item.aktiv !== false, 'aria-label': `${titel(item)} anzeigen` });
            cb.addEventListener('click', (e) => e.stopPropagation());
            cb.addEventListener('change', () => { item.aktiv = cb.checked; det.classList.toggle('ist-aus', !cb.checked); ctx.aendern(); });
            const l = h('label', { class: 'schalter', title: 'Anzeigen' }, cb, h('span', { class: 'knopf', 'aria-hidden': 'true' }));
            l.addEventListener('click', (e) => e.stopPropagation());
            return l;
          })()
        : null;
      const knopf = (text, title, aktion, disabled = false, cls = '') =>
        h('button', { type: 'button', class: `mini ${cls}`, text, title, 'aria-label': title, disabled, onclick: (e) => { e.preventDefault(); e.stopPropagation(); aktion(); } });
      const det = h('details', { class: `eintrag${item.aktiv === false ? ' ist-aus' : ''}`, open: def.offen || i === aufIndex },
        h('summary', {},
          h('span', { class: 'pf', 'aria-hidden': 'true' }), tt, schalter,
          def.sortable ? knopf('↑', 'Nach oben', () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; ctx.aendern(); zeichnen(i - 1); }, i === 0) : null,
          def.sortable ? knopf('↓', 'Nach unten', () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; ctx.aendern(); zeichnen(i + 1); }, i === arr.length - 1) : null,
          def.fixed ? null : knopf('✕', 'Entfernen', async () => {
            if (await frage(`„${titel(item)}“ entfernen?`, 'Entfernen')) { arr.splice(i, 1); ctx.aendern(); zeichnen(); }
          }, false, 'weg')),
        (() => { const k = h('div', { class: 'koerper' }, def.item.map((f) => feld(f, item, sub))); k.hidden = !k.childElementCount; return k; })());
      return det;
    });
    setze(box,
      def.label ? h('div', { class: 'liste-kopf' }, h('h3', { text: def.label }), h('span', { class: 'hint', text: `${arr.length} ${arr.length === 1 ? 'Eintrag' : 'Einträge'}` })) : null,
      def.hint ? h('p', { class: 'hint', text: def.hint }) : null,
      ...kinder,
      def.fixed ? null : h('button', {
        type: 'button', class: 'ghost small dazu', text: '+ Hinzufügen',
        onclick: () => {
          springen = SEITEN.find((x) => x.id === aktuell)?.ziel ?? '';
          arr.push(def.neu ? def.neu() : {});
          ctx.aendern();
          zeichnen(arr.length - 1);
          box.querySelector('details[open]:last-of-type input, details[open]:last-of-type textarea')?.focus();
        },
      }),
    );
  };
  zeichnen();
  return box;
}

let bilderListe = null;
const bilderLaden = async () => (bilderListe = await apiJson('/api/bilder').catch(() => []));

function bildFeld(def, obj, ctx, hint) {
  const vs = h('div', { class: 'vs' });
  const name = h('span', { class: 'hint' });
  const wahl = h('select', { 'aria-label': 'Vorhandenes Bild wählen' });
  const datei = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/avif', hidden: true });
  const zeigen = () => {
    const n = obj[def.key] ?? '';
    vs.style.backgroundImage = n ? `url("/bilder/${encodeURIComponent(n)}")` : '';
    vs.textContent = n ? '' : 'kein Bild';
    name.textContent = n || '';
    setze(wahl, h('option', { value: '', text: 'Vorhandenes Bild wählen …' }), ...(bilderListe ?? []).map((b) => h('option', { value: b.name, text: b.name, selected: b.name === n })));
  };
  wahl.addEventListener('change', () => { obj[def.key] = wahl.value; ctx.aendern(); zeigen(); });
  datei.addEventListener('change', async () => {
    const f = datei.files?.[0];
    if (!f) return;
    status('laeuft', `Lade ${f.name} hoch …`);
    try {
      const r = await apiJson(`/api/bild?name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f, headers: { 'Content-Type': 'application/octet-stream' } });
      await bilderLaden();
      obj[def.key] = r.name;
      ctx.aendern();
      zeigen();
    } catch (e) {
      status('fehler', e.message);
    }
    datei.value = '';
  });
  const laden = bilderListe ? Promise.resolve() : bilderLaden();
  laden.then(zeigen);
  zeigen();
  return h('div', { class: 'f' },
    h('span', { class: 'lbl', text: def.label }),
    h('div', { class: 'bild' }, vs,
      h('div', { class: 'ctl' },
        h('div', { class: 'reihe' },
          h('button', { type: 'button', class: 'ghost small', text: 'Foto hochladen …', onclick: () => datei.click() }),
          h('button', { type: 'button', class: 'ghost small', text: 'Entfernen', onclick: () => { obj[def.key] = ''; ctx.aendern(); zeigen(); } })),
        wahl, name, datei)),
    hint);
}

/* ---------- Seiten ---------- */

const form = $('#form');
const navEl = $('#nav');
let aktuell = '';

const bereichItem = (id) => alle.bereiche?.bereiche?.find((b) => b.id === id);
const leerGrund = (id) => {
  if (id === 'projekte' && !(alle.projekte?.projekte ?? []).some((p) => p.aktiv !== false && p.titel?.trim())) return 'Noch kein Projekt mit Titel: Der Bereich bleibt unsichtbar, bis eins da ist.';
  if (id === 'stimmen' && !(alle.stimmen?.stimmen ?? []).some((s) => s.aktiv !== false && s.zitat?.trim() && s.name?.trim())) return 'Noch keine Bewertung mit Zitat und Name: Der Bereich bleibt unsichtbar, bis eine da ist.';
  if (id === 'faq' && !(alle.faq?.fragen ?? []).some((f) => f.aktiv !== false && f.frage?.trim())) return 'Keine Frage eingetragen.';
  return '';
};

function nav() {
  const link = (s) => {
    const b = s.bereich ? bereichItem(s.bereich) : null;
    const aus = b && (b.aktiv === false || leerGrund(s.bereich));
    return h('a', { href: `#${s.id}`, 'aria-current': s.id === aktuell ? 'page' : undefined }, h('span', { text: s.titel }), aus ? h('span', { class: 'aus', text: 'aus' }) : null);
  };
  setze(navEl,
    ...GRUPPEN.flatMap((g) => [h('h2', { text: g.titel }), ...g.seiten.map((id) => link(SEITEN.find((s) => s.id === id)))]),
    h('a', { href: '#veroeffentlichen', class: 'pub', 'aria-current': aktuell === 'veroeffentlichen' ? 'page' : undefined, text: 'Veröffentlichen' }),
  );
}

function bereichKarte(s) {
  const b = bereichItem(s.bereich);
  if (!b) return null;
  const grund = leerGrund(s.bereich);
  const cb = h('input', { type: 'checkbox', checked: b.aktiv !== false });
  const karte = h('div', { class: `bereich-karte${b.aktiv === false ? ' aus' : ''}` },
    h('label', { class: 'schalter' }, cb, h('span', { class: 'knopf', 'aria-hidden': 'true' }),
      h('span', { class: 't' }, h('strong', { text: `Bereich „${BEREICH_NAMEN[s.bereich]}“ auf der Seite zeigen` }),
        grund && b.aktiv !== false ? h('span', { class: 'hint', text: grund }) : h('span', { class: 'hint', text: 'Reihenfolge und Menü unter „Bereiche“.' }))));
  cb.addEventListener('change', () => {
    b.aktiv = cb.checked;
    karte.classList.toggle('aus', !cb.checked);
    if (cb.checked) springen = s.ziel;
    geaendert('bereiche');
  });
  return karte;
}

function seite(id) {
  if (id === 'veroeffentlichen') return veroeffentlichen();
  const s = SEITEN.find((x) => x.id === id) ?? SEITEN[0];
  aktuell = s.id;
  let obj = alle[s.datei];
  if (s.pfad) obj = obj[s.pfad] ??= {};
  const ctx = { aendern: () => geaendert(s.datei) };
  setze(form,
    h('div', { class: 'seite-kopf' }, h('h1', { text: s.titel }), s.text ? h('p', { text: s.text }) : null),
    s.bereich ? bereichKarte(s) : null,
    ...s.felder.map((f) => feld(f, obj, ctx)),
  );
  form.scrollTop = 0;
  nav();
  vorschauZiel(s.ziel);
}

/* ---------- Vorschau ---------- */

const app = $('#app');
const frame = $('#pv-frame');
const rahmen = $('#pv-rahmen');
let geraet = 1280;
let vorschauPfad = '/';
let vorschauBereit = false;
/** Nach dem nächsten Neuladen der Vorschau dorthin springen (z. B. wenn ein Bereich neu erscheint) */
let springen = '';
frame.addEventListener('load', () => {
  if (!springen) return;
  const ziel = springen;
  springen = '';
  setTimeout(() => { frame.src = VORSCHAU + (ziel.startsWith('/') ? ziel : `/${ziel}`); }, 150);
});

function skalieren() {
  const w = rahmen.clientWidth - 24;
  const hgt = rahmen.clientHeight;
  const s = Math.min(1, w / geraet);
  frame.style.width = `${geraet}px`;
  frame.style.height = `${hgt / s}px`;
  frame.style.transform = `translateX(-50%) scale(${s})`;
}
new ResizeObserver(skalieren).observe(rahmen);
document.querySelectorAll('[data-geraet]').forEach((b) => b.addEventListener('click', () => {
  geraet = Number(b.dataset.geraet);
  document.querySelectorAll('[data-geraet]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  skalieren();
}));
function vorschauZiel(ziel = '') {
  const url = ziel.startsWith('/') ? ziel : `/${ziel}`;
  const pfad = url.split('#')[0] || '/';
  $('#pv-tab').href = VORSCHAU + url;
  if (!vorschauBereit) { vorschauPfad = url; return; }
  if (pfad === vorschauPfad.split('#')[0] && frame.src) {
    frame.src = VORSCHAU + (url.includes('#') ? url : `${url}#`);
  } else {
    frame.src = VORSCHAU + url;
  }
  vorschauPfad = url;
}
$('#pv-neu').addEventListener('click', () => { frame.src = `${VORSCHAU}${vorschauPfad.split('#')[0]}?t=${Date.now()}${vorschauPfad.includes('#') ? `#${vorschauPfad.split('#')[1]}` : ''}`; });
$('#pv-an').addEventListener('click', (e) => {
  const schmal = matchMedia('(max-width: 900px)').matches;
  if (schmal) { app.classList.toggle('nur-pv'); e.currentTarget.setAttribute('aria-pressed', String(app.classList.contains('nur-pv'))); }
  else { app.classList.toggle('ohne-pv'); e.currentTarget.setAttribute('aria-pressed', String(!app.classList.contains('ohne-pv'))); }
  skalieren();
});
async function aufVorschauWarten() {
  const warte = $('#pv-warte');
  let gezeigt = '';
  for (;;) {
    const s = await apiJson('/api/status').catch(() => null);
    if (s?.vorschauBereit) break;
    if (s?.vorschauFehler && s.vorschauFehler !== gezeigt) {
      gezeigt = s.vorschauFehler;
      const nochmal = h('button', { type: 'button', class: 'ghost small', text: 'Erneut versuchen' });
      nochmal.addEventListener('click', async () => {
        nochmal.disabled = true;
        gezeigt = '';
        await apiJson('/api/vorschau/neustart', { method: 'POST' }).catch(() => {});
        setze(warte, 'Vorschau startet …');
      });
      setze(warte, h('div', { class: 'pv-fehler' },
        h('strong', { text: 'Die Vorschau lässt sich nicht starten.' }),
        h('pre', { text: s.vorschauFehler }),
        h('p', { text: 'Gespeichert wird trotzdem. Die Meldung steht auch im Terminal.' }),
        nochmal));
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  vorschauBereit = true;
  $('#pv-warte').hidden = true;
  frame.src = VORSCHAU + vorschauPfad;
  skalieren();
}

/* ---------- Veröffentlichen ---------- */

let gitStandVeraltet = true;
let zugang = {};

function strom(pfad, body, log) {
  return new Promise(async (resolve) => {
    try {
      const r = await api(pfad, { method: 'POST', body: JSON.stringify(body ?? {}) });
      if (!r.ok || !r.body) {
        const j = await r.json().catch(() => ({}));
        log.textContent += `${j.fehler || `Fehler ${r.status}`}\n`;
        return resolve({ ok: false, fehler: j.fehler });
      }
      const leser = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let alles = '';
      for (;;) {
        const { value, done } = await leser.read();
        if (done) break;
        alles += value;
        log.textContent = alles.replace(/\n__ENDE__ .*\n?$/, '');
        log.scrollTop = log.scrollHeight;
      }
      const m = alles.match(/__ENDE__ (.*)\s*$/);
      resolve(m ? JSON.parse(m[1]) : { ok: false });
    } catch (e) {
      log.textContent += `\n${e.message}\n`;
      resolve({ ok: false });
    }
  });
}

function veroeffentlichen() {
  aktuell = 'veroeffentlichen';
  nav();
  vorschauZiel('');
  const log = h('pre', { class: 'log', 'aria-live': 'polite' });
  const ergebnis = h('p', { class: 'ergebnis', hidden: true });
  const zeigeErgebnis = (art, text) => { ergebnis.hidden = false; ergebnis.className = `ergebnis ${art}`; ergebnis.textContent = text; };

  const prot = h('select', { id: 'z-prot' },
    h('option', { value: 'sftp', text: 'SFTP (empfohlen, verschlüsselt)' }),
    h('option', { value: 'ftps', text: 'FTPS (FTP mit Verschlüsselung)' }),
    h('option', { value: 'ftp', text: 'FTP (unverschlüsselt)' }));
  const host = h('input', { id: 'z-host', type: 'text', autocomplete: 'off', spellcheck: 'false' });
  const port = h('input', { id: 'z-port', type: 'number', min: 1, max: 65535 });
  const user = h('input', { id: 'z-user', type: 'text', autocomplete: 'username', spellcheck: 'false' });
  const pass = h('input', { id: 'z-pass', type: 'password', autocomplete: 'current-password' });
  const pfad = h('input', { id: 'z-pfad', type: 'text', spellcheck: 'false' });
  const merken = h('input', { type: 'checkbox' });
  const aufr = h('input', { type: 'checkbox' });
  const test = h('input', { type: 'checkbox' });
  const vergessen = h('button', { type: 'button', class: 'ghost small', text: 'Gemerktes Passwort löschen' });
  const schluessel = h('button', { type: 'button', class: 'ghost small', text: 'Server-Schlüssel vergessen', title: 'Nur nötig, wenn der Anbieter den SFTP-Schlüssel geändert hat' });
  schluessel.addEventListener('click', async () => {
    if (!(await frage('Den gemerkten Schlüssel des Servers vergessen?\nBeim nächsten Hochladen wird der neue Schlüssel übernommen. Nur tun, wenn der Anbieter ihn wirklich geändert hat.', 'Vergessen'))) return;
    await apiJson('/api/zugang/schluessel', { method: 'DELETE' });
    zeigeErgebnis('ok', 'Server-Schlüssel vergessen.');
  });
  const fuellen = () => {
    prot.value = zugang.protokoll ?? 'sftp';
    host.value = zugang.host ?? '';
    port.value = zugang.port ?? 22;
    user.value = zugang.benutzer ?? '';
    pfad.value = zugang.pfad ?? '/';
    aufr.checked = Boolean(zugang.aufraeumen);
    merken.checked = Boolean(zugang.passwortGemerkt);
    pass.placeholder = zugang.passwortGemerkt ? 'gemerkt, leer lassen' : '';
    vergessen.hidden = !zugang.passwortGemerkt;
  };
  prot.addEventListener('change', () => {
    const sftp = prot.value === 'sftp';
    if (['ssh.strato.de', 'ftp.strato.de', ''].includes(host.value)) host.value = sftp ? 'ssh.strato.de' : 'ftp.strato.de';
    if (['21', '22', ''].includes(port.value)) port.value = sftp ? '22' : '21';
  });
  vergessen.addEventListener('click', async () => {
    await apiJson('/api/zugang', { method: 'DELETE' });
    zugang.passwortGemerkt = false;
    fuellen();
  });

  const schalter = (cb, text, hinweis) => h('div', { class: 'f' }, h('label', { class: 'schalter' }, cb, h('span', { class: 'knopf', 'aria-hidden': 'true' }), h('span', { class: 't' }, h('span', { text }), hinweis ? h('span', { class: 'hint', text: hinweis }) : null)));
  const zeile = (id, label, el, hinweis) => h('div', { class: 'f' }, h('label', { for: id, text: label }), el, hinweis ? h('p', { class: 'hint', text: hinweis }) : null);

  const knopfAlles = h('button', { type: 'button', class: 'primary', text: 'Bauen und hochladen' });
  const knopfBauen = h('button', { type: 'button', class: 'ghost', text: 'Nur bauen' });

  const bauen = async () => {
    await allesSpeichern();
    ergebnis.hidden = true;
    log.textContent = '';
    const r = await strom('/api/bauen', {}, log);
    if (!r.ok) { zeigeErgebnis('fehler', 'Bauen hat nicht geklappt. Die Meldung steht unten.'); return null; }
    if (!r.pruefung || r.platzhalter) zeigeErgebnis('warn', [r.pruefung ? '' : 'Die Prüfung hat Hinweise gefunden.', r.platzhalter ? `${r.platzhalter} Platzhalter [TODO] sind noch offen.` : ''].filter(Boolean).join(' '));
    else zeigeErgebnis('ok', 'Gebaut und geprüft, alles in Ordnung.');
    return r;
  };
  const hochladen = async () => {
    if (!host.value.trim() || !user.value.trim() || (!pass.value && !zugang.passwortGemerkt)) {
      zeigeErgebnis('fehler', 'Bitte Server, Benutzer und Passwort angeben.');
      (host.value ? (user.value ? pass : user) : host).focus();
      return;
    }
    const r = await strom('/api/hochladen', {
      protokoll: prot.value, host: host.value, port: Number(port.value), benutzer: user.value, passwort: pass.value, pfad: pfad.value,
      passwortMerken: merken.checked, aufraeumen: aufr.checked, testlauf: test.checked,
    }, log);
    if (r.ok) {
      zeigeErgebnis('ok', r.testlauf ? 'Testlauf fertig: Es wurde nichts verändert. Liste unten.' : `Online! ${r.hochgeladen} Dateien hochgeladen${r.geloescht ? `, ${r.geloescht} entfernt` : ''}.`);
      zugang = { ...zugang, protokoll: prot.value, host: host.value, port: Number(port.value), benutzer: user.value, pfad: pfad.value, aufraeumen: aufr.checked, passwortGemerkt: merken.checked && (Boolean(pass.value) || zugang.passwortGemerkt) };
      pass.value = '';
      fuellen();
    } else {
      zeigeErgebnis('fehler', r.fehler || 'Hochladen hat nicht geklappt. Die Meldung steht unten.');
    }
  };
  const sperren = (an) => [knopfAlles, knopfBauen].forEach((b) => (b.disabled = an));
  knopfBauen.addEventListener('click', async () => { sperren(true); await bauen(); sperren(false); });
  knopfAlles.addEventListener('click', async () => {
    sperren(true);
    try {
      const r = await bauen();
      if (!r) return;
      if (r.platzhalter && !(await frage(`Es sind noch ${r.platzhalter} Platzhalter [TODO] offen, zum Beispiel im Impressum.\nTrotzdem hochladen?`, 'Trotzdem hochladen'))) return;
      if (!r.pruefung && !(await frage('Die Prüfung hat Hinweise gefunden (siehe unten). Trotzdem hochladen?', 'Trotzdem hochladen'))) return;
      await hochladen();
    } finally {
      sperren(false);
    }
  });

  // Git
  const gitBox = h('div');
  const nachricht = h('input', { type: 'text', placeholder: 'Inhalte aktualisiert', 'aria-label': 'Beschreibung der Änderung' });
  const pushen = h('input', { type: 'checkbox', checked: true });
  const gitLaden = async () => {
    const g = await apiJson('/api/git').catch(() => ({ verfuegbar: false }));
    gitStandVeraltet = false;
    if (!g.verfuegbar) { setze(gitBox, h('p', { class: 'hint', text: 'Kein Git gefunden. Die Inhalte liegen trotzdem sicher in inhalte/.' })); return; }
    setze(gitBox, 
      h('p', { class: 'hint', text: `Zweig ${g.zweig}. ${g.geaendert.length ? `${g.geaendert.length} geänderte Dateien:` : 'Alles gesichert.'}${g.ungepusht ? ` ${g.ungepusht} Commit(s) noch nicht gepusht.` : ''}` }),
      g.geaendert.length ? h('ul', { class: 'git-liste' }, g.geaendert.map((f) => h('li', { text: f }))) : null,
    );
  };
  const knopfGit = h('button', { type: 'button', class: 'ghost', text: 'In Git sichern' });
  knopfGit.addEventListener('click', async () => {
    await allesSpeichern();
    ergebnis.hidden = true;
    log.textContent = '';
    const r = await strom('/api/git/sichern', { nachricht: nachricht.value, pushen: pushen.checked }, log);
    zeigeErgebnis(r.ok ? 'ok' : 'fehler', r.ok ? 'In Git gesichert.' : 'Git meldet einen Fehler, siehe unten.');
    nachricht.value = '';
    gitLaden();
  });
  const knopfVerwerfen = h('button', { type: 'button', class: 'danger small', text: 'Ungesicherte Änderungen verwerfen' });
  knopfVerwerfen.addEventListener('click', async () => {
    if (!(await frage('Alle Änderungen an den Inhalten seit dem letzten Sichern in Git verwerfen?\nHochgeladene Fotos bleiben erhalten.', 'Verwerfen'))) return;
    await apiJson('/api/git/verwerfen', { method: 'POST' });
    alle = await apiJson('/api/inhalte');
    gitLaden();
    zeigeErgebnis('ok', 'Verworfen. Der letzte gesicherte Stand ist wieder da.');
  });

  setze(form,
    h('div', { class: 'seite-kopf' }, h('h1', { text: 'Veröffentlichen' }), h('p', { text: 'Baut die fertige Seite aus Ihren Inhalten und lädt sie auf den Webspace. Hochgeladen wird nur, was sich geändert hat.' })),
    h('section', { class: 'karte' },
      h('h2', { text: 'Zugang zum Webspace' }),
      h('p', { text: 'Die Daten stehen im Strato-Kundenbereich unter Hosting, SFTP/FTP-Zugang. Sie bleiben auf diesem Rechner in .editor/ und gehen nicht ins Git.' }),
      zeile('z-prot', 'Protokoll', prot),
      h('div', { class: 'zwei' }, zeile('z-host', 'Server', host), zeile('z-port', 'Port', port)),
      zeile('z-user', 'Benutzer', user),
      zeile('z-pass', 'Passwort', pass),
      zeile('z-pfad', 'Zielordner auf dem Webspace', pfad, 'Der Ordner, auf den die Domain zeigt, z. B. / oder /zirbelwerk.'),
      schalter(merken, 'Passwort auf diesem Rechner merken', 'Liegt dann unverschlüsselt in .editor/zugang.json. Nur auf dem eigenen Rechner einschalten.'),
      schalter(aufr, 'Alte Dateien entfernen', 'Löscht Dateien, die früher von hier hochgeladen wurden und nicht mehr gebraucht werden. Andere Dateien bleiben unberührt.'),
      schalter(test, 'Nur testen', 'Verbindet sich und zeigt, was passieren würde, ohne etwas zu ändern.'),
      h('div', { class: 'reihe' }, vergessen, schluessel)),
    h('div', { class: 'reihe' }, knopfAlles, knopfBauen),
    ergebnis,
    log,
    h('section', { class: 'karte' },
      h('h2', { text: 'Änderungen in Git sichern' }),
      h('p', { text: 'Sichert den Stand der Inhalte im Repository, damit nichts verloren geht und andere Rechner ihn bekommen.' }),
      gitBox,
      h('div', { class: 'f' }, h('label', { text: 'Was wurde geändert? (optional)' }), nachricht),
      schalter(pushen, 'Danach pushen'),
      h('div', { class: 'reihe' }, knopfGit, knopfVerwerfen)),
  );
  fuellen();
  gitLaden();
  form.scrollTop = 0;
}

/* ---------- Start ---------- */

$('#zu-veroeff').addEventListener('click', () => (location.hash = 'veroeffentlichen'));
$('#nav-auf').addEventListener('click', () => navEl.classList.toggle('auf'));
navEl.addEventListener('click', (e) => { if (e.target.closest('a')) navEl.classList.remove('auf'); });
addEventListener('hashchange', () => seite(location.hash.slice(1)));

(async () => {
  try {
    const [daten, st] = await Promise.all([apiJson('/api/inhalte'), apiJson('/api/status')]);
    alle = daten;
    zugang = st.zugang ?? {};
    status('ok', 'Alles gespeichert');
    seite(location.hash.slice(1) || 'allgemein');
    aufVorschauWarten();
  } catch (e) {
    status('fehler', e.message);
  }
})();
