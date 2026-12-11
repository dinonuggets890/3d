import { site } from '../config/site';

const v = site.druckvolumen;

export const faq = [
  {
    frage: 'Können Sie jedes Teil nachbauen?',
    antwort:
      'Viele, aber nicht alle. Gut geeignet sind Kunststoffteile wie Clips, Halter, Abdeckungen, Knöpfe, Zahnräder oder Gehäuseteile. Bei sicherheitsrelevanten Teilen, etwa an Fahrzeugen, oder bei sehr hohen Kräften sage ich Ihnen vorher ehrlich, wenn ein Druck nicht passt.',
  },
  {
    frage: 'Reicht ein Foto von dem Teil?',
    antwort:
      'Für eine erste Einschätzung ja. Für ein passgenaues Teil brauche ich das Original, gern auch gebrochen, oder eine Maßzeichnung. Bei einem Ersatzteil kommt es auf Zehntelmillimeter an.',
  },
  {
    frage: 'Ist ein gedrucktes Teil so stabil wie das Original?',
    antwort:
      'Oft ja, manchmal sogar stabiler, weil sich Material und Wandstärke anpassen lassen. Gedruckte Teile sind aber nicht in jede Richtung gleich fest. Deshalb richte ich jedes Teil so aus, dass die Kräfte richtig verlaufen.',
  },
  {
    frage: 'Wie groß darf ein Teil sein?',
    antwort: `In einem Stück bis ${v.x} × ${v.y} × ${v.z} Millimeter. Größere Teile teile ich auf und verbinde sie anschließend sauber.`,
  },
  {
    frage: 'Was kostet ein Teil?',
    antwort:
      'Das hängt vor allem vom Aufwand für Vermessung und Konstruktion ab, das Material ist selten der größte Posten. Nach Ihrer Anfrage bekommen Sie eine unverbindliche Einschätzung.',
  },
  {
    frage: 'Wie lange dauert es?',
    antwort:
      'Einfache Teile gehen oft schnell, aufwendige brauchen manchmal eine zweite Passprobe. Einen realistischen Termin nenne ich Ihnen zusammen mit der Einschätzung.',
  },
  {
    frage: 'Bekomme ich mein Original zurück?',
    antwort: 'Ja. Ihr Originalteil bleibt Ihr Eigentum und kommt zusammen mit dem neuen Teil zurück zu Ihnen.',
  },
  {
    frage: 'Fertigen Sie auch für Betriebe?',
    antwort:
      'Ja, zum Beispiel Kleinserien, Vorrichtungen oder Ersatzteile nach Ihren Zeichnungen oder CAD-Daten. Ich prüfe die Konstruktion auf Druckbarkeit und schlage bei Bedarf Anpassungen vor.',
  },
];
