import {
  BASE_AP,
  HAND_LIMIT,
  PLAY_AP_COST,
  RESOURCES,
  canAfford,
  drawCost,
  shuffleCost,
  playApCost,
  getCard,
  getTile,
  harvestTotal,
  hasNight,
  isNight,
  fortificationLeft,
  hasMovesLeft,
  movementLeft,
  movementOf,
  statSources,
  tileStats,
  unitStats,
  validate,
} from '../core';
import type { CardKind, GameState, Player, PlayerId, Pos, Resources, StatSource } from '../core';
import { RESOURCE_ICON } from '../render/assets';
import { cardHtml } from './cardHtml';
import { cardTooltipHtml } from './cardTooltip';
import { goalsHtml, outcomeText } from './goalsText';
import { REASON_TEXT, RESOURCE_HINT, RESOURCE_NAME, escapeHtml, icon, possessive } from './text';

/** A cost: its non-zero resources, or "free" when there are none. */
function costHtml(cost: Partial<Resources> | undefined): string {
  return resourceList(cost, '<span class="free">free</span>');
}

/** A hand card's cost as icons only: 2 food is two food icons; "free" when there are none. */
function costIconsHtml(cost: Partial<Resources> | undefined): string {
  const icons = RESOURCES.flatMap((k) => Array<string>(Math.max(0, cost?.[k] ?? 0)).fill(icon(RESOURCE_ICON[k], RESOURCE_NAME[k])));
  return icons.length ? icons.join('') : '<span class="free">free</span>';
}

function resourceList(r: Partial<Resources> | undefined, empty = ''): string {
  const parts = RESOURCES.filter((k) => (r?.[k] ?? 0) !== 0).map(
    (k) => `<span class="res">${icon(RESOURCE_ICON[k], k)}${r![k]}</span>`,
  );
  return parts.length ? parts.join('') : empty;
}

/** "Forest 2 · Road −1" style breakdown; empty when the tile alone explains the number. */
function sourcesHtml(sources: StatSource[]): string {
  if (sources.length < 2) return '';
  const parts = sources.map((s, i) => `${escapeHtml(s.label)} ${i && s.amount > 0 ? '+' : ''}${s.amount}`.replace('-', '−'));
  return ` <span class="hint">(${parts.join(' · ')})</span>`;
}

const activePlayer = (s: GameState): Player => s.players.find((p) => p.id === s.turn.player)!;

/** Alone against the game (everyone else idle or AI) your turn is the whole day. */
const endLabel = (s: GameState) =>
  s.players.filter((p) => !p.lost && !p.idle && !p.ai).length > 1 ? 'End turn' : 'End day';

// ------------------------------------------------------------------ player tabs (XNA PlayerInfoTab)

/** `shown` lets the resource numbers lag behind the real state while a harvest animates. */
export function renderPlayers(el: HTMLElement, state: GameState, shown: GameState = state) {
  // Time sits at the top of the calendar when there is one
  const shownRes = calendarEvents(state, state.turn.player).size ? RESOURCES.filter((r) => r !== 'ap') : RESOURCES;
  el.innerHTML = state.players
    .map((p) => {
      const res = shown.players.find((x) => x.id === p.id)!.resources;
      const active = p.id === state.turn.player;
      return `
      <div class="tab ${active ? 'active' : ''}" style="--pc:${p.color}" ${active ? 'aria-current="true"' : ''}>
        <img class="portrait" src="assets/mugshots/earl_1.png" alt="">
        ${
          // your own tab: no name, deck or hand (the deck and hand show those); Day only without a calendar
          active
            ? calendarEvents(state, p.id).size
              ? ''
              : `<span class="who"><span class="cards">Day ${state.turn.day}</span></span>`
            : `<span class="who">
          <span class="chip">${escapeHtml(p.name)}</span>
          <span class="cards" title="Cards left in their deck">Deck ${p.deck.length}</span>
          <span class="cards" title="Cards in their hand">Hand ${p.hand.length}</span>
        </span>`
        }
        <span class="resources">${shownRes.map(
          (r) => `<span class="res-cell" data-res="${r}" title="${escapeHtml(RESOURCE_HINT[r])}">
            <span class="res-name">${RESOURCE_NAME[r]}</span>
            <span class="res-value">${icon(RESOURCE_ICON[r], RESOURCE_NAME[r])}<b>${res[r]}</b></span>
          </span>`,
        ).join('')}</span>
      </div>`;
    })
    .join('');
}

