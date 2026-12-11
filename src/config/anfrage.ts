/** Auswahl im Anfrageformular. Seite und PHP-Backend (api/config.php) nutzen dieselbe Liste. */
import anfrage from '../../inhalte/anfrage.json' with { type: 'json' };
import { slug } from '../lib/slug.ts';

const seen = new Set<string>();
export const kategorien = (anfrage.kategorien as string[])
  .map((l) => l.trim())
  .filter(Boolean)
  .map((label) => {
    let id = slug(label);
    while (seen.has(id)) id += '-2';
    seen.add(id);
    return { id, label };
  });
