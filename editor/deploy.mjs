/**
 * Hochladen des gebauten Stands (dist/) per SFTP, FTPS oder FTP.
 * Lädt nur, was sich geändert hat: Eine Liste auf dem Server (.zirbelwerk-deploy.json)
 * merkt sich die Prüfsumme jeder Datei. Gelöscht wird nur, was laut dieser Liste
 * früher von hier hochgeladen wurde, und nur mit "aufräumen". api/.data (Spam-Schutz
 * des Formulars) wird nie angefasst.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { Writable, Readable } from 'node:stream';
import path from 'node:path';

export const MANIFEST = '.zirbelwerk-deploy.json';
const SCHUTZ = /^api\/\.data(\/|$)/;

/** Alle Dateien in dist/ mit Prüfsumme */
export function dateien(dist) {
  const out = {};
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      const rel = path.relative(dist, p).split(path.sep).join('/');
      if (SCHUTZ.test(rel) || rel === MANIFEST) continue;
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) out[rel] = { sha: createHash('sha1').update(readFileSync(p)).digest('hex'), size: statSync(p).size };
    }
  };
  walk(dist);
  return out;
}

/** Reihenfolge: erst Bilder, Skripte, Stile, dann Seiten, zuletzt .htaccess. So zeigt keine Seite auf eine Datei, die noch fehlt. */
const rang = (f) => (f.endsWith('.htaccess') ? (f === '.htaccess' ? 4 : 3) : /\.html(\.br)?$/.test(f) ? 2 : 1);
const sortiert = (liste) => [...liste].sort((a, b) => rang(a) - rang(b) || a.localeCompare(b));
const kb = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

const joinRemote = (basis, rel) => `${basis.replace(/\/+$/, '')}/${rel}`.replace(/\/+/g, '/');

/* ---------- Verbindungen: ein gemeinsames Mini-Interface ---------- */

async function sftpVerbindung(z, log, hostsDatei) {
  const { default: Sftp } = await import('ssh2-sftp-client');
  const c = new Sftp();
  const bekannt = existsSync(hostsDatei) ? JSON.parse(readFileSync(hostsDatei, 'utf8')) : {};
  const schluessel = `${z.host}:${z.port}`;
  let gesehen = '';
  await c.connect({
    host: z.host,
    port: z.port,
    username: z.benutzer,
    password: z.passwort,
    readyTimeout: 20000,
    hostHash: 'sha256',
    hostVerifier: (hash) => {
      gesehen = hash;
      return !bekannt[schluessel] || bekannt[schluessel] === hash;
    },
  }).catch((e) => {
    if (gesehen && bekannt[schluessel] && bekannt[schluessel] !== gesehen) {
      throw new Error(`Der Server ${z.host} meldet sich mit einem anderen Schlüssel als beim letzten Mal. Abgebrochen. Nur wenn Sie sicher sind, dass der Anbieter den Schlüssel geändert hat: oben „Server-Schlüssel vergessen“ wählen und erneut hochladen.`);
    }
    throw e;
  });
  if (!bekannt[schluessel]) {
    bekannt[schluessel] = gesehen;
    mkdirSync(path.dirname(hostsDatei), { recursive: true, mode: 0o700 });
    writeFileSync(hostsDatei, JSON.stringify(bekannt, null, 2), { mode: 0o600 });
    log(`Erste Verbindung zu ${z.host}. Schlüssel gemerkt (SHA256 ${gesehen.slice(0, 16)}…).`);
  }
  const ordner = new Set();
  return {
    async lesen(p) {
      try { return (await c.get(p)).toString('utf8'); } catch { return null; }
    },
    async schreiben(p, inhalt) {
      const dir = path.posix.dirname(p);
      if (!ordner.has(dir)) { if (!(await c.exists(dir))) { await c.mkdir(dir, true); await c.chmod(dir, 0o755).catch(() => {}); } ordner.add(dir); }
      await c.put(Buffer.isBuffer(inhalt) ? inhalt : Buffer.from(inhalt), p, { writeStreamOptions: { mode: 0o644 } });
    },
    async loeschen(p) { await c.delete(p, true); },
    async ende() { await c.end().catch(() => {}); },
  };
}