/** The active player's time, for the top of the calendar (`shown` lags like the tabs). */
export function calendarTimeHtml(state: GameState, shown: GameState = state): string {
  const ap = shown.players.find((x) => x.id === state.turn.player)!.resources.ap;
  return `<span class="res-name">${icon(RESOURCE_ICON.ap, '')}${RESOURCE_NAME.ap}:</span><b class="res-value">${ap}</b>`;
}

// ------------------------------------------------------------------ turn panel

const BACKS: Record<CardKind, string> = {
  environment: 'card_closed_nature',
  settlement: 'card_closed_manmade',
  building: 'card_building_back',
  unit: 'card_unit_back',
};

export interface TurnPanelEls {
  title: HTMLElement;
  phases: HTMLElement;
  deck: HTMLButtonElement;
  deckTop: HTMLImageElement;
  deckLabel: HTMLElement;
  deckCost: HTMLElement;
  shuffle: HTMLButtonElement;
  help: HTMLElement;
  endPhase: HTMLButtonElement;
  harvestPreview: HTMLElement;
  goals: HTMLElement;
  calendar: HTMLElement;
}

/** Calendar events for `player` by day. For now the only event is their last day (turnLimit): a skull. */
function calendarEvents(state: GameState, player: PlayerId): Map<number, string> {
  const events = new Map<number, string>();
  for (const c of state.goals.lose)
    if (c.type === 'turnLimit' && (!c.players || c.players.includes(player))) events.set(c.days, 'skull');
  return events;
}

/**
 * Every day up to the last event, laid out like a calendar (CSS wraps the rows). Event days
 * show their icon instead of the number; so do daybreak (sun) and nightfall (moon), and
 * night days are shaded. Empty when there are no events (light changes don't count).
 */
export function calendarHtml(state: GameState, player: PlayerId): string {
  const today = state.turn.day;
  const events = calendarEvents(state, player);
  const lastDay = Math.max(0, ...events.keys());
  const withNight = hasNight(state);
  const night = (d: number) => isNight(d, state.players.length);
  return Array.from({ length: lastDay }, (_, i) => {
    const d = i + 1;
    // sun or moon where the light changes, unless a real event takes the day
    const light = withNight && (d === 1 || night(d) !== night(d - 1)) ? (night(d) ? 'moon' : 'sun') : undefined;
    const event = events.get(d) ?? light;
    const cls = ['day', d < today && 'past', d === today && 'today', withNight && night(d) && 'night', event].filter(Boolean).join(' ');
    const what = { skull: ': your last day', sun: ': daybreak', moon: ': nightfall' }[event ?? ''] ?? '';
    const title = `Day ${d}${d === today ? ' (today)' : ''}${what}`;
    return `<li class="${cls}" title="${title}">${event ? icon(`icon_${event}`, title) : d}</li>`;
  }).join('');
}

