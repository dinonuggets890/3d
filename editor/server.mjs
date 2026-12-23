#!/usr/bin/env node
/**
 * Editor für die Zirbelwerk-Seite. Start: npm run editor
 *
 * Läuft nur auf diesem Rechner (127.0.0.1). Bearbeitet die Dateien in inhalte/,
 * zeigt daneben eine Live-Vorschau (Astro dev), baut die Seite und lädt sie per
 * SFTP, FTPS oder FTP hoch. Zugangsdaten bleiben in einem Ordner des Benutzers
 * außerhalb des Projekts (siehe PRIVAT), also auch nicht in Git oder Dropbox.
 */
import http from 'node:http';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, existsSync, readdirSync, statSync, mkdirSync, unlinkSync, chmodSync, copyFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hochladen } from './deploy.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INHALTE = path.join(ROOT, 'inhalte');
const BILDER = path.join(INHALTE, 'bilder');
const UI = path.join(ROOT, 'editor', 'ui');
const WIN = process.platform === 'win32';
/** Zugangsdaten und Server-Schlüssel: pro Benutzer, nicht im Projektordner */
const PRIVAT = process.env.EDITOR_DATEN || (WIN
  ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Zirbelwerk-Editor')
  : process.platform === 'darwin'
    ? path.join(os.homedir(), 'Library', 'Application Support', 'Zirbelwerk-Editor')
    : path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'zirbelwerk-editor'));
const ZUGANG = path.join(PRIVAT, 'zugang.json');
const HOSTS = path.join(PRIVAT, 'hosts.json');
const DIST = path.join(ROOT, 'dist');
const ASTRO = path.join(ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs');

const PORT = Number(process.env.EDITOR_PORT || 4400);
const VORSCHAU_PORT = Number(process.env.EDITOR_VORSCHAU_PORT || 4401);
const HOST = '127.0.0.1';
const TOKEN = randomBytes(24).toString('hex');
const DATEIEN = ['allgemein', 'bereiche', 'start', 'leistungen', 'ablauf', 'material', 'projekte', 'stimmen', 'ueber', 'faq', 'anfrage', 'rechtliches'];
const BILD_ENDUNG = /\.(jpe?g|png|webp|avif)$/i;
const MAX_BILD = 25 * 1024 * 1024;
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2' };

/* ---------- Voraussetzungen ---------- */

const umgebung = (name, wert) => (WIN ? `$env:${name}=${wert}; npm run editor` : `${name}=${wert} npm run editor`);
// npm schreibt node_modules/.package-lock.json erst, wenn die Installation durchgelaufen ist
if (!existsSync(ASTRO) || !existsSync(path.join(ROOT, 'node_modules', '.package-lock.json'))) {
  console.error(`
  Die Pakete fehlen oder sind nur halb installiert. Bitte im Projektordner ausführen:  npm ci
${/[\\/]dropbox[\\/]/i.test(ROOT) ? `
  Das Projekt liegt in Dropbox. Bricht npm ci mit EBUSY oder EPERM ab, hält Dropbox
  gerade Dateien fest: Synchronisierung pausieren und npm ci wiederholen, oder das
  Projekt in einen Ordner außerhalb von Dropbox legen (siehe README, Abschnitt Editor).
` : ''}`);
  process.exit(1);
}
{
  const teile = (v) => (String(v).match(/(\d+)\.(\d+)\.(\d+)/)?.slice(1) ?? []).map(Number);
  let mindest = [];
  try { mindest = teile(JSON.parse(readFileSync(path.join(ROOT, 'node_modules', 'astro', 'package.json'), 'utf8')).engines?.node); } catch {}
  const ist = teile(process.versions.node);
  if (mindest.length === 3 && (ist[0] - mindest[0] || ist[1] - mindest[1] || ist[2] - mindest[2]) < 0) {
    console.error(`
  Node ${process.versions.node} ist zu alt. Die Seite (Astro) braucht Node ${mindest.join('.')} oder neuer.

  1. Die aktuelle LTS-Version von https://nodejs.org installieren${WIN ? `
     (oder in PowerShell: winget install OpenJS.NodeJS.LTS)` : ''}.
  2. Das Terminal schließen, neu öffnen und prüfen: node -v
  3. Im Projektordner: npm ci, danach npm run editor
`);
    process.exit(1);
  }
}

// Früher lagen die Zugangsdaten in .editor/ im Projekt: einmalig umziehen
{
  const alt = path.join(ROOT, '.editor');
  if (existsSync(alt) && !existsSync(PRIVAT)) {
    try {
      mkdirSync(PRIVAT, { recursive: true, mode: 0o700 });
      for (const f of readdirSync(alt)) { copyFileSync(path.join(alt, f), path.join(PRIVAT, f)); try { chmodSync(path.join(PRIVAT, f), 0o600); } catch {} }
      rmSync(alt, { recursive: true, force: true });
    } catch (e) { console.error(`Konnte .editor/ nicht nach ${PRIVAT} verschieben: ${e.message}`); }
  }
}

let gespeichertUm = Date.now();
let gebaut = null; // { um, ok, pruefung, platzhalter }
let beschaeftigt = '';

/* ---------- Hilfen ---------- */

const json = (res, code, data) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
};
const lesen = (req, max = 4 * 1024 * 1024) =>
  new Promise((resolve, reject) => {
    const teile = [];
    let n = 0;
    req.on('data', (c) => {
      n += c.length;
      if (n > max) { reject(Object.assign(new Error('Zu groß'), { code: 413 })); req.destroy(); return; }
      teile.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(teile)));
    req.on('error', reject);
  });
