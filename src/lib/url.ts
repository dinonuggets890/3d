const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

/** Pfad mit Basis-Präfix (GitHub-Pages-Vorschau läuft unter /3d). */
export const u = (path: string) => {
  if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;
  if (path === '/' || path === '') return `${BASE}/`;
  return `${BASE}${path.startsWith('/') ? path : `/${path}`}`;
};

export const PREVIEW = import.meta.env.PUBLIC_PREVIEW === '1';
