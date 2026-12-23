/** Materialwahl: Farbfeld, großer Name, Werte und 3D-Teil wechseln gemeinsam. */
import { still } from '../motion';
export default function materialbuehne(root: HTMLElement) {
  const name = root.querySelector<HTMLElement>('[data-name]')!;
  const knoepfe = [...root.querySelectorAll<HTMLButtonElement>('button[data-id]')];
  let warte = 0;
  const waehle = (b: HTMLButtonElement) => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    knoepfe.forEach((k) => k.setAttribute('aria-pressed', String(k === b)));
    root.style.setProperty('--g', b.dataset.grund!);
    root.dataset.ton = b.dataset.ton!;
    root.querySelectorAll<HTMLElement>('[data-mat]').forEach((a) => (a.hidden = a.dataset.mat !== b.dataset.id));
    root.dispatchEvent(new CustomEvent('zeig:farbe', { detail: b }));
    dispatchEvent(new Event('zw:ton'));
    clearTimeout(warte);
    name.classList.remove('rein');
    name.classList.add('raus');
    warte = window.setTimeout(() => { name.textContent = b.dataset.label!; name.classList.remove('raus'); name.classList.add('rein'); }, still() ? 0 : 280);
    if (root.clientWidth < 1000) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
  };
  knoepfe.forEach((b) => b.addEventListener('click', () => waehle(b)));
  const aktiv = knoepfe.find((b) => b.getAttribute('aria-pressed') === 'true');
  if (aktiv) setTimeout(() => root.dispatchEvent(new CustomEvent('zeig:farbe', { detail: aktiv })), 0);
}