const warten = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const schreibenAtomar = (datei, inhalt, mode) => {
  const tmp = `${datei}.${process.pid}.tmp`;
  writeFileSync(tmp, inhalt, mode ? { mode } : undefined);
  // Unter Windows halten Dropbox, Virenscanner oder die Vorschau die Datei manchmal kurz fest
  for (let i = 0; ; i++) {
    try { renameSync(tmp, datei); return; } catch (e) {
      if (i >= 20 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) {
        try { unlinkSync(tmp); } catch {}
        throw e;
      }
      warten(Math.min(200, 25 * (i + 1)));
    }
  }
};
const bildName = (roh) => {
  const ext = (path.extname(roh || '').toLowerCase() || '.jpg').replace('.jpeg', '.jpg');
  const stamm = path.basename(roh || 'bild', path.extname(roh || ''))
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'bild';
  let name = `${stamm}${ext}`;
  for (let i = 2; existsSync(path.join(BILDER, name)); i++) name = `${stamm}-${i}${ext}`;
  return name;
};
const sicherImOrdner = (ordner, name) => {
  const p = path.resolve(ordner, name);
  return p.startsWith(ordner + path.sep) ? p : null;
};

/** Startet einen Befehl und schreibt die Ausgabe in den Antwort-Strom. */
const ausfuehren = (res, cmd, args, opts = {}) =>
  new Promise((resolve) => {
    const p = spawn(cmd, args, { cwd: ROOT, env: opts.env ?? process.env, shell: false });
    const raus = (d) => res.write(d.toString().replace(/\x1b\[[0-9;]*m/g, ''));
    p.stdout.on('data', raus);
    p.stderr.on('data', raus);
    p.on('error', (e) => { res.write(`\n${e.message}\n`); resolve(1); });
    p.on('close', (code) => resolve(code ?? 1));
  });
const strom = (res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  return (ergebnis) => res.end(`\n__ENDE__ ${JSON.stringify(ergebnis)}\n`);
};
const git = (args) =>
  new Promise((resolve) => {
    const p = spawn('git', args, { cwd: ROOT });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('error', () => resolve({ code: 1, out: 'git nicht gefunden' }));
    p.on('close', (code) => resolve({ code, out }));
  });

/* ---------- Zugangsdaten ---------- */

const STANDARD = { protokoll: 'sftp', host: 'ssh.strato.de', port: 22, benutzer: '', pfad: '/', aufraeumen: false };
const zugangLesen = () => {
  try { return { ...STANDARD, ...JSON.parse(readFileSync(ZUGANG, 'utf8')) }; } catch { return { ...STANDARD }; }
};
const zugangSpeichern = (z) => {
  mkdirSync(PRIVAT, { recursive: true, mode: 0o700 });
  schreibenAtomar(ZUGANG, JSON.stringify(z, null, 2), 0o600);
  try { chmodSync(ZUGANG, 0o600); } catch {}
};

/* ---------- Live-Vorschau (Astro dev) ---------- */

let vorschau = null;
let vorschauBereit = false;
let vorschauFehler = '';
let fehlstarts = 0;
const ohneFarben = (t) => t.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '');
const einruecken = (t) => t.split('\n').map((z) => `    ${z}`).join('\n');
function vorschauStarten() {
  const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' };
  delete env.ASTRO_BASE;
  delete env.PUBLIC_PREVIEW;
  const gestartet = Date.now();
  let ausgabe = '';
  let falscherPort = '';
  vorschau = spawn(process.execPath, [ASTRO, 'dev', '--host', HOST, '--port', String(VORSCHAU_PORT), '--ignore-lock'], { cwd: ROOT, env });
  const merk = (d) => {
    const t = ohneFarben(d.toString());
    ausgabe = (ausgabe + t).slice(-6000);
    const port = t.match(/Local\s+https?:\/\/[^\s:]+:(\d+)/)?.[1];
    if (port && Number(port) !== VORSCHAU_PORT) {
      // Astro weicht auf einen anderen Port aus, den die Editor-Seite nicht einbinden darf
      falscherPort = port;
      vorschau.kill();
      return;
    }
    if (/ready in|Local\s/i.test(t)) { vorschauBereit = true; vorschauFehler = ''; fehlstarts = 0; }
    if (process.env.EDITOR_DEBUG) process.stdout.write(`[vorschau] ${t}`);
  };
  vorschau.stdout.on('data', merk);
  vorschau.stderr.on('data', merk);
  vorschau.on('close', (code) => {
    vorschauBereit = false;
    if (beenden) return;
    const hinweis = /Cannot find (package|module)|ERR_MODULE_NOT_FOUND/i.test(ausgabe)
      ? 'Die Pakete sind unvollständig. Editor beenden (Strg+C), npm ci ausführen und neu starten.'
      : /EBUSY|EPERM|resource busy/i.test(ausgabe)
        ? 'Eine Datei ist gesperrt, meist durch Dropbox oder einen Virenscanner. Synchronisierung pausieren und erneut versuchen.'
        : '';
    const grund = falscherPort
      ? `Port ${VORSCHAU_PORT} ist schon belegt. Das Programm dort beenden oder einen anderen Port wählen:\n${umgebung('EDITOR_VORSCHAU_PORT', VORSCHAU_PORT + 10)}`
      : [ausgabe.trim().split('\n').filter((z) => z.trim()).slice(-15).join('\n') || `Beendet mit Code ${code}.`, hinweis].filter(Boolean).join('\n\n');
    fehlstarts = falscherPort ? 3 : Date.now() - gestartet < 30000 ? fehlstarts + 1 : 1;
    if (fehlstarts >= 3) {
      vorschauFehler = grund;
      console.error(`\nDie Vorschau lässt sich nicht starten:\n\n${einruecken(grund)}\n\nDer Editor läuft weiter, nur ohne Vorschau.\n`);
      return;
    }
    console.log(`Vorschau beendet (Code ${code}). Starte neu …`);
    setTimeout(vorschauStarten, 1500);
  });
}
let beenden = false;
const aufraeumen = () => { beenden = true; vorschau?.kill(); process.exit(0); };
process.on('SIGINT', aufraeumen);
process.on('SIGTERM', aufraeumen);

