import { atom, read, update } from 'claude-code';
import type { Register, SessionRateLimit, ToolCallInput } from 'claude-code';

import type { Usage, Week } from '../types';

const usage = atom({ plugin: 'specter', key: 'usage' } as const, null);
const week = atom({ plugin: 'specter', key: 'week' } as const, null);
const palier = atom({ plugin: 'specter', key: 'palier' } as const, null);
const cache = atom({ plugin: 'specter', key: 'cache' } as const, null);

const WEEK_MS = 7 * 24 * 3600 * 1000;

const MINUTE_MS = 60 * 1000;

const HOUR_MS = 60 * MINUTE_MS;

const GABARIT =
  'Résume la conversation comme la note de reprise du skill handoff, dans cet ordre : Prochaine action (une seule, ' +
  "exécutable telle quelle) ; Ce qui n'est pas fait (nommé et compté, chaque blocage avec ce qui a été tenté, ce " +
  "qui attend l'utilisateur marqué comme tel) ; Objectif (le but et le renvoi vers la spec ou le ticket) ; État " +
  "prouvé (la commande exacte et sa sortie réelle ; sans preuve, c'est « pas fait ») ; Décisions, et pourquoi " +
  "(les mots de l'utilisateur entre guillemets, sinon « choix de Claude » ; un silence s'écrit « sans réponse », " +
  "un choix de spec qu'il n'a pas validé « la spec dit ») ; Impasses (avec le message " +
  "d'erreur) ; Environnement (worktree, branche, PR, sous-sessions).";

const kilo = (tokens: number) => `${Math.round(tokens / 1000)} k`;

const DAY_HOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', hour: 'numeric' });

const HOUR_MINUTE = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

// La consommation face au rythme qui tient la semaine, en heures de ce rythme.
const pace = ({ ahead, dry }: Week) => {
  if (ahead < 0) {
    return `marge de ${-ahead} h`;
  }

  return ahead > 0
    ? `en avance de ${ahead} h${null === dry ? '' : `, fin prévue ${DAY_HOUR.format(dry)}`}`
    : 'au rythme';
};

// Les images ne lisent pas le thème de l'app : des tons moyens, lisibles en clair comme en sombre.
const GRAY = '#8b8b8b';
const ORANGE = '#d9901f';
const BLUE = '#378add';

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.5 -1.5 21 21" width="16" height="16">`;

// La jauge du rythme : un cran au milieu, la barre part à gauche sous le rythme, à droite et orange au-dessus ; elle
// sature à 50 % d'écart sur la fin projetée.
const GAUGE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 16" width="40" height="16">`;

const gauge = ({ finish }: Week, swing: boolean) => {
  const length = (Math.min(50, Math.abs(finish - 100)) / 50) * 18;
  const behind = finish > 100;

  return (
    GAUGE +
    `<rect x="2" y="6.5" width="36" height="3" rx="1.5" fill="${GRAY}" fill-opacity="0.3"/>` +
    `<rect x="${(behind ? 20 : 20 - length).toFixed(2)}" y="6.5" width="${length.toFixed(2)}" height="3" ` +
    `fill="${swing ? ORANGE : GRAY}"/>` +
    `<line x1="20" y1="3" x2="20" y2="13" stroke="${GRAY}" stroke-width="1.5"/></svg>`
  );
};

// Le minuteur du cache : un disque qui se vide à mesure que l'heure passe, un cercle en pointillé une fois froid.
const timer = (fraction: number, soon: boolean) => {
  if (fraction <= 0) {
    return (
      SVG +
      `<circle cx="9" cy="9" r="7" fill="none" stroke="${BLUE}" stroke-width="1.4" stroke-dasharray="2.5 2"/></svg>`
    );
  }

  const color = soon ? ORANGE : GRAY;
  const outline = `<circle cx="9" cy="9" r="7" fill="none" stroke="${GRAY}" stroke-opacity="0.5" stroke-width="1.2"/>`;

  if (fraction >= 1) {
    return `${SVG}${outline}<circle cx="9" cy="9" r="7" fill="${color}"/></svg>`;
  }

  const angle = (fraction * 360 - 90) * (Math.PI / 180);
  const x = (9 + 7 * Math.cos(angle)).toFixed(2);
  const y = (9 + 7 * Math.sin(angle)).toFixed(2);

  return `${SVG}${outline}<path d="M9 9 L9 2 A7 7 0 ${fraction > 0.5 ? 1 : 0} 1 ${x} ${y} Z" fill="${color}"/></svg>`;
};

