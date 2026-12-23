import { plain } from './text';
/** Überschrift aus dem Editor: bekommt einen Punkt, wenn kein Satzzeichen am Ende steht. */
export const satz = (s: string) => { const t = plain(s ?? ''); return !t || /[.!?:…]$/.test(t) ? t : `${t}.`; };
