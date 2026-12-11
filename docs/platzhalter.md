# Offene Platzhalter

Automatisch erzeugt mit `npm run placeholders` am 2026-12-11.
Platzhalter erscheinen auf der Seite als markierte Felder, solange `site.flags.platzhalterSichtbar` an ist.
Vor dem Livegang: alle Punkte erledigen, dann den Schalter ausschalten.

## Zentrale Angaben (src/config/site.ts)

- [ ] `site.telefon`: Telefonnummer, erscheint dann im Footer, im Impressum und in den Strukturdaten
- [ ] `site.adresse`: Postanschrift: Pflicht im Impressum (§ 5 DDG), auch für die Strukturdaten
- [ ] `site.ustId`: nur falls vorhanden
- [ ] `site.wirtschaftsId`: nur falls vorhanden

## Von Hand prüfen

- [ ] Impressum und Datenschutzerklärung vor dem Livegang prüfen lassen (Stand und Formulierungen).
- [ ] Strato: Auftragsverarbeitungsvertrag im Kundenbereich abschließen, Speicherdauer der Server-Logs nachsehen.
- [ ] Postfach info@zirbelwerk.de bei Strato anlegen; das Formular sendet von dieser Adresse an diese Adresse.
- [ ] Materialliste und Richtwerte in src/data/materialien.ts mit dem eigenen Sortiment abgleichen.
- [ ] Druckvolumen in src/config/site.ts (druckvolumen) bestätigen.

## Sichtbar auf der Website (8)

| Art | Platzhalter | Seiten |
| --- | --- | --- |
| TODO | [TODO PLZ] | /datenschutz, /impressum |
| TODO | [TODO Straße und Hausnummer] | /datenschutz, /impressum |
| TODO | [TODO AV-Vertrag im Strato-Kundenbereich abschließen] | /datenschutz |
| TODO | [TODO Datenschutzerklärung vor Veröffentlichung prüfen lassen] | /datenschutz |
| TODO | [TODO Frist] | /datenschutz |
| TODO | [TODO Impressum vor Veröffentlichung prüfen lassen] | /impressum |
| TODO | [TODO Speicherdauer laut Strato] | /datenschutz |
| TODO | [TODO Telefon] | /impressum |