// Le terminal ne dessine pas d'image : un disque au quart près, un cercle en pointillé pour le cache froid.
const quarter = (percent: number) =>
  ['○', '◔', '◑', '◕', '●'][Math.round(Math.max(0, Math.min(100, percent)) / 25)];

// Les paliers qu'un appel d'outil donne à voir.
const palierOf = (e: ToolCallInput): string | null => {
  if ('Bash' !== e.tool) {
    return null;
  }
  if (/\bgh\s+pr\s+merge\b/.test(e.command)) {
    return 'PR fusionnée';
  }

  return /\bgh\s+pr\s+create\b/.test(e.command) ? 'PR ouverte' : null;
};

const weekOf = (limits: readonly SessionRateLimit[], now: number): Week | null => {
  const limit = limits.find(({ kind }) => 'seven_day' === kind);

  if (!limit?.resetsAt) {
    return null;
  }

  const start = Date.parse(limit.resetsAt) - WEEK_MS;
  const spent = Math.min(WEEK_MS, Math.max(MINUTE_MS, now - start));
  const finish = (limit.percentUsed * WEEK_MS) / spent;
  const dry = finish > 100 ? start + (100 * spent) / limit.percentUsed : null;

  return {
    percent: Math.round(limit.percentUsed),
    elapsed: Math.round((spent / WEEK_MS) * 100),
    finish: Math.round(finish),
    ahead: Math.round(((limit.percentUsed / 100) * WEEK_MS - spent) / HOUR_MS) || 0,
    dry,
  };
};

