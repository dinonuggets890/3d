/** Ablauf: Der Schritt in der Bildmitte bestimmt, was das Teil auf der Bühne macht (Ereignis "zeig" an show.ts). */
const BILD: Record<string, { teil: string; ansicht: string; farbe: string; fertig?: boolean }> = {
  anfrage: { teil: 'bruch', ansicht: 'druck', farbe: '#A9B0AC', fertig: true },
  uebergabe: { teil: 'bruch', ansicht: 'druck', farbe: '#A9B0AC', fertig: true },
  scan: { teil: 'bruch', ansicht: 'scan', farbe: '#A9B0AC' },
  cad: { teil: 'zahnrad', ansicht: 'cad', farbe: '#FF4A0C' },
  druck: { teil: 'zahnrad', ansicht: 'druck', farbe: '#FF4A0C' },
  passprobe: { teil: 'zahnrad', ansicht: 'druck', farbe: '#FF4A0C', fertig: true },
};
export default function ablauf(root: HTMLElement) {
  const schritte = [...root.querySelectorAll<HTMLElement>('[data-step]')];
  let akt = '';
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target as HTMLElement, id = el.dataset.step!;
    if (id === akt) return;
    akt = id;
    schritte.forEach((s) => s.classList.toggle('on', s === el));
    root.style.setProperty('--prog', String((schritte.indexOf(el) + 1) / schritte.length));
    root.dispatchEvent(new CustomEvent('zeig', { detail: BILD[id] }));
  }), { rootMargin: innerWidth < 1000 ? '-66% 0px -32% 0px' : '-50% 0px -49% 0px' });
  schritte.forEach((s) => io.observe(s));
}
