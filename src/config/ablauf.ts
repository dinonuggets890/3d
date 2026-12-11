/** Ablauf eines Auftrags. Wird auf Start- und Ablaufseite genutzt. */
export const schritte = [
  { id: 'anfrage', titel: 'Anfrage', icon: 'mail',
    text: 'Sie beschreiben Ihr Teil im Formular: was es ist, wo es sitzt und was es aushalten muss. Ohne Upload, ohne Konto. Ich melde mich mit einer ehrlichen Einschätzung.' },
  { id: 'uebergabe', titel: 'Übergabe', icon: 'hand',
    text: 'Das Original kommt zu mir, gern auch gebrochen oder in Einzelteilen. Ein Foto reicht dafür nicht, denn bei einem Ersatzteil kommt es auf Zehntelmillimeter an. [TODO Übergabe: persönlich oder Versand]' },
  { id: 'scan', titel: 'Scan und Vermessung', icon: 'scan',
    text: 'Der 3D-Scanner erfasst die Form als Punktwolke, der Messschieber die Funktionsmaße: Bohrungen, Wandstärken, Rastnasen.' },
  { id: 'cad', titel: 'Konstruktion', icon: 'cad',
    text: 'Im CAD entsteht ein sauberes, druckgerechtes Modell. Die Stelle, an der das Original gebrochen ist, wird dabei verstärkt.' },
  { id: 'druck', titel: 'Druck', icon: 'layers',
    text: 'Schicht für Schicht im passenden Material, so ausgerichtet, dass die Kräfte entlang der Schichten laufen.' },
  { id: 'passprobe', titel: 'Passprobe', icon: 'check',
    text: 'Das neue Teil muss sitzen. Passt es nicht perfekt, wird nachgebessert. Erst dann ist der Auftrag fertig. Des hebt.' },
] as const;
