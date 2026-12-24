// Digital Health OS: nine modules in three layers. One place to edit names, one-liners and edition links.
// Wording follows "Digital health needs an operating system" (8 Nov 2026). `edition` is the slug under /editions/,
// or null until that module's edition is published. Each text has its French beside it (the site's EN/FR switch).

export interface DhosModule {
  id: string; name: string; nameFr: string; line: string; lineFr: string; edition: string | null;
  /** For a published module: its part number in the series (the introduction is part 1) and its date, YYYY-MM-DD. */
  part?: number; date?: string;
  /** The word a loose cube carries in the opening shot, before the model assembles. */
  loose?: string; looseFr?: string;
}
export interface DhosLayer { id: string; name: string; nameFr: string; line: string; lineFr: string; modules: DhosModule[] }

export const DHOS_INTRO = 'digital-health-needs-operating-system';
export const DHOS_INTRO_DATE = '2026-11-08';

// The series roadmap under the module index. It shows only what has been said in print:
// - published parts come from `edition`, `part` and `date` on each module below;
// - DHOS_NEXT is the module named as next at the foot of the latest edition (null when none has been named);
// - DHOS_NEXT_WHEN is optional, a month or date to show beside it, e.g. { en: 'January 2027', fr: 'janvier 2027' };
// - the self-assessment closes the series, as the introduction says.
// When a module is published: give it `edition`, `part` and `date`, then point DHOS_NEXT at the one after it.
export const DHOS_NEXT: string | null = 'people';
export const DHOS_NEXT_WHEN: { en: string; fr: string } | null = null;

export const DHOS_LAYERS: DhosLayer[] = [
  {
    id: 'direct', name: 'Direct', nameFr: 'Diriger', line: 'Where direction is set.', lineFr: 'Là où la direction est fixée.',
    modules: [
      { id: 'governance', name: 'Governance', nameFr: 'Gouvernance', line: 'Who decides, and how.', lineFr: 'Qui décide, et comment.', edition: 'who-decides-digital-health-governance', part: 2, date: '2026-11-12', loose: 'Rules', looseFr: 'Règles' },
      { id: 'strategy', name: 'Strategy and investment', nameFr: 'Stratégie et investissement', line: 'One costed plan that every funder aligns to.', lineFr: 'Un seul plan chiffré, sur lequel chaque bailleur s’aligne.', edition: null, loose: 'Money', looseFr: 'Argent' },
    ],
  },
  {
    id: 'build', name: 'Build', nameFr: 'Construire', line: 'The shared foundation every service runs on.', lineFr: 'Le socle commun sur lequel tourne chaque service.',
    modules: [
      { id: 'architecture', name: 'Architecture and standards', nameFr: 'Architecture et normes', line: 'Build once, connect everything.', lineFr: 'Construire une fois, tout connecter.', edition: 'build-once-connect-everything-digital-health-architecture', part: 3, date: '2026-11-29', loose: 'Apps', looseFr: 'Applis' },
      { id: 'data', name: 'Data', nameFr: 'Données', line: 'Collected once, trusted and used.', lineFr: 'Collectées une fois, fiables et utilisées.', edition: null, loose: 'Data', looseFr: 'Données' },
      { id: 'procurement', name: 'Procurement', nameFr: 'Achats', line: 'How products are bought.', lineFr: 'Comment les produits sont achetés.', edition: null },
      { id: 'ai', name: 'AI', nameFr: 'IA', line: 'Deciding whether an AI tool is safe to use.', lineFr: 'Décider si un outil d’IA peut être utilisé sans risque.', edition: null, loose: 'Devices', looseFr: 'Appareils' },
    ],
  },
  {
    id: 'run', name: 'Run', nameFr: 'Exploiter', line: 'Where it becomes real in facilities.', lineFr: 'Là où tout devient réel dans les établissements.',
    modules: [
      { id: 'people', name: 'People and skills', nameFr: 'Personnel et compétences', line: 'The staff who keep systems running.', lineFr: 'Les équipes qui font tourner les systèmes.', edition: null, loose: 'People', looseFr: 'Personnes' },
      { id: 'implementation', name: 'Implementation', nameFr: 'Mise en œuvre', line: 'From pilot to national scale.', lineFr: 'Du pilote à l’échelle nationale.', edition: 'from-pilot-to-every-facility-digital-health-implementation', part: 4, date: '2026-12-24' },
      { id: 'measurement', name: 'Measurement', nameFr: 'Mesure', line: 'Proof that the investment was worth it.', lineFr: 'La preuve que l’investissement en valait la peine.', edition: null },
    ],
  },
];

// One tone of the brand blue per layer, light at the top to deep at the bottom, so the layers read apart at a glance
// (the names stay beside them: nobody has to tell the layers apart by colour alone).
export const DHOS_TONES = ['#86d6f7', '#4fb0e6', '#4f93ea'];
// The stage of the 3D scene: one deep navy in both the light and the dark theme.
export const DHOS_STAGE = '#030e18';

// The learning loop runs from this module back up to that one.
export const DHOS_LOOP = { from: 'measurement', to: 'strategy' };
// The module that sinks in the "weakest module" shot. Illustrative only: it says nothing about any real system.
export const DHOS_WEAKEST = 'data';
