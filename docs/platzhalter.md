# Offene Platzhalter

Automatisch erzeugt mit `npm run placeholders` am 2026-12-11.
Platzhalter erscheinen auf der Seite als markierte Felder, solange `site.flags.platzhalterSichtbar` an ist.
Vor dem Livegang: alle Punkte erledigen, dann den Schalter ausschalten.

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

## Sichtbar auf der Website (27)

| Art | Platzhalter | Seiten |
| --- | --- | --- |
| BEISPIEL | [BEISPIEL] | /3d-scan, /cad-konstruktion, /ersatzteile-nachbauen, /fuer-unternehmen, /funktionsteile-kleinserien, /prototypen-mehrfarbdruck |
| PREIS | [PREIS] | /, /ablauf-preise, /faq |
| TODO | [TODO Erreichbarkeit] | alle Seiten |
| TODO | [TODO Straße, PLZ Augsburg] | alle Seiten |
| TODO | [TODO Telefon] | alle Seiten |
| TODO | [TODO Dateiformate und Konditionen] | /3d-scan, /cad-konstruktion, /faq |
| TODO | [TODO typische Dauer] | /ablauf-preise, /faq, /prototypen-mehrfarbdruck |
| TODO | [TODO Bauhöhe P3C] | /, /ueber-mich |
| TODO | [TODO Foto: Porträt in der Werkstatt] | /, /ueber-mich |
| TODO | [TODO PLZ] | /datenschutz, /impressum |
| TODO | [TODO prüfen] | /datenschutz, /impressum |
| TODO | [TODO Straße und Hausnummer] | /datenschutz, /impressum |
| TODO | [TODO Übergabe: persönlich oder Versand] | /, /ablauf-preise |
| TODO | [TODO Antwortzeit] | /anfrage |
| TODO | [TODO Austauschformate] | /cad-konstruktion |
| TODO | [TODO AV-Vertrag im Strato-Kundenbereich abschließen und Postfach bestätigen] | /datenschutz |
| TODO | [TODO bestätigen] | /impressum |
| TODO | [TODO Datenschutzerklärung vor Veröffentlichung prüfen lassen] | /datenschutz |
| TODO | [TODO Frist] | /datenschutz |
| TODO | [TODO Geheimhaltungsvereinbarung auf Wunsch] | /fuer-unternehmen |
| TODO | [TODO Impressum vor Veröffentlichung prüfen lassen] | /impressum |
| TODO | [TODO MakerWorld-Profil] | /ueber-mich |
| TODO | [TODO Speicherdauer laut Strato] | /datenschutz |
| TODO | [TODO Übergabe: persönlich in Augsburg, Versand oder beides] | /faq |
| TODO | [TODO Übergabe: persönlich oder Versand bestätigen] | /ueber-mich |
| TODO | [TODO USt-IdNr. oder Wirtschafts-ID eintragen, falls vorhanden] | /impressum |
| TODO | [TODO: Ist die erste Einschätzung kostenlos?] | /ersatzteile-nachbauen |