export function renderTurnPanel(els: TurnPanelEls, state: GameState, busy: boolean) {
  const p = activePlayer(state);
  const { phase, day, drawn } = state.turn;
  const setup = phase === 'setup';
  els.goals.innerHTML = goalsHtml(state, p.id);
  els.calendar.innerHTML = calendarHtml(state, p.id);
  els.calendar.parentElement!.hidden = !els.calendar.innerHTML;
  // a tall calendar scrolls: bring today into view when the day changes (not on every render)
  const todayCell = els.calendar.querySelector<HTMLElement>('.today');
  if (todayCell && els.calendar.dataset.day !== String(day)) {
    els.calendar.dataset.day = String(day);
    const cal = els.calendar.getBoundingClientRect();
    els.calendar.scrollTop += todayCell.getBoundingClientRect().top - cal.top - cal.height / 2;
  }
  if (state.outcome) {
    const { title } = outcomeText(state, state.outcome);
    els.title.textContent = `Game over · ${title}`;
    els.help.textContent = 'Start a new game from the menu above.';
    els.endPhase.textContent = 'Game over';
    els.endPhase.disabled = true;
    els.deck.disabled = true;
    els.deck.classList.remove('pulse');
    els.shuffle.disabled = true;
    return;
  }
  els.title.innerHTML = setup
    ? `<span class="swatch" style="--pc:${p.color}"></span>${escapeHtml(p.name)} founds <span class="hint">· setup</span>`
    : `<span class="swatch" style="--pc:${p.color}"></span>${escapeHtml(possessive(p.name))} turn <span class="hint">· day ${day}</span>`;
  els.phases.querySelectorAll<HTMLElement>('li').forEach((li) => {
    const ph = li.dataset.phase;
    li.hidden = ph === 'move' && !!state.noMovePhase;
    li.classList.toggle('current', ph === phase);
    li.classList.toggle('done', !setup && (ph === 'harvest' || (ph === 'place' && phase === 'move')));
  });

  // XNA showed the back of the top card, so you can see what *kind* of card comes next.
  const top = p.deck.at(-1);
  els.deckTop.src = top ? `assets/cards/${BACKS[getCard(top.card).kind]}.png` : 'assets/cards/card_none.png';
  const canDraw = validate(state, { type: 'draw', player: p.id });
  const nextDraw = drawCost(drawn);
  els.deck.disabled = busy || !canDraw.ok;
  els.deck.classList.toggle('pulse', canDraw.ok && !busy && drawn === 0);
  els.deck.title = canDraw.ok
    ? `Draw a card${nextDraw ? ` for ${nextDraw} time` : ' (free)'}; each further draw this turn costs 1 time more`
    : `Can't draw: ${REASON_TEXT[canDraw.reason]}`;
  els.deckLabel.textContent = `Deck: ${p.deck.length}`;
  // inside the deck button, so clicking it draws
  els.deckCost.hidden = phase !== 'place';
  // always a number (0, not "free"), so the panel keeps its size; the first draw is usually auto-drawn anyway
  els.deckCost.innerHTML = `<span class="deck-cost-label">draw:</span>${icon(RESOURCE_ICON.ap, RESOURCE_NAME.ap)}<b>${nextDraw}</b>`;
  const canShuffle = validate(state, { type: 'shuffle', player: p.id });
  els.shuffle.disabled = busy || !canShuffle.ok;
  els.shuffle.innerHTML = `Shuffle: ${costHtml({ ap: shuffleCost(state.turn.shuffled) })}`;

  if (setup) {
    const card = getCard(state.setup!.card).name;
    els.help.textContent = `Before the game starts, each player places a free ${card} on an empty spot.${
      state.setup!.exclusiveQuadrants && state.players.length > 1
        ? ` Only one player may settle in each quarter of the board.${state.width % 2 || state.height % 2 ? ' The shaded middle belongs to no quarter.' : ''}`
        : ''
    }`;
    els.endPhase.textContent = `Place your ${card} first`;
  } else if (phase === 'place') {
    els.help.textContent =
      p.hand.length >= HAND_LIMIT
        ? `Hand full (${HAND_LIMIT}). Play cards from your hand onto the board.`
        : `Your first draw each turn is free, then 1, 2, … time. Playing a card costs ${PLAY_AP_COST} time plus its own cost; a unit costs 1 more for every earlier play of that card (killed units return to your hand). Your first shuffle each turn is free, then 1, 2, … time. Time left over is lost when your day ends; moving uses movement points, not time.`;
    // nothing could move or attack: the movement phase would end straight away, so skip it
    els.endPhase.textContent = hasMovesLeft(state, p.id) ? 'To movement →' : endLabel(state);
  } else {
    els.help.textContent =
      'Click one of your tiles with units, tick who goes, then click a green tile. Moving is free: each unit has movement points per turn, and each step costs the travel cost in the tile\'s top-left corner (a Road can make it free). A unit that hasn\'t moved yet can always take one step. Attacking a tile: first beat its units, then its fortification (top-right corner). Damage stays: at the start of your turn each of your tiles heals by its regen.';
    els.endPhase.textContent = endLabel(state);
  }
  els.endPhase.disabled = busy || setup;

  const next = harvestTotal(state, p.id);
  const base = BASE_AP > 0 ? `${BASE_AP} base time, plus ` : '';
  els.harvestPreview.innerHTML = `Your next harvest: ${base}${resourceList(next, 'nothing yet')}`;
}

// ------------------------------------------------------------------ hand (XNA Hand window)

export interface HandHandlers {
  select(index: number): void;
  hover(index: number | null): void;
  /** pointerdown on a playable card (starts a possible drag). */
  press(index: number, e: PointerEvent): void;
}

