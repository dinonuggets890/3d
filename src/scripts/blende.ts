/** Neustart einer Animation: ausblenden, an den Anfang setzen, einblenden. Kein Zurückspulen. */
const blendet = new WeakSet<Element>();
export const neuStart = (el: Element, los: () => void) => {
  if (blendet.has(el)) return; // setzt ohnehin gleich zurück
  blendet.add(el);
  const aus = el.animate({ opacity: 0 }, { duration: 200, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
  aus.onfinish = () => {
    blendet.delete(el);
    los();
    el.animate({ opacity: [0, 1] }, { duration: 300, easing: 'cubic-bezier(.4,0,.2,1)' });
    aus.cancel();
  };
};
