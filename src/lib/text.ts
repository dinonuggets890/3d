/**
 * Texte aus den Inhaltsdateien: Platzhalter ersetzen und ein kleines Markdown.
 * **fett**, [Link](/pfad oder https://…), eine Zeile Abstand = neuer Absatz,
 * Zeilen mit "- " am Anfang = Liste, einfacher Zeilenumbruch = Umbruch.
 * Alles andere wird als Text ausgegeben, HTML aus den Dateien wird nie ausgeführt.
 */
import { TOKENS } from './inhalte';
import { u } from './url';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const fill = (s: string, md: boolean) =>
  String(s ?? '').replace(/\{([a-zA-Z]+)\}/g, (m, k: string) => {
    const t = TOKENS[k];
    return t ? (md ? (t.md ?? t.text) : t.text) : m;
  });
const href = (h: string) => {
  const raw = h.replace(/&amp;/g, '&');
  if (/^(https?:|mailto:|tel:)/i.test(raw)) return esc(raw);
  if (/^[/#]/.test(raw)) return esc(u(raw));
  return '';
};
const inline = (s: string) =>
  esc(s)
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, t: string, h: string) => {
      const x = href(h);
      if (!x) return t;
      const ext = /^https?:/i.test(x);
      return `<a href="${x}"${ext ? ' rel="noopener"' : ''}>${t}</a>`;
    })
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');

/** Nur Text: Platzhalter ersetzt, Markdown entfernt. Für Titel, Meta-Angaben, Attribute. */
export const plain = (s: string) =>
  fill(s, false)
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, '$1')
    .replace(/\s*\n\s*/g, ' ')
    .trim();

/** Eine Zeile mit Fett und Links, Umbrüche als <br>. Ohne Absatz drumherum. */
export const line = (s: string) => inline(fill(s, true).trim()).replace(/\n/g, '<br />');

/** Mehrere Absätze und Listen. */
export const md = (s: string) =>
  fill(s, true)
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      const zeilen = b.split('\n');
      if (zeilen.every((z) => /^\s*[-•]\s+/.test(z))) return `<ul>${zeilen.map((z) => `<li>${inline(z.replace(/^\s*[-•]\s+/, ''))}</li>`).join('')}</ul>`;
      return `<p>${zeilen.map((z) => inline(z.trim())).join('<br />')}</p>`;
    })
    .join('');

/** Wörter für animierte Überschriften: letzter Punkt wird zum grünen Punkt. */
export const woerter = (s: string) => {
  const t = plain(s);
  const punkt = t.endsWith('.');
  return { w: (punkt ? t.slice(0, -1) : t).split(/\s+/).filter(Boolean), punkt };
};