async function ftpVerbindung(z, log) {
  const ftp = await import('basic-ftp');
  const c = new ftp.Client(30000);
  await c.access({ host: z.host, port: z.port, user: z.benutzer, password: z.passwort, secure: z.protokoll === 'ftps' });
  if (z.protokoll === 'ftp') log('Achtung: FTP überträgt Passwort und Dateien unverschlüsselt. SFTP oder FTPS ist sicherer.');
  const ordner = new Set();
  return {
    async lesen(p) {
      const teile = [];
      const ziel = new Writable({ write(chunk, _e, cb) { teile.push(chunk); cb(); } });
      try { await c.downloadTo(ziel, p); return Buffer.concat(teile).toString('utf8'); } catch { return null; }
    },
    async schreiben(p, inhalt) {
      const dir = path.posix.dirname(p);
      if (!ordner.has(dir)) { await c.ensureDir(dir); ordner.add(dir); }
      await c.uploadFrom(Readable.from(Buffer.isBuffer(inhalt) ? inhalt : Buffer.from(inhalt)), p);
    },
    async loeschen(p) { await c.remove(p, true); },
    async ende() { c.close(); },
  };
}

/**
 * z: { protokoll: 'sftp' | 'ftps' | 'ftp', host, port, benutzer, passwort, pfad }
 * opt: { aufraeumen, testlauf }
 */
export async function hochladen({ dist, z, opt = {}, log, hostsDatei }) {
  const basis = (z.pfad || '/').trim() || '/';
  const jetzt = dateien(dist);
  log(`${Object.keys(jetzt).length} Dateien im gebauten Stand.`);
  log(`Verbinde mit ${z.protokoll.toUpperCase()} ${z.benutzer}@${z.host}:${z.port} …`);
  const v = z.protokoll === 'sftp' ? await sftpVerbindung(z, log, hostsDatei) : await ftpVerbindung(z, log);
  try {
    const altText = await v.lesen(joinRemote(basis, MANIFEST));
    let alt = {};
    if (altText) {
      try { alt = JSON.parse(altText).dateien ?? {}; } catch { alt = {}; }
      log(`Liste vom letzten Hochladen gefunden (${Object.keys(alt).length} Dateien).`);
    } else {
      log('Kein früheres Hochladen gefunden: alle Dateien werden übertragen.');
    }
    const neu = sortiert(Object.keys(jetzt).filter((f) => alt[f]?.sha !== jetzt[f].sha));
    const weg = Object.keys(alt).filter((f) => !jetzt[f] && !SCHUTZ.test(f));
    const summe = neu.reduce((n, f) => n + jetzt[f].size, 0);
    log(neu.length ? `${neu.length} Dateien neu oder geändert (${kb(summe)}).` : 'Keine Datei hat sich geändert.');

    if (opt.testlauf) {
      neu.forEach((f) => log(`  würde hochladen  ${f}`));
      weg.forEach((f) => log(`  ${opt.aufraeumen ? 'würde löschen  ' : 'veraltet, bliebe'}  ${f}`));
      log('Testlauf: Es wurde nichts verändert.');
      return { hochgeladen: 0, geloescht: 0, testlauf: true };
    }

    let i = 0;
    for (const f of neu) {
      i += 1;
      await v.schreiben(joinRemote(basis, f), readFileSync(path.join(dist, f)));
      log(`  ↑ ${String(i).padStart(String(neu.length).length)}/${neu.length}  ${f}  (${kb(jetzt[f].size)})`);
    }
    let geloescht = 0;
    if (weg.length && opt.aufraeumen) {
      for (const f of weg) {
        await v.loeschen(joinRemote(basis, f)).then(() => { geloescht += 1; log(`  ✕ ${f}`); }, () => log(`  ✕ ${f} (war schon weg)`));
      }
    } else if (weg.length) {
      log(`${weg.length} Dateien vom letzten Mal gibt es nicht mehr. Sie bleiben auf dem Server, bis Sie „Alte Dateien entfernen“ wählen.`);
    }
    const behalten = opt.aufraeumen ? {} : Object.fromEntries(weg.map((f) => [f, alt[f]]));
    await v.schreiben(joinRemote(basis, MANIFEST), JSON.stringify({ zeit: new Date().toISOString(), dateien: { ...behalten, ...jetzt } }));
    return { hochgeladen: neu.length, geloescht };
  } finally {
    await v.ende();
  }
}
