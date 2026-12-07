import type { Engine } from 'claude-code/testing';
import type { On, SessionRateLimit } from 'claude-code';
import { expect, mock, test } from 'claude-code/testing';

const BAND = {
  plugin: 'specter',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 3,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 3 },
    view: {},
  },
} as const;

const NOW = Date.parse('2026-11-21T12:00:00Z');

const WEEK_MS = 7 * 24 * 3600 * 1000;

const MINUTE_MS = 60 * 1000;

const measure = (tokens: number, rateLimits: SessionRateLimit[] = []) => ({
  context: { tokens, window: 1_000_000 },
  rateLimits,
  changed: ['context' as const],
});

// Une semaine entamée à `elapsed` % et consommée à `percent` %.
const seven = (percent: number, elapsed: number): SessionRateLimit => ({
  kind: 'seven_day',
  percentUsed: percent,
  resetsAt: new Date(NOW + (1 - elapsed / 100) * WEEK_MS).toISOString(),
});

const prompt = (text: string) => ({ text, wait: false, origin: { kind: 'composer' as const } });

// Le bas de la pile : ce que le moteur répondrait sous la mod.
const engine = (on: On) => {
  const toasts: string[] = [];
  const compactions: (string | undefined)[] = [];

  on('session.measure', (_, e) => ({ changed: e.changed }));
  on('prompt.submit', (_, e) => ({ text: e.text, context: e.context }));
  on('turn.complete', (_, e) => ({ text: e.answer }));
  on('tool.call', () => ({ result: {} }));
  on('ui.render', ($, e) => {
    const { Box } = $.ui.resolve(e);

    return <Box />;
  });
  on('session.compact', (_, e) => {
    compactions.push(e.instructions);

    return { messages: e.messages };
  });
  on('ui.toast', (_, e) => {
    toasts.push(e.text);

    return { value: undefined };
  });
  mock.store(on);
  const clock = mock.clock(on, { now: NOW });

  return { toasts, compactions, clock };
};

const turn = (answer: string) => ({
  answer,
  durationMs: 1000,
  isAborted: false,
  turnId: 't1',
  reason: 'answer' as const,
});

// Ce que la bande affiche, sur une surface : ses textes, et ses images (la jauge, le minuteur).
const band = async ($: Engine, surface: 'desktop' | 'terminal' = 'desktop') => {
  const ui = await $.ui.mount({ ...BAND, surface });
  const texts = (await ui.findAll({ type: 'Text' })).map(({ text, props }) => ({
    text,
    color: props.color,
  }));
  const rings = (await ui.findAll({ type: 'Svg' })).map(({ props }) => ({
    alt: props.alt,
    isOrange: String(props.source).includes('#d9901f'),
  }));
  await ui.unmount();

  return { texts, rings };
};

test('la bande se tait sous le seuil, puis dit le handoff au palier, puis maintenant', async ($, on) => {
  engine(on);

  await $.session.measure(measure(142_000));
  expect((await band($)).texts).toEqual([]);

  await $.session.measure(measure(214_000));
  expect((await band($)).texts).toEqual([{ text: 'Handoff au prochain palier', color: 'warning' }]);

  await $.session.measure(measure(312_000));
  expect((await band($)).texts).toEqual([{ text: 'Handoff maintenant', color: 'error' }]);
});

test('le seuil franchi prévient une fois', async ($, on) => {
  const { toasts } = engine(on);

  await $.session.measure(measure(199_000));
  await $.session.measure(measure(201_000));
  await $.session.measure(measure(230_000));

  expect(toasts).toEqual(['Contexte à 201 k : handoff au prochain palier.']);
});

test('passé le plafond, le message part avec la demande de handoff', async ($, on) => {
  engine(on);

  const before = await $.prompt.submit(prompt('on continue'));
  expect(before.context).toBeUndefined();

  await $.session.measure(measure(305_000));
  const after = await $.prompt.submit(prompt('on continue'));
  expect(after.context).toEqual([
    "Plafond de contexte atteint : 305 k pour un plafond de 300 k. Fais le handoff maintenant, où qu'on en soit, avant toute autre action.",
  ]);
});

test('une PR fusionnée passé le seuil demande le handoff maintenant', async ($, on) => {
  engine(on);

  await $.session.measure(measure(150_000));
  const early = await $.tool.call({ tool: 'Bash', command: 'gh pr merge 414 --squash' });
  expect(early.context).toBeUndefined();

  await $.session.measure(measure(214_000));
  const late = await $.tool.call({ tool: 'Bash', command: 'gh pr merge 415 --squash' });
  expect(late.context).toEqual([
    'Palier atteint (PR fusionnée) avec un contexte de 214 k, au-delà du seuil de 200 k : fais le handoff maintenant, avant toute autre action.',
  ]);
  expect((await band($)).texts).toEqual([{ text: 'Handoff maintenant', color: 'error' }]);
});

test('une PR ouverte passé le seuil demande le handoff maintenant', async ($, on) => {
  engine(on);

  await $.session.measure(measure(214_000));
  const result = await $.tool.call({ tool: 'Bash', command: 'gh pr create --base main' });

  expect(result.context).toEqual([
    'Palier atteint (PR ouverte) avec un contexte de 214 k, au-delà du seuil de 200 k : fais le handoff maintenant, avant toute autre action.',
  ]);
});

