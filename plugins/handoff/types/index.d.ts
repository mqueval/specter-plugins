export type Usage = { tokens: number; window: number };

// `finish` : la consommation projetée en fin de semaine ; `ahead` : les heures d'avance sur le rythme, négatives en
// marge ; `dry` : l'instant où elle atteindrait 100 %, s'il tombe avant.
export type Week = { percent: number; elapsed: number; finish: number; ahead: number; dry: number | null };

export type Cache = { since: number; now: number };

declare module 'claude-code' {
  interface PluginState {
    handoff: { usage: Usage | null; week: Week | null; palier: string | null; cache: Cache | null };
  }
}