/* ---------- API ---------- */

async function api(req, res, url) {
  const p = url.pathname;
  const m = req.method;

  if (p === '/api/status' && m === 'GET') {
    const { passwort, ...z } = zugangLesen();
    return json(res, 200, {
      vorschau: `http://${HOST}:${VORSCHAU_PORT}`,
      vorschauBereit,
      vorschauFehler,
      gebaut,
      gespeichertUm,
      beschaeftigt,
      zugang: { ...z, passwortGemerkt: Boolean(passwort) },
    });
  }

  if (p === '/api/vorschau/neustart' && m === 'POST') {
    if (vorschauFehler) { vorschauFehler = ''; fehlstarts = 0; vorschauStarten(); }
    return json(res, 200, { ok: true });
  }

  if (p === '/api/inhalte' && m === 'GET') {
    const alle = {};
    for (const d of DATEIEN) alle[d] = JSON.parse(readFileSync(path.join(INHALTE, `${d}.json`), 'utf8'));
    return json(res, 200, alle);
  }

  const datei = p.match(/^\/api\/inhalte\/([a-z]+)$/)?.[1];
  if (datei && m === 'PUT') {
    if (!DATEIEN.includes(datei)) return json(res, 404, { fehler: 'Unbekannte Datei' });
    let daten;
    try { daten = JSON.parse((await lesen(req)).toString('utf8')); } catch { return json(res, 400, { fehler: 'Ungültiges JSON' }); }
    if (!daten || typeof daten !== 'object' || Array.isArray(daten)) return json(res, 400, { fehler: 'Erwartet ein Objekt' });
    schreibenAtomar(path.join(INHALTE, `${datei}.json`), `${JSON.stringify(daten, null, 2)}\n`);
    gespeichertUm = Date.now();
    return json(res, 200, { ok: true, um: gespeichertUm });
  }

  if (p === '/api/bilder' && m === 'GET') {
    mkdirSync(BILDER, { recursive: true });
    const benutzt = DATEIEN.map((d) => readFileSync(path.join(INHALTE, `${d}.json`), 'utf8')).join('\n');
    const liste = readdirSync(BILDER)
      .filter((f) => BILD_ENDUNG.test(f))
      .map((f) => ({ name: f, groesse: statSync(path.join(BILDER, f)).size, benutzt: benutzt.includes(`"${f}"`) }));
    return json(res, 200, liste);
  }

  if (p === '/api/bild' && m === 'POST') {
    const roh = url.searchParams.get('name') || 'bild.jpg';
    if (!BILD_ENDUNG.test(roh)) return json(res, 400, { fehler: 'Nur JPG, PNG, WebP oder AVIF.' });
    let daten;
    try { daten = await lesen(req, MAX_BILD); } catch (e) { return json(res, e.code === 413 ? 413 : 400, { fehler: 'Das Bild ist größer als 25 MB.' }); }
    const kopf = daten.subarray(0, 12);
    const echt =
      (kopf[0] === 0xff && kopf[1] === 0xd8) ||
      kopf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ||
      (kopf.subarray(0, 4).toString() === 'RIFF' && kopf.subarray(8, 12).toString() === 'WEBP') ||
      kopf.subarray(4, 12).toString().startsWith('ftypavi');
    if (!echt) return json(res, 400, { fehler: 'Die Datei sieht nicht wie ein Bild aus.' });
    mkdirSync(BILDER, { recursive: true });
    const name = bildName(roh);
    writeFileSync(path.join(BILDER, name), daten);
    return json(res, 200, { name });
  }

  const loeschBild = p.match(/^\/api\/bild\/([^/]+)$/)?.[1];
  if (loeschBild && m === 'DELETE') {
    const name = decodeURIComponent(loeschBild);
    const ziel = sicherImOrdner(BILDER, name);
    if (!ziel || !BILD_ENDUNG.test(name) || !existsSync(ziel)) return json(res, 404, { fehler: 'Nicht gefunden' });
    const benutzt = DATEIEN.some((d) => readFileSync(path.join(INHALTE, `${d}.json`), 'utf8').includes(`"${name}"`));
    if (benutzt) return json(res, 409, { fehler: 'Das Bild wird noch verwendet.' });
    unlinkSync(ziel);
    return json(res, 200, { ok: true });
  }

  if (p === '/api/zugang' && m === 'DELETE') {
    const { passwort, ...rest } = zugangLesen();
    zugangSpeichern(rest);
    return json(res, 200, { ok: true });
  }
  if (p === '/api/zugang/schluessel' && m === 'DELETE') {
    if (existsSync(HOSTS)) unlinkSync(HOSTS);
    return json(res, 200, { ok: true });
  }

  if (p === '/api/bauen' && m === 'POST') {
    if (beschaeftigt) return json(res, 409, { fehler: `Läuft schon: ${beschaeftigt}` });
    beschaeftigt = 'Bauen';
    const ende = strom(res);
    const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' };
    delete env.ASTRO_BASE;
    delete env.PUBLIC_PREVIEW;
    const start = Date.now();
    try {
      res.write('Baue die Seite …\n');
      const code = await ausfuehren(res, process.execPath, [ASTRO, 'build'], { env });
      if (code !== 0) { gebaut = null; return ende({ ok: false }); }
      res.write('\nPrüfe die Seiten …\n');
      const pruefung = await ausfuehren(res, process.execPath, [path.join(ROOT, 'scripts', 'check.mjs')], { env });
      const platzhalter = readdirSync(DIST).filter((f) => f.endsWith('.html'))
        .reduce((n, f) => n + (readFileSync(path.join(DIST, f), 'utf8').match(/\[TODO[^\]]*\]/g) ?? []).length, 0);
      gebaut = { um: Date.now(), start, ok: true, pruefung: pruefung === 0, platzhalter };
      res.write(`\nFertig in ${((Date.now() - start) / 1000).toFixed(1)} s.${platzhalter ? ` ${platzhalter} offene Platzhalter [TODO].` : ''}\n`);
      return ende(gebaut);
    } finally {
      beschaeftigt = '';
    }
  }

  if (p === '/api/hochladen' && m === 'POST') {
    if (beschaeftigt) return json(res, 409, { fehler: `Läuft schon: ${beschaeftigt}` });
    let b;
    try { b = JSON.parse((await lesen(req)).toString('utf8')); } catch { return json(res, 400, { fehler: 'Ungültige Anfrage' }); }
    if (!gebaut || gebaut.start < gespeichertUm) return json(res, 409, { fehler: 'Bitte zuerst neu bauen: Seit dem letzten Bauen wurde etwas geändert.' });
    const alt = zugangLesen();
    const z = {
      protokoll: ['sftp', 'ftps', 'ftp'].includes(b.protokoll) ? b.protokoll : 'sftp',
      host: String(b.host || '').trim(),
      port: Number(b.port) || (b.protokoll === 'sftp' ? 22 : 21),
      benutzer: String(b.benutzer || '').trim(),
      passwort: String(b.passwort || '') || alt.passwort || '',
      pfad: String(b.pfad || '/').trim() || '/',
    };
    if (!z.host || !z.benutzer || !z.passwort) return json(res, 400, { fehler: 'Server, Benutzer und Passwort angeben.' });
    if (!/^[a-z0-9.-]+$/i.test(z.host)) return json(res, 400, { fehler: 'Der Servername sieht nicht richtig aus.' });
    const merken = { protokoll: z.protokoll, host: z.host, port: z.port, benutzer: z.benutzer, pfad: z.pfad, aufraeumen: Boolean(b.aufraeumen) };
    if (b.passwortMerken) merken.passwort = z.passwort;
    zugangSpeichern(merken);

    beschaeftigt = 'Hochladen';
    const ende = strom(res);
    const log = (t) => res.write(`${t}\n`);
    try {
      const r = await hochladen({ dist: DIST, z, opt: { aufraeumen: Boolean(b.aufraeumen), testlauf: Boolean(b.testlauf) }, log, hostsDatei: HOSTS });
      log(r.testlauf ? '' : `\nFertig: ${r.hochgeladen} Dateien hochgeladen${r.geloescht ? `, ${r.geloescht} entfernt` : ''}.`);
      return ende({ ok: true, ...r });
    } catch (e) {
      const t = String(e?.message || e);
      const hinweis = /auth|login|530|password|permission denied/i.test(t)
        ? ' Benutzer oder Passwort stimmen nicht.'
        : /ENOTFOUND|getaddrinfo/i.test(t) ? ' Der Server wurde nicht gefunden.'
        : /ECONNREFUSED|timed? ?out|ETIMEDOUT/i.test(t) ? ' Der Server antwortet nicht. Protokoll und Port prüfen.'
        : '';
      log(`\nFehler: ${t}${hinweis ? `\n${hinweis.trim()}` : ''}`);
      return ende({ ok: false });
    } finally {
      beschaeftigt = '';
    }
  }

  if (p === '/api/git' && m === 'GET') {
    const [st, br, ahead] = await Promise.all([
      git(['status', '--porcelain', '--', 'inhalte']),
      git(['rev-parse', '--abbrev-ref', 'HEAD']),
      git(['rev-list', '--count', '@{u}..HEAD']),
    ]);
    if (st.code !== 0) return json(res, 200, { verfuegbar: false });
    return json(res, 200, {
      verfuegbar: true,
      zweig: br.out.trim(),
      geaendert: st.out.split('\n').filter(Boolean).map((l) => l.slice(3)),
      ungepusht: ahead.code === 0 ? Number(ahead.out.trim()) || 0 : null,
    });
  }

  if (p === '/api/git/sichern' && m === 'POST') {
    if (beschaeftigt) return json(res, 409, { fehler: `Läuft schon: ${beschaeftigt}` });
    let b = {};
    try { b = JSON.parse((await lesen(req)).toString('utf8') || '{}'); } catch {}
    const nachricht = String(b.nachricht || '').trim().slice(0, 200) || 'Inhalte aktualisiert';
    beschaeftigt = 'Git';
    const ende = strom(res);
    try {
      let code = await ausfuehren(res, 'git', ['add', '--', 'inhalte']);
      const st = await git(['diff', '--cached', '--quiet', '--', 'inhalte']);
      if (code === 0 && st.code !== 0) code = await ausfuehren(res, 'git', ['commit', '-m', nachricht, '--', 'inhalte']);
      else if (code === 0) res.write('Nichts Neues zu sichern.\n');
      if (code === 0 && b.pushen) { res.write('\nPushe …\n'); code = await ausfuehren(res, 'git', ['push']); }
      return ende({ ok: code === 0 });
    } finally {
      beschaeftigt = '';
    }
  }

  if (p === '/api/git/verwerfen' && m === 'POST') {
    const r = await git(['checkout', '--', 'inhalte']);
    gespeichertUm = Date.now();
    return json(res, r.code === 0 ? 200 : 500, { ok: r.code === 0, ausgabe: r.out });
  }

  return json(res, 404, { fehler: 'Nicht gefunden' });
}

