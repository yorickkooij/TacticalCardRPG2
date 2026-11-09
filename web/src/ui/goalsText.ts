import { getCard, getTile, winProgress } from '../core';
import type { GameState, LoseCondition, LossReason, Outcome, PlayerId, WinCondition } from '../core';
import { RESOURCE_NAME, escapeHtml, possessive } from './text';

// Human-readable win/lose conditions, progress and outcomes.

const plural = (name: string, n: number) =>
  n === 1 ? name : /(s|sh|ch|x)$/i.test(name) ? `${name}es` : `${name}s`;
const cardName = (id: string) => getCard(id).name;
const at = (p: { x: number; y: number }) => `(${p.x}, ${p.y})`;
const applies = (c: { players?: PlayerId[] }, p: PlayerId) => !c.players || c.players.includes(p);

export function describeWin(state: GameState, c: WinCondition): string {
  switch (c.type) {
    case 'eliminate':
      return 'Wipe every opponent off the board';
    case 'buildings':
      return `Own ${c.count} ${plural(c.card ? cardName(c.card) : 'building', c.count)}`;
    case 'units': {
      const what = plural(c.card ? cardName(c.card) : 'unit', c.count);
      const where = c.at
        ? ` on the ${cardName(getTile(state, c.at)?.card ?? 'Fields')} at ${at(c.at)}`
        : c.onTile
          ? ` on ${plural(cardName(c.onTile), 2)}`
          : '';
      return `Have ${c.count} ${what}${where}`;
    }
    case 'production':
      return `Harvest ${c.amount} ${RESOURCE_NAME[c.resource].toLowerCase()} in one turn`;
    case 'holdTile': {
      const tile = getTile(state, c.pos);
      const name = tile ? cardName(tile.card) : 'tile';
      return `Hold the ${name} at ${at(c.pos)} for ${c.turns} of your turns`;
    }
  }
}

export function describeLose(c: LoseCondition): string {
  switch (c.type) {
    case 'deckEmpty':
      return 'Your deck is empty when your turn starts';
    case 'turnLimit':
      return `Round ${c.rounds} ends`;
    case 'unitDefeated':
      return `Your ${cardName(c.card)} is defeated`;
  }
}

function progressText(state: GameState, player: PlayerId, c: WinCondition, i: number): string {
  const { current, target } = winProgress(state, player, c, i);
  switch (c.type) {
    case 'eliminate':
      return `${current}/${target} out`;
    case 'production':
      return `${current}/${target} per turn now`;
    case 'holdTile':
      return `${current}/${target} turns`;
    default:
      return `${current}/${target}`;
  }
}

function loseStatus(state: GameState, player: PlayerId, c: LoseCondition): string {
  const p = state.players.find((x) => x.id === player)!;
  switch (c.type) {
    case 'deckEmpty':
      return `${p.deck.length} left`;
    case 'turnLimit':
      return `now round ${state.turn.round}`;
    case 'unitDefeated':
      return '';
  }
}

/** Objectives list for the turn panel, from `player`'s point of view. */
export function goalsHtml(state: GameState, player: PlayerId): string {
  const wins = state.goals.win
    .map((c, i) => [c, i] as const)
    .filter(([c]) => applies(c, player))
    .map(
      ([c, i]) =>
        `<li><span>${escapeHtml(describeWin(state, c))}</span> <span class="progress">${progressText(state, player, c, i)}</span></li>`,
    )
    .join('');
  const loses = state.goals.lose
    .filter((c) => applies(c, player))
    .map((c) => {
      const status = loseStatus(state, player, c);
      return `<li><span>${escapeHtml(describeLose(c))}</span>${status ? ` <span class="progress">${status}</span>` : ''}</li>`;
    })
    .join('');
  if (!wins && !loses) return '<p class="hint">No objectives: free play.</p>';
  return `${wins ? `<h3>Win if you…</h3><ul class="goal-list win">${wins}</ul>` : ''}${
    loses ? `<h3>Lose if…</h3><ul class="goal-list lose">${loses}</ul>` : ''
  }`;
}

export function lossText(state: GameState, player: PlayerId, reason: LossReason): string {
  const name = state.players.find((p) => p.id === player)?.name ?? `P${player}`;
  if (reason.type === 'eliminated') return `${name} was wiped off the board.`;
  const c = reason.condition;
  switch (c.type) {
    case 'deckEmpty':
      return `${name} ran out of cards.`;
    case 'turnLimit':
      return `${name} ran out of time (round ${c.rounds} is over).`;
    case 'unitDefeated':
      return `${possessive(name)} ${cardName(c.card)} was defeated.`;
  }
}

export function outcomeText(state: GameState, outcome: Outcome): { title: string; detail: string } {
  const winner = state.players.find((p) => p.id === outcome.winner);
  const title = winner ? `${winner.name} wins!` : 'Nobody wins';
  switch (outcome.reason.type) {
    case 'win':
      return { title, detail: `Objective reached: ${describeWin(state, outcome.reason.condition)}.` };
    case 'lastStanding':
      return { title, detail: 'Every other player is out of the game.' };
    case 'allLost':
      return { title, detail: 'Every player is out of the game.' };
  }
}