export function renderHand(
  el: HTMLElement,
  state: GameState,
  selectedIndex: number | null,
  hidden: boolean,
  on: HandHandlers,
  draggingIndex: number | null = null,
) {
  const p = activePlayer(state);
  if (hidden) {
    el.innerHTML = '<p class="hint">Hidden until the turn starts.</p>';
    return;
  }
  if (p.hand.length === 0) {
    el.innerHTML = '<p class="hint">Your hand is empty. Draw from your deck.</p>';
    return;
  }
  const founding = state.turn.phase === 'setup';
  const placing = state.turn.phase === 'place';
  el.innerHTML = p.hand
    .map((card, i) => {
      const c = getCard(card.card);
      // Founding: only the setup card can be played, and it's free.
      const isFoundingCard = founding && card.card === state.setup?.card;
      const apCost = founding ? 0 : playApCost(card);
      const affordable = founding || (canAfford(p.resources, c) && p.resources.ap >= apCost);
      const disabled = founding ? !isFoundingCard : !placing || !affordable;
      const why = founding
        ? isFoundingCard
          ? `Drag your ${c.name} onto the board (or click it, then a highlighted spot). Free.`
          : 'Found your settlement first'
        : !placing
          ? 'Cards are played in the placement phase'
          : !affordable
            ? "Can't afford"
            : `Play ${c.name} (${apCost} time to play${c.cost ? ' plus the card cost' : ''}). Drag it onto the board, or click it and then a spot.`;
      const cost = founding ? undefined : { ...c.cost, ap: apCost };
      return `
        <button type="button" class="hand-card ${selectedIndex === i ? 'selected' : ''} ${draggingIndex === i ? 'dragging' : ''}"
          data-index="${i}" ${disabled ? 'disabled' : ''} title="${escapeHtml(why)}" aria-label="${escapeHtml(c.name)}">
          ${cardHtml(c)}
          <span class="cost">${costIconsHtml(cost)}</span>
        </button>`;
    })
    .join('');
  el.querySelectorAll<HTMLButtonElement>('.hand-card').forEach((b) => {
    const i = Number(b.dataset.index);
    b.addEventListener('click', () => on.select(i));
    b.addEventListener('pointerdown', (e) => {
      if (!b.disabled) on.press(i, e);
    });
    // The browser's own image drag would steal the pointer (pointercancel) from our drag.
    b.addEventListener('dragstart', (e) => e.preventDefault());
    // Touch fires enter/leave around every tap, which would close the popup at once: taps show it instead
    // (main.ts for playable cards; disabled ones get no click).
    b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && on.hover(i));
    b.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && on.hover(null));
    b.addEventListener('pointerup', (e) => b.disabled && e.pointerType !== 'mouse' && on.hover(i));
    b.addEventListener('focus', () => on.hover(i));
    b.addEventListener('blur', () => on.hover(null));
  });
}

/** The card face shown under the pointer while dragging. */
export function dragGhostHtml(cardId: string): string {
  return cardHtml(getCard(cardId));
}

/** Card details for the hover window (XNA InfoWindow showed the hovered hand card). */
export function cardInfoHtml(cardId: string): string {
  const def = getCard(cardId);
  return `<div class="card-detail">${cardHtml(def)}<div class="card-text">${cardTooltipHtml(def)}</div></div>`;
}

// ------------------------------------------------------------------ tile info

export interface UnitPicker {
  selected: ReadonlySet<number>;
  onToggle(uid: number): void;
}

/**
 * Tile details. Without a picker: the full read-only view (for the hover window).
 * With a picker: just the unit list with tick boxes (for the move selection panel).
 */
