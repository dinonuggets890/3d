/**
 * Build-Schritte für das Strato-Hosting (Apache, PHP):
 * .htaccess mit sauberen URLs, Weiterleitungen, Caching und Sicherheits-Headern,
 * api/config.php aus src/config, vorkomprimierte .br-Dateien.
 * In der GitHub-Pages-Vorschau wird nur api/ entfernt.
 */
import { readdir, readFile, writeFile, rm, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants as zc } from 'node:zlib';
import { createHash, randomBytes } from 'node:crypto';

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

/** [TODO …], [BEISPIEL …] und [PREIS] im Text als <mark class="ph"> markieren */
const PH = /\[(TODO|BEISPIEL|PREIS)([^\]<]*)\]/g;
function markPlaceholders(html, show) {
  let skip = false;
  return html.replace(/(<[^>]+>)([^<]*)/g, (all, tag, text) => {
    const t = tag.toLowerCase();
    if (t.startsWith('<script') || t.startsWith('<style') || t.startsWith('<textarea') || t.startsWith('<title')) skip = true;
    else if (t.startsWith('</')) skip = false;
    if (skip || !text || t.startsWith('<mark class="ph"')) return all;
    return tag + text.replace(PH, (m, art) => (show ? `<mark class="ph" data-ph="${art.toLowerCase()}">${m}</mark>` : ''));
  });
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const phpMap = (list) => `[${list.map((k) => `${php(k.id)} => ${php(k.label)}`).join(', ')}]`;
const php = (v) => (typeof v === 'string' ? `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : JSON.stringify(v));

export default function zirbelwerk({ site, anfrage, preview }) {
  return {
    name: 'zirbelwerk',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        // Fotos aus inhalte/bilder/, die auf keiner Seite vorkommen, nicht mit ausliefern
        const alle = await walk(out);
        const text = (await Promise.all(alle.filter((f) => /\.(html|css|js|xml|webmanifest)$/.test(f)).map((f) => readFile(f, 'utf8')))).join('\n');
        let weg = 0;
        for (const f of alle.filter((f) => /[\\/]_astro[\\/][^\\/]+\.(jpe?g|png|webp|avif)$/i.test(f))) {
          const name = f.split(/[\\/]/).pop();
          if (!text.includes(name)) { await rm(f); weg += 1; }
        }
        if (weg) logger.info(`${weg} nicht verwendete Bilder entfernt`);
        for (const f of (await walk(out)).filter((f) => f.endsWith('.html'))) {
          const html = await readFile(f, 'utf8');
          const next = markPlaceholders(html, site.flags.platzhalterSichtbar);
          if (next !== html) await writeFile(f, next);
        }
        if (preview) {
          await rm(join(out, 'api'), { recursive: true, force: true });
          logger.info('Vorschau-Build: api/ entfernt, keine .htaccess');
          return;
        }
        const files = await walk(out);

        // Hashes aller Inline-Skripte für die Content-Security-Policy
        const hashes = new Set();
        for (const f of files.filter((f) => f.endsWith('.html'))) {
          const html = await readFile(f, 'utf8');
          for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
            if (/application\/(ld\+)?json/.test(m[1]) || !m[2].trim()) continue;
            hashes.add(`'sha256-${createHash('sha256').update(m[2]).digest('base64')}'`);
          }
        }
        const csp = [
          "default-src 'self'",
          `script-src 'self' ${[...hashes].join(' ')}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data:",
          "font-src 'self'",
          "connect-src 'self'",
          "form-action 'self'",
          "frame-ancestors 'none'",
          "base-uri 'self'",
          "object-src 'none'",
          'upgrade-insecure-requests',
        ].join('; ');

        const host = new URL(site.url).host;
        const redirects = site.redirects
          .map((r) => `RewriteRule ^${esc(r.from.replace(/^\//, ''))}/?$ ${r.to} [R=301,L,NE]`)
          .join('\n');

        const htaccess = `# Erzeugt beim Build (integrations/zirbelwerk.mjs). Inhalte im Editor (npm run editor) oder in inhalte/*.json ändern.
Options -MultiViews -Indexes
DirectoryIndex index.html
AddDefaultCharset utf-8
ErrorDocument 404 /404.html

# Liste des Editors, welche Dateien hochgeladen sind: nicht öffentlich
<Files ".zirbelwerk-deploy.json">
  Require all denied
</Files>

<IfModule mod_rewrite.c>
RewriteEngine On
RewriteBase /
${site.forceHttps ? `
# HTTPS und ohne www
RewriteCond %{HTTPS} !=on [OR]
RewriteCond %{HTTP_HOST} !^${esc(host)}$ [NC]
RewriteRule ^ https://${host}%{REQUEST_URI} [R=301,L,NE]
` : ''}
# Weiterleitungen aus src/config/site.ts
${redirects}

# index.html und .html-Endungen auf saubere Adressen
RewriteCond %{THE_REQUEST} \\s/+index\\.html[\\s?] [NC]
RewriteRule ^ / [R=301,L]
RewriteCond %{THE_REQUEST} \\s/+([^?\\s]+?)\\.html[\\s?] [NC]
RewriteRule ^ /%1 [R=301,L,NE]

# Schrägstrich am Ende entfernen
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.+)/$ /$1 [R=301,L]

# Saubere Adresse auf die .html-Datei
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteCond %{REQUEST_FILENAME}.html -f
RewriteRule ^(.+)$ $1.html [L]

# Vorkomprimierte Brotli-Dateien ausliefern
<IfModule mod_headers.c>
RewriteCond %{HTTP:Accept-Encoding} \\bbr\\b
RewriteCond %{REQUEST_FILENAME}.br -f
RewriteRule ^(.+)\\.(html|css|js|svg|xml|txt|json|webmanifest)$ $1.$2.br [L]
</IfModule>
</IfModule>

<IfModule mod_headers.c>
  SetEnvIfNoCase Request_URI "\\.br$" no-gzip=1
  <FilesMatch "\\.html\\.br$">
    ForceType "text/html; charset=utf-8"
  </FilesMatch>
  <FilesMatch "\\.css\\.br$">
    ForceType "text/css; charset=utf-8"
  </FilesMatch>
  <FilesMatch "\\.js\\.br$">
    ForceType "text/javascript; charset=utf-8"
  </FilesMatch>
  <FilesMatch "\\.svg\\.br$">
    ForceType "image/svg+xml"
  </FilesMatch>
  <FilesMatch "\\.xml\\.br$">
    ForceType "application/xml; charset=utf-8"
  </FilesMatch>
  <FilesMatch "\\.txt\\.br$">
    ForceType "text/plain; charset=utf-8"
  </FilesMatch>
  <FilesMatch "\\.(json|webmanifest)\\.br$">
    ForceType "application/json; charset=utf-8"
  </FilesMatch>
  <FilesMatch "\\.br$">
    Header set Content-Encoding br
    Header append Vary Accept-Encoding
  </FilesMatch>

  <FilesMatch "\\.(html|xml|txt|webmanifest)(\\.br)?$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  <FilesMatch "\\.(png|jpe?g|webp|avif|svg|ico)$">
    Header set Cache-Control "public, max-age=604800"
  </FilesMatch>

  Header always set Content-Security-Policy "${csp}"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  Header always set X-Frame-Options "DENY"
  Header always set Cross-Origin-Opener-Policy "same-origin"
${site.forceHttps ? '  Header always set Strict-Transport-Security "max-age=31536000"\n' : ''}</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript application/json application/xml image/svg+xml text/plain
</IfModule>

AddType application/manifest+json .webmanifest
AddType font/woff2 .woff2
`;
        await writeFile(join(out, '.htaccess'), htaccess);
        await mkdir(join(out, '_astro'), { recursive: true });
        await writeFile(
          join(out, '_astro', '.htaccess'),
          '# Dateinamen enthalten einen Hash, daher dauerhaft cachen\n<IfModule mod_headers.c>\n  Header set Cache-Control "public, max-age=31536000, immutable"\n</IfModule>\n',
        );

        // Konfiguration für das PHP-Formular
        await mkdir(join(out, 'api'), { recursive: true });
        const conf = `<?php
// Erzeugt beim Build aus src/config/site.ts und src/config/anfrage.ts.
return [
  'name' => ${php(site.name)},
  'domain' => ${php(new URL(site.url).host)},
  'url' => ${php(site.url)},
  'empfaenger' => ${php(site.email)},
  'absender' => ${php(site.email)},
  'rate_limit_stunde' => ${site.form.rateLimitPerHour},
  'min_sekunden' => ${site.form.minSeconds},
  'bestaetigung' => ${site.form.bestaetigungsmail ? 'true' : 'false'},
  'salz' => ${php(randomBytes(16).toString('hex'))},
  'kategorien' => ${phpMap(anfrage.kategorien)},
];
`;
        await writeFile(join(out, 'api', 'config.php'), conf);
        // Konfiguration und Zählerdateien sind von außen nicht abrufbar
        await writeFile(
          join(out, 'api', '.htaccess'),
          [
            'Options -Indexes',
            '<FilesMatch "^(config\\.php|\\..+)$">',
            '  <IfModule mod_authz_core.c>',
            '    Require all denied',
            '  </IfModule>',
            '  <IfModule !mod_authz_core.c>',
            '    Order allow,deny',
            '    Deny from all',
            '  </IfModule>',
            '</FilesMatch>',
            'RedirectMatch 404 /\\.data(/|$)',
            '',
          ].join('\n'),
        );

        // Brotli vorkomprimieren
        let n = 0;
        for (const f of await walk(out)) {
          if (!/\.(html|css|js|svg|xml|txt|json|webmanifest)$/.test(f)) continue;
          const buf = await readFile(f);
          if (buf.length < 1024) continue;
          const br = brotliCompressSync(buf, {
            params: { [zc.BROTLI_PARAM_QUALITY]: 11, [zc.BROTLI_PARAM_SIZE_HINT]: buf.length },
          });
          if (br.length < buf.length * 0.9) {
            await writeFile(f + '.br', br);
            n++;
          }
        }
        logger.info(`.htaccess, api/config.php und ${n} Brotli-Dateien geschrieben (${hashes.size} Skript-Hashes)`);
      },
    },
  };
}
