# Offene Platzhalter

Automatisch erzeugt mit `npm run placeholders` am 2026-12-23.
Normale Seiten zeigen keine Platzhalter, der Satz bleibt ohne sie stehen. Impressum und Datenschutz zeigen sie weiter.
Zum Durchgehen `site.flags.platzhalterSichtbar` einschalten, dann erscheinen alle als markierte Felder.

## Zentrale Angaben (src/config)

- [ ] `site.telefon`: Telefonnummer, erscheint in Kopfzeile, Footer, Impressum und Anfrage
- [ ] `site.adresse`: Postanschrift: Pflicht im Impressum (§ 5 DDG), auch für Strukturdaten
- [ ] `site.geo`: Koordinaten für die Strukturdaten, optional
- [ ] `site.erreichbarkeit`: z. B. „Mo bis Fr, Termine nach Vereinbarung“
- [ ] `site.uebergabe`: Wie kommt das Teil zu Ihnen: persönlich in Augsburg, Versand oder beides
- [ ] `site.ustId`: nur falls vorhanden
- [ ] `site.wirtschaftsId`: nur falls vorhanden
- [ ] `site.makerworld`: Link zum MakerWorld-Profil
- [ ] `site.umami`: nur falls selbst gehostete Reichweitenmessung gewünscht, sonst leer lassen
- [ ] `preise (ersatzteil): ab`
- [ ] `preise (datei): ab`
- [ ] `preise (scan): ab`
- [ ] `lieferzeit`

## Von Hand prüfen

- [ ] Impressum und Datenschutzerklärung vor dem Livegang prüfen lassen (Stand und Formulierungen).
- [ ] Strato: Auftragsverarbeitungsvertrag im Kundenbereich abschließen, Speicherdauer der Server-Logs nachsehen.
- [ ] Postfach info@zirbelwerk.de bei Strato anlegen; das Formular sendet von dieser Adresse an diese Adresse.
- [ ] Einzugsgebiet: Lage der Stadtteile und Orte auf der schematischen Karte (Über mich) prüfen.
- [ ] Bambu Lab P3C: Bauhöhe nachtragen.
- [ ] Fotos: Porträt in der Werkstatt und echte Teile statt der Platzhalterflächen.
- [ ] Ist die erste Einschätzung kostenlos? Danach Text auf „Ersatzteile nachbauen“ anpassen.
- [ ] CAD-Dateiformate, die Sie liefern, und ob Kunden die Datei bekommen.
- [ ] Referenzen: erst echte, freigegebene Projekte in src/content/projekte eintragen, dann site.flags.referenzen einschalten.

## In den Texten

Bei [BEISPIEL] steht ein Vorschlag im Text. Bitte bestätigen oder streichen, dann die Markierung entfernen.

- `src/components/Foto.astro`: [TODO Foto: {hinweis}]
- `src/config/ablauf.ts`: [TODO Übergabe: persönlich oder Versand]
- `src/content/faq.json`: [TODO Übergabe: persönlich in Augsburg, Versand oder beides], [TODO Dateiformate und Konditionen], [TODO Preise ab … €], [TODO typische Dauer]
- `src/content/leistungen/3d-scan.md`: [BEISPIEL] (4×)
- `src/content/leistungen/cad-konstruktion.md`: [TODO Austauschformate], [BEISPIEL] (3×)
- `src/content/leistungen/ersatzteile-nachbauen.md`: [BEISPIEL] (5×)
- `src/content/leistungen/fuer-unternehmen.md`: [BEISPIEL] (5×), [TODO Geheimhaltungsvereinbarung auf Wunsch]
- `src/content/leistungen/funktionsteile-kleinserien.md`: [BEISPIEL]
- `src/content/leistungen/prototypen-mehrfarbdruck.md`: [BEISPIEL] (5×)

## Sichtbar auf der Website (11)

| Art | Platzhalter | Seiten |
| --- | --- | --- |
| TODO | [TODO PLZ] | /datenschutz, /impressum |
| TODO | [TODO prüfen] | /datenschutz, /impressum |
| TODO | [TODO Straße und Hausnummer] | /datenschutz, /impressum |
| TODO | [TODO AV-Vertrag im Strato-Kundenbereich abschließen und Postfach bestätigen] | /datenschutz |
| TODO | [TODO bestätigen] | /impressum |
| TODO | [TODO Datenschutzerklärung vor Veröffentlichung prüfen lassen] | /datenschutz |
| TODO | [TODO Frist] | /datenschutz |
| TODO | [TODO Impressum vor Veröffentlichung prüfen lassen] | /impressum |
| TODO | [TODO Speicherdauer laut Strato] | /datenschutz |
| TODO | [TODO Telefon] | /impressum |
| TODO | [TODO USt-IdNr. oder Wirtschafts-ID eintragen, falls vorhanden] | /impressum |