export function tileInfoHtml(state: GameState, pos: Pos, picker?: UnitPicker): string {
  const tile = getTile(state, pos);
  if (!tile) return `<p class="hint">Empty (${pos.x}, ${pos.y})</p>`;
  const def = getCard(tile.card);
  const stats = tileStats(state, pos);
  const owner = state.players.find((p) => p.id === tile.owner);

  const units = tile.units
    .map((u) => {
      const s = unitStats(state, pos, u.uid);
      const bonus = s.activeEffects.map((a) => escapeHtml(a.effect.label)).join(', ');
      const spent = movementLeft(u) <= 0; // already used all its movement this turn
      const check = picker
        ? `<input type="checkbox" class="pick" data-uid="${u.uid}" ${picker.selected.has(u.uid) ? 'checked' : ''}
             ${spent ? 'disabled' : ''} aria-label="Move ${escapeHtml(getCard(u.card).name)}">`
        : '';
      const cls = picker ? (spent ? 'spent' : `pickable ${picker.selected.has(u.uid) ? 'picked' : ''}`) : '';
      return `<li class="${cls}" ${picker && spent ? 'title="Already moved as far as it can this turn"' : ''}>
        ${check}
        <img class="sprite" src="assets/cards/${u.sprite}.png" alt="">
        <span class="cname">${escapeHtml(getCard(u.card).name)}</span>
        <span class="stats">
          ${icon(`icon_${s.type}2`, `${s.type} · attack`)}${s.attack}
          ${icon('icon_health2', 'defense')}${s.defense}/${s.maxDefense}
          <span class="mp" title="Movement points left this turn">${icon('icon_move', 'movement')}${movementLeft(u)}/${movementOf(u)}</span>
        </span>
        ${bonus ? `<span class="bonus">✦ ${bonus}</span>` : ''}
      </li>`;
    })
    .join('');
  const buildings = tile.buildings
    .map(
      (b) => `<li><img class="sprite" src="assets/cards/${b.sprite}.png" alt="">
        <span class="cname">${escapeHtml(getCard(b.card).name)}</span></li>`,
    )
    .join('');
  const effects = stats.activeEffects
    .filter((a) => a.effect.target !== 'unitsHere' && !getCard(a.source).combat)
    .map((a) => `<li>✦ ${escapeHtml(a.effect.label)}</li>`)
    .join('');

  if (picker) return `<ul class="contents">${units}</ul>`;

  return `
    <div class="tile-head">
      <img class="sprite" src="assets/cards/${tile.sprite}.png" alt="">
      <div>
        <strong>${escapeHtml(def.name)}</strong>
        <span class="owner" style="--pc:${owner?.color ?? '#888'}">${owner ? escapeHtml(owner.name) : 'Neutral'}</span>
        <div class="hint">(${pos.x}, ${pos.y})</div>
      </div>
    </div>
    <div class="row"><span class="label">Yield</span>${resourceList(stats.yield, '—')}</div>
    <div class="row" title="Movement points a unit spends to step onto this tile (only your own tiles can be entered)">
      <span class="label">Travel</span>${icon('icon_move', 'travel cost')}${
        stats.travelCost === null ? 'impassable' : `${stats.travelCost}${sourcesHtml(statSources(state, pos, 'travelCost'))}`
      }</div>
    ${
      stats.fortification > 0
        ? `<div class="row" title="Once the defending units are gone, each attacking unit strikes it once for its attack. At 0 the tile is captured. Damage stays until healed by the tile's regen."><span class="label">Fortification</span>${icon('icon_fort', 'fortification')}${fortificationLeft(state, pos)}/${stats.fortification}${sourcesHtml(statSources(state, pos, 'fortification'))}</div>`
        : ''
    }
    ${
      stats.regen > 0
        ? `<div class="row" title="At the start of the owner's turn, each of their units here and the fortification heal this much"><span class="label">Regen</span>${icon('icon_health', 'regen')}${stats.regen}${sourcesHtml(statSources(state, pos, 'regen'))}</div>`
        : ''
    }
    <div class="row"><span class="label">Slots</span>
      ${icon('icon_units', 'units')}${tile.units.length}/${stats.unitSlots}
      ${icon('icon_buildings', 'buildings')}${tile.buildings.length}/${stats.buildingSlots}
    </div>
    ${effects ? `<ul class="effects">${effects}</ul>` : ''}
    ${units ? `<h3>Units</h3><ul class="contents">${units}</ul>` : ''}
    ${buildings ? `<h3>Buildings</h3><ul class="contents">${buildings}</ul>` : ''}
  `;
}

/** Move selection panel: the source tile's units with tick boxes. */
export function renderUnitPicker(el: HTMLElement, state: GameState, pos: Pos, picker: UnitPicker) {
  el.innerHTML = tileInfoHtml(state, pos, picker);
  el.querySelectorAll<HTMLInputElement>('input.pick').forEach((cb) =>
    cb.addEventListener('change', () => picker.onToggle(Number(cb.dataset.uid))),
  );
  el.querySelectorAll<HTMLLIElement>('li.pickable').forEach((li) =>
    li.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      li.querySelector<HTMLInputElement>('input.pick')?.click();
    }),
  );
}