export const register: Register = (on, options) => {
  const seuil = Number(options.seuil ?? 200_000);
  const plafond = Number(options.plafond ?? 300_000);
  const bascule = Number(options.bascule ?? 10);
  const ttl = Number(options.cache ?? 60) * MINUTE_MS;
  let current: Usage | null = null;
  let alerted = false;
  let swung = false;
  let ticking = false;

  const isSwing = (w: Week) => w.finish >= 100 + bascule;

  on('session.measure', async ($, e, next) => {
    const { tokens, window } = e.context;

    if (undefined !== tokens) {
      current = { tokens, window };
      await update($, usage, () => current);

      if (tokens < seuil) {
        alerted = false;
      } else if (!alerted) {
        alerted = true;
        $.ui.toast(`Contexte à ${kilo(tokens)} : handoff au prochain palier.`);
      }
    }

    const measured = weekOf(e.rateLimits, await $.clock.now());

    if (measured) {
      await update($, week, () => measured);

      if (!isSwing(measured)) {
        swung = false;
      } else if (!swung) {
        swung = true;
        $.ui.toast(`Semaine ${pace(measured)}.`);
      }
    }

    return next(e);
  });

  on('prompt.submit', async ($, e, next) => {
    if (e.command || null === current || current.tokens < plafond) {
      return next(e);
    }

    const rappel =
      `Plafond de contexte atteint : ${kilo(current.tokens)} pour un plafond de ${kilo(plafond)}. ` +
      `Fais le handoff maintenant, où qu'on en soit, avant toute autre action.`;

    return next({ ...e, context: [...(e.context ?? []), rappel] });
  });

  on('tool.call', async ($, e, next) => {
    const result = await next(e);
    const reached = e.agentId ? null : palierOf(e);

    if (
      null === reached ||
      result.isError ||
      undefined !== result.deny ||
      null === current ||
      current.tokens < seuil
    ) {
      return result;
    }

    await update($, palier, () => reached);

    const rappel =
      `Palier atteint (${reached}) avec un contexte de ${kilo(current.tokens)}, au-delà du seuil de ${kilo(seuil)} : ` +
      `fais le handoff maintenant, avant toute autre action.`;

    return { ...result, context: [...(result.context ?? []), rappel] };
  });

  on('turn.complete', async ($, e, next) => {
    if (e.agentId) {
      return next(e);
    }

    const now = await $.clock.now();
    await update($, cache, () => ({ since: now, now }));

    if (!ticking) {
      ticking = true;
      $.clock.every(MINUTE_MS, () => {
        void $.clock
          .now()
          .then(tick => update($, cache, last => (last ? { ...last, now: tick } : last)));
      });
    }

    return next(e);
  });

  on('session.compact', ($, e, next) => {
    if (e.agentId || ('auto' !== e.trigger && 'precompute' !== e.trigger)) {
      return next(e);
    }

    return next({
      ...e,
      instructions: e.instructions ? `${GABARIT}\n\n${e.instructions}` : GABARIT,
    });
  });

  on('session.end', async ($, e, next) => {
    const result = await next(e);

    if ('clear' !== e.reason) {
      return result;
    }

    current = null;
    alerted = false;
    await update($, usage, () => null);
    await update($, palier, () => null);
    await update($, cache, () => null);

    return result;
  });

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const shownUsage = await read($, usage);
    const stored = await read($, week);
    // Une mod rechargée garde l'état de sa version précédente, qui ne comptait pas l'avance en heures.
    const shownWeek = 'number' === typeof stored?.ahead ? stored : null;
    const shownCache = await read($, cache);
    const reached = await read($, palier);
    const tokens = shownUsage?.tokens ?? 0;

    if (e.props.hasSurvey || (null === shownWeek && null === shownCache && tokens < seuil)) {
      return next(e);
    }

    const elements = $.ui.resolve(e);
    const { Box, Text } = elements;
    const parts = [];

    if (null !== shownWeek) {
      const behind = isSwing(shownWeek);
      const label = pace(shownWeek);
      const alt =
        `Fin de semaine projetée à ${shownWeek.finish} % : ` +
        `${shownWeek.percent} % pour ${shownWeek.elapsed} % écoulés`;

      parts.push(
        <Box flexDirection="row" alignItems="center" columnGap={1}>
          {'terminal' !== e.surface && 'Svg' in elements ? (
            <elements.Svg source={gauge(shownWeek, behind)} alt={alt} width={40} height={16} />
          ) : (
            <Text color={behind ? 'warning' : undefined} dimColor={!behind}>
              {behind ? '▶' : shownWeek.finish < 100 ? '◀' : '◆'}
            </Text>
          )}
          <Text color={behind ? 'warning' : undefined} dimColor={!behind} tabular>
            {label}
          </Text>
        </Box>,
      );
    }

    if (null !== shownCache && !e.props.isWorking) {
      const left = Math.ceil((shownCache.since + ttl - shownCache.now) / MINUTE_MS);
      const fraction = left / (ttl / MINUTE_MS);
      const soon = left > 0 && left <= 10;
      const end = HOUR_MINUTE.format(shownCache.since + ttl);
      const color = left <= 0 ? 'suggestion' : soon ? 'warning' : undefined;
      const alt =
        left <= 0
          ? `Cache froid : le prochain message relit ${null === shownUsage ? 'tout' : kilo(tokens)} sans cache`
          : `Cache chaud jusqu'à ${end}`;

      parts.push(
        <Box flexDirection="row" alignItems="center" columnGap={1}>
          {'terminal' !== e.surface && 'Svg' in elements ? (
            <elements.Svg source={timer(fraction, soon)} alt={alt} width={16} height={16} />
          ) : (
            <Text color={color} dimColor={undefined === color}>
              {left <= 0 ? '◌' : quarter(fraction * 100)}
            </Text>
          )}
          <Text color={color} dimColor={undefined === color} tabular>
            {left <= 0 ? 'froid' : `→ ${end}`}
          </Text>
        </Box>,
      );
    }

    if (tokens >= plafond || (tokens >= seuil && null !== reached)) {
      parts.push(
        <Text color="error" weight="semibold">
          Handoff maintenant
        </Text>,
      );
    } else if (tokens >= seuil) {
      parts.push(<Text color="warning">Handoff au prochain palier</Text>);
    }

    return (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={2}>
        {parts}
      </Box>
    );
  });
};