test('un autre appel ne fait pas un palier', async ($, on) => {
  engine(on);

  await $.session.measure(measure(214_000));
  const result = await $.tool.call({ tool: 'Bash', command: 'gh pr view 415' });

  expect(result.context).toBeUndefined();
});

// L'heure où la semaine ne tiendrait plus, dite comme la mod la dit.
const dryAt = (percent: number, elapsed: number) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', hour: 'numeric' }).format(
    NOW - (elapsed / 100) * WEEK_MS + ((100 / percent) * elapsed * WEEK_MS) / 100,
  );

test('la semaine est une jauge, sa marge ou son avance sur le rythme, orange et dite une fois passé l’avance réglée', async ($, on) => {
  const { toasts } = engine(on);

  await $.session.measure(measure(100_000, [seven(4, 5)]));
  const calm = await band($);
  expect(calm.texts).toEqual([{ text: 'marge de 2 h', color: undefined }]);
  expect(calm.rings).toEqual([
    { alt: 'Fin de semaine projetée à 80 % : 4 % pour 5 % écoulés', isOrange: false },
  ]);

  await $.session.measure(measure(100_000, [seven(38, 38)]));
  expect((await band($)).texts).toEqual([{ text: 'au rythme', color: undefined }]);

  await $.session.measure(measure(100_000, [seven(41, 38)]));
  const behind = await band($);
  expect(behind.texts).toEqual([
    { text: `en avance de 5 h, fin prévue ${dryAt(41, 38)}`, color: undefined },
  ]);
  expect(behind.rings).toEqual([
    { alt: 'Fin de semaine projetée à 108 % : 41 % pour 38 % écoulés', isOrange: false },
  ]);
  expect((await $.prompt.submit(prompt('suite'))).context).toBeUndefined();

  await $.session.measure(measure(100_000, [seven(52, 38)]));
  const swing = await band($);
  expect(swing.texts).toEqual([
    { text: `en avance de 24 h, fin prévue ${dryAt(52, 38)}`, color: 'warning' },
  ]);
  expect(swing.rings).toEqual([
    { alt: 'Fin de semaine projetée à 137 % : 52 % pour 38 % écoulés', isOrange: true },
  ]);
  expect(toasts).toEqual([`Semaine en avance de 24 h, fin prévue ${dryAt(52, 38)}.`]);
  expect((await $.prompt.submit(prompt('suite'))).context).toBeUndefined();

  await $.session.measure(measure(100_000, [seven(53, 38)]));
  expect(toasts).toHaveLength(1);
});

// L'heure où le cache refroidit, une heure après le tour complété à NOW.
const END = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(
  NOW + 60 * MINUTE_MS,
);

test('le cache est un minuteur et son heure de fin, orange les dix dernières minutes, froid ensuite', async ($, on) => {
  const { clock } = engine(on);

  await $.session.measure(measure(214_000));
  await $.turn.complete(turn('Fait.'));
  const warm = await band($);
  expect(warm.texts).toContainEqual({ text: `→ ${END}`, color: undefined });
  expect(warm.rings).toEqual([{ alt: `Cache chaud jusqu'à ${END}`, isOrange: false }]);

  await clock.advance(55 * MINUTE_MS);
  const soon = await band($);
  expect(soon.texts).toContainEqual({ text: `→ ${END}`, color: 'warning' });
  expect(soon.rings).toEqual([{ alt: `Cache chaud jusqu'à ${END}`, isOrange: true }]);

  await clock.advance(6 * MINUTE_MS);
  const cold = await band($);
  expect(cold.texts).toContainEqual({ text: 'froid', color: 'suggestion' });
  expect(cold.rings).toEqual([
    { alt: 'Cache froid : le prochain message relit 214 k sans cache', isOrange: false },
  ]);
});

test('dans le terminal, une flèche et des quarts de disque tiennent lieu d’images', async ($, on) => {
  const { clock } = engine(on);

  await $.session.measure(measure(100_000, [seven(4, 5)]));
  await $.turn.complete(turn('Fait.'));
  expect((await band($, 'terminal')).texts.map(({ text }) => text)).toEqual([
    '◀',
    'marge de 2 h',
    '●',
    `→ ${END}`,
  ]);

  await clock.advance(61 * MINUTE_MS);
  expect((await band($, 'terminal')).texts.map(({ text }) => text)).toEqual([
    '◀',
    'marge de 2 h',
    '◌',
    'froid',
  ]);
});

test('une compaction automatique suit le gabarit de la note', async ($, on) => {
  const { compactions } = engine(on);

  const messages = [{ role: 'user' as const, text: 'on reprend S4', toolUses: [] }];
  await $.session.compact({ trigger: 'auto', messages });
  await $.session.compact({ trigger: 'manual', instructions: 'garde les chiffres', messages });

  expect(compactions[0]).toMatch(
    /^Résume la conversation comme la note de reprise du skill handoff/,
  );
  expect(compactions[0]).toMatch(/dans cet ordre : Prochaine action/);
  expect(compactions[1]).toBe('garde les chiffres');
});