/* ---------- Server ---------- */

const server = http.createServer(async (req, res) => {
  try {
    // Nur Aufrufe an diesen Rechner (Schutz gegen DNS-Rebinding)
    const host = (req.headers.host || '').toLowerCase();
    if (host !== `127.0.0.1:${PORT}` && host !== `localhost:${PORT}`) { res.writeHead(403); return res.end('Verboten'); }
    const url = new URL(req.url, `http://${host}`);
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');

    if (url.pathname.startsWith('/api/')) {
      if (req.headers['x-zw-token'] !== TOKEN) return json(res, 403, { fehler: 'Bitte den Editor neu laden.' });
      const origin = req.headers.origin;
      if (origin && origin !== `http://${host}`) return json(res, 403, { fehler: 'Verboten' });
      return await api(req, res, url);
    }

    if (url.pathname.startsWith('/bilder/')) {
      const ziel = sicherImOrdner(BILDER, decodeURIComponent(url.pathname.slice(8)));
      if (!ziel || !existsSync(ziel)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPEN[path.extname(ziel).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      return res.end(readFileSync(ziel));
    }

    if (url.pathname === '/schema.js') {
      res.writeHead(200, { 'Content-Type': TYPEN['.js'], 'Cache-Control': 'no-store' });
      return res.end(readFileSync(path.join(ROOT, 'editor', 'schema.js')));
    }
    if (url.pathname === '/schrift.woff2') {
      res.writeHead(200, { 'Content-Type': TYPEN['.woff2'], 'Cache-Control': 'max-age=86400' });
      return res.end(readFileSync(path.join(ROOT, 'src', 'assets', 'fonts', 'dm-sans.woff2')));
    }

    const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const datei = sicherImOrdner(UI, name);
    if (!datei || !existsSync(datei) || !statSync(datei).isFile()) { res.writeHead(404); return res.end('Nicht gefunden'); }
    let inhalt = readFileSync(datei);
    if (name === 'index.html') inhalt = Buffer.from(inhalt.toString('utf8').replace('__TOKEN__', TOKEN).replace('__VORSCHAU__', `http://${HOST}:${VORSCHAU_PORT}`));
    res.writeHead(200, {
      'Content-Type': TYPEN[path.extname(datei)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
      ...(name === 'index.html'
        ? { 'Content-Security-Policy': `default-src 'self'; img-src 'self' blob: data:; frame-src http://${HOST}:${VORSCHAU_PORT}; style-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self'` }
        : {}),
    });
    res.end(inhalt);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { fehler: String(e?.message || e) });
    else res.end();
  }
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`\n  Port ${PORT} ist belegt. Läuft der Editor schon in einem anderen Fenster?\n  Sonst mit anderem Port starten: ${umgebung('EDITOR_PORT', PORT + 10)}\n`);
  else console.error(e);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const adresse = `http://${HOST}:${PORT}`;
  console.log(`\n  Zirbelwerk-Editor: ${adresse}\n  Beenden mit Strg+C\n`);
  if (!process.argv.includes('--keine-vorschau')) vorschauStarten();
  if (!process.argv.includes('--kein-browser') && !process.env.CI) {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', adresse]] : process.platform === 'darwin' ? ['open', [adresse]] : ['xdg-open', [adresse]];
    spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  }
});
