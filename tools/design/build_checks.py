"""Gemeinsame Kontrastpaare: (Bezeichnung, Vordergrund, Hintergrund, Mindestwert)."""
CHECKS = [('Fließtext auf Grund', 'ink', 'bg', 7), ('Text auf Karte', 'ink', 'surface', 7), ('Nebentext auf Grund', 'muted', 'bg', 4.5),
          ('Nebentext auf Karte', 'muted', 'surface', 4.5), ('Text im roten Knopf', 'onRed', 'red', 4.5), ('Roter Knopf vor Grund', 'red', 'bg', 3),
          ('Rot als Link', 'redText', 'bg', 4.5), ('Text auf Grün', 'onGreen', 'green', 4.5), ('Grün als Text', 'greenText', 'bg', 4.5),
          ('Goldlinie vor Grund', 'gold', 'bg', 3), ('Formularrahmen', 'line', 'bg', 3), ('Text auf Band', 'onBand', 'band', 4.5),
          ('Knopf vor Band', 'ctaBand', 'band', 3), ('Text im Knopf auf Band', 'onCtaBand', 'ctaBand', 4.5)]
