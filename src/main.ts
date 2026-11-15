import { Application } from 'pixi.js';
import { apply, attackTargets, chooseAction, createScenarioGame, drawCost, getCard, getTile, groupAllowance, hasMovesLeft, hasPlaysLeft, movementLeft, routesFrom, validate } from './core';
import type { Action, CardInstance, GameEvent, GameState, Player, PlayerId, Pos, Scenario } from './core';
import { loadTextures } from './render/assets';
import { BoardView, moveTargets } from './render/boardView';
import type { MovePlan } from './render/boardView';
import { calendarTimeHtml, cardInfoHtml, dragGhostHtml, renderHand, renderPlayers, renderTurnPanel, renderUnitPicker, tileInfoHtml } from './ui/panels';
import { HandDrag } from './ui/handDrag';
import { HoverCard } from './ui/hoverCard';
import type { UnitPicker } from './ui/panels';
import { playSound } from './ui/sound';
import { REASON_TEXT, escapeHtml, possessive } from './ui/text';
import { CombatDialog } from './ui/combatDialog';
import { lossText, outcomeText } from './ui/goalsText';
import { DEFAULT_SCENARIO, SANDBOX, SCENARIOS, getScenario } from './data/scenarios';
import { markCleared } from './data/progress';

// Milestone 3: hot-seat game loop.
// Turn = harvest (automatic) → place (draw + play cards) → move (milestone 4) → next player.

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = {
  board: $('board'),
  banner: $('banner'),
  toast: $('toast'),
  toastAction: $<HTMLButtonElement>('toast-action'),
  players: $('players'),
  hand: $('hand'),
  handBar: $('hand-bar'),
  selection: $('selection'),
  selectionTitle: $('selection-title'),
  selectionBody: $('selection-body'),
  status: $('status'),
  newGame: $<HTMLButtonElement>('new-game'),
  gameoverNext: $<HTMLButtonElement>('gameover-next'),
  log: $('log'),
  pass: $('pass'),
  gameover: $('gameover'),
  gameoverTitle: $('gameover-title'),
  gameoverDetail: $('gameover-detail'),
  gameoverLosses: $('gameover-losses'),
  gameoverView: $<HTMLButtonElement>('gameover-view'),
  passTitle: $('pass-title'),
  passRound: $('pass-round'),
  passStart: $<HTMLButtonElement>('pass-start'),
  story: $('story'),
  storyTitle: $('story-title'),
  storyText: $('story-text'),
  zoomIn: $<HTMLButtonElement>('zoom-in'),
  zoomOut: $<HTMLButtonElement>('zoom-out'),
  calendarEnd: $<HTMLButtonElement>('calendar-end'),
  calendarPanel: $('calendar-panel'),
  calendarTime: $('calendar-time'),
  storyStart: $<HTMLButtonElement>('story-start'),
  turn: {
    title: $('turn-title'),
    phases: document.querySelector<HTMLElement>('.phases')!,
    deck: $<HTMLButtonElement>('deck'),
    deckTop: $<HTMLImageElement>('deck-top'),
    deckLabel: $('deck-label'),
    deckCost: $('deck-cost'),
    shuffle: $<HTMLButtonElement>('shuffle'),
    help: $('phase-help'),
    endPhase: $<HTMLButtonElement>('end-phase'),
    harvestPreview: $('harvest-preview'),
    goals: $('goals'),
    calendar: $('calendar'),
  },
};
const DEFAULT_STATUS = el.status.textContent ?? '';

interface UiState {
  game: GameState;
  selectedIndex: number | null;
  selectedPos: Pos | null;
  hoverPos: Pos | null;
  busy: boolean;
  /** Pass-the-device screen is up; the hand must not be shown. */
  handHidden: boolean;
  /** Move phase: source tile and the units ticked for moving. */
  moveFrom: Pos | null;
  moveUnits: Set<number>;
}

let ui: UiState;
/** Scenario that New game / Retry (re)starts: picked on the start page (index.html) and passed as ?scenario=<id>. */
const requested = new URLSearchParams(location.search).get('scenario');
const scenarioId = [...SCENARIOS, ...SANDBOX].some((sc) => sc.id === requested) ? requested! : DEFAULT_SCENARIO.id;
let board: BoardView;
let app: Application;
const combat = new CombatDialog($('combat'), {
  state: () => ui.game,
  dispatch,
  onClosed: () => {
    clearMove();
    setStatus(null);
    renderAll();
    // the fight may have used up the last thing this player could do
    if (movementOver()) void autoEndPhase();
  },
});

const active = (): Player => ui.game.players.find((p) => p.id === ui.game.turn.player)!;
const playerName = (id: PlayerId) => ui.game.players.find((p) => p.id === id)?.name ?? `P${id}`;
/** The hand card being played (selected, or being dragged). */
const selectedCard = (): CardInstance | null => {
  const phase = ui.game.turn.phase;
  return ui.selectedIndex !== null && !ui.handHidden && (phase === 'place' || phase === 'setup')
    ? (active().hand[ui.selectedIndex] ?? null)
    : null;
};

/** Status line prompting the active player to found their settlement. */
function foundingPrompt() {
  const card = ui.game.setup?.card;
  if (!card) return;
  const rule = ui.game.setup!.exclusiveQuadrants && ui.game.players.length > 1
    ? ' Not in a quarter of the board another player already settled.'
    : '';
  setStatus(
    `${escapeHtml(active().name)}: drag your free <b>${escapeHtml(getCard(card).name)}</b> from your hand onto the board.${rule}`,
  );
}

function newGame() {
  const scenario = getScenario(scenarioId);
  ui = {
    game: createScenarioGame(scenario),
    selectedIndex: null,
    selectedPos: null,
    hoverPos: null,
    busy: false,
    handHidden: false,
    moveFrom: null,
    moveUnits: new Set(),
  };
  el.log.innerHTML = '';
  setStatus(null);
  log(`New game: ${scenario.name} (${scenario.width}×${scenario.height}).`, 'turn');
  if (ui.game.turn.phase === 'setup') {
    log(`Setup: ${active().name} founds a settlement first.`);
    foundingPrompt();
  } else log(`Day 1: ${possessive(active().name)} turn.`, 'turn');
}

// ------------------------------------------------------------------ rendering

function movePlan(): MovePlan | null {
  if (!ui.moveFrom || ui.game.turn.phase !== 'move') return null;
  return {
    from: ui.moveFrom,
    unitCount: ui.moveUnits.size,
    allowance: groupAllowance(ui.game, ui.moveFrom, [...ui.moveUnits]),
    routes: routesFrom(ui.game, ui.moveFrom, active().id),
  };
}

const unitPicker: UnitPicker = {
  get selected() {
    return ui.moveUnits;
  },
  onToggle(uid) {
    if (ui.moveUnits.has(uid)) ui.moveUnits.delete(uid);
    else ui.moveUnits.add(uid);
    renderAll();
  },
};

/** Hand card under the pointer, shown in the hover window (XNA: info.setCard(hand.Active())). */
let hoverHandIndex: number | null = null;
const hoverCard = new HoverCard($('hover-card'));

/** Hover window (tile or hand card) + the move selection panel. */
function renderInfo() {
  // Move selection: clickable tick boxes need a fixed home, so they live in the sidebar.
  if (ui.moveFrom && ui.game.turn.phase === 'move') {
    const tile = getTile(ui.game, ui.moveFrom)!;
    el.selection.hidden = false;
    el.selectionTitle.textContent = `Moving from ${getCard(tile.card).name} (${ui.moveFrom.x}, ${ui.moveFrom.y})`;
    renderUnitPicker(el.selectionBody, ui.game, ui.moveFrom, unitPicker);
  } else {
    el.selection.hidden = true;
  }

  if (ui.handHidden || !el.pass.hidden || combat.open) {
    hoverCard.hide();
    return;
  }
  const card = hoverHandIndex !== null ? active().hand[hoverHandIndex] : undefined;
  const cardEl = card ? el.hand.querySelector<HTMLElement>(`.hand-card[data-index="${hoverHandIndex}"] .card`) : null;
  if (card && cardEl) {
    hoverCard.show(`card:${card.uid}`, () => cardInfoHtml(card.card), cardEl.getBoundingClientRect(), 'above');
    return;
  }
  // Board: the hovered tile, or the one pinned by clicking (also how touch screens see info).
  const pos = ui.hoverPos ?? ui.selectedPos;
  if (pos && getTile(ui.game, pos)) {
    hoverCard.show(`tile:${pos.x},${pos.y}`, () => tileInfoHtml(ui.game, pos), board.cellClientRect(pos), 'side');
  } else {
    hoverCard.hide();
  }
}

function hoverHandCard(index: number | null) {
  hoverHandIndex = index;
  renderInfo();
}

function renderAll(shownResources?: GameState) {
  hoverCard.invalidate(); // the game state may have changed under the hover window
  board.update(ui.game, {
    activePlayer: ui.game.turn.player,
    selectedCard: selectedCard(),
    selectedPos: ui.moveFrom ? null : ui.selectedPos,
    phase: ui.game.turn.phase,
    move: movePlan(),
  });
  renderPlayers(el.players, ui.game, shownResources);
  el.calendarTime.innerHTML = calendarTimeHtml(ui.game, shownResources);
  fitCornerTools();
  // the computer's hand is never shown
  const hidden = ui.handHidden || !!active().ai;
  renderTurnPanel(el.turn, ui.game, ui.busy || hidden);
  placeCalendar(); // it may just have been shown
  el.calendarEnd.textContent = el.turn.endPhase.textContent;
  el.calendarEnd.disabled = el.turn.endPhase.disabled;
  fitCalendarDays(); // End day's text may have changed the calendar's width
  snapIcons(); // after everything that moves them has rendered
  const placing = ui.game.turn.phase === 'place' && !hidden;
  const founding = ui.game.turn.phase === 'setup';
  // Outside placement the hand and deck windows are dimmed (XNA hid them).
  // During the founding round they stay bright (the deck greyed out) to show what's coming.
  el.handBar.classList.toggle('lowered', !placing && !founding);
  // After playing a card the next one slides under the pointer, so keep the index if it still exists.
  if (hoverHandIndex !== null && (hoverHandIndex >= active().hand.length || !placing)) hoverHandIndex = null;
  renderHand(
    el.hand,
    ui.game,
    ui.selectedIndex,
    hidden,
    { select: selectHandCard, hover: hoverHandCard, press: pressHandCard },
    handDrag.active ? ui.selectedIndex : null,
  );
  renderInfo();
  // nothing left to draw or play: say so, with the way on, instead of ending the phase for them
  const done = !ui.busy && !hidden && placementOver();
  el.toast.hidden = !done;
  if (done) el.toastAction.textContent = el.turn.endPhase.textContent;
}

function clearMove() {
  ui.moveFrom = null;
  ui.moveUnits = new Set();
}

/** Select a tile's units as the move source (every unit that can still move is ticked). */
function startMoveFrom(pos: Pos) {
  const tile = getTile(ui.game, pos)!;
  ui.moveFrom = pos;
  ui.moveUnits = new Set(tile.units.filter((u) => movementLeft(u) > 0).map((u) => u.uid));
  ui.selectedPos = null;
  setStatus(`Moving from ${escapeHtml(getCard(tile.card).name)}. Untick units to leave them behind; click a green tile.`);
}

function setStatus(html: string | null, kind: 'info' | 'error' = 'info') {
  el.status.innerHTML = html ?? escapeHtml(DEFAULT_STATUS);
  el.status.classList.toggle('error', kind === 'error');
}

function log(text: string, kind: 'normal' | 'turn' = 'normal') {
  const li = document.createElement('li');
  li.textContent = text;
  if (kind === 'turn') li.className = 'turn';
  el.log.prepend(li);
  while (el.log.children.length > 80) el.log.lastElementChild?.remove();
}

function logEvents(events: GameEvent[]) {
  const harvested: Record<string, number> = {};
  let harvestPlayer: PlayerId | null = null;
  for (const e of events) {
    switch (e.type) {
      case 'placed':
        log(`${playerName(e.player)} played ${getCard(e.card).name} at (${e.pos.x}, ${e.pos.y}).`);
        break;
      case 'drew':
        log(`${playerName(e.player)} drew a card.`);
        break;
      case 'shuffled':
        log(`${playerName(e.player)} shuffled their deck.`);
        break;
      case 'moved': {
        const dest = getTile(ui.game, e.to);
        const names = e.units.map((uid) => {
          const u = dest?.units.find((x) => x.uid === uid);
          return u ? getCard(u.card).name : '?';
        });
        log(
          `${playerName(e.player)} moved ${names.join(', ')} from (${e.from.x}, ${e.from.y}) to (${e.to.x}, ${e.to.y}) for ${e.cost} movement.`,
        );
        break;
      }
      case 'combatStarted': {
        const target = getTile(ui.game, e.to);
        log(
          `⚔ ${playerName(e.attacker)} attacks ${e.defender === null ? 'a neutral' : `${possessive(playerName(e.defender))}`} ${target ? getCard(target.card).name : 'tile'} at (${e.to.x}, ${e.to.y}).`,
          'turn',
        );
        break;
      }
      case 'unitDied':
        log(`${possessive(playerName(e.owner))} ${getCard(e.card).name} fell and returns to their hand.`);
        break;
      case 'captured':
        log(`${playerName(e.player)} captured ${getCard(e.card).name} at (${e.pos.x}, ${e.pos.y})!`, 'turn');
        break;
      case 'siege':
        log(`The fortification at (${e.pos.x}, ${e.pos.y}) takes ${e.damage} damage (${e.left}/${e.max} left).`);
        break;
      case 'fortificationFell':
        log(`The fortification at (${e.pos.x}, ${e.pos.y}) fell!`, 'turn');
        break;
      case 'healed':
        log(`(${e.pos.x}, ${e.pos.y}) heals${e.units ? ` ${e.units} unit damage` : ''}${e.units && e.fortification ? ' and' : ''}${e.fortification ? ` ${e.fortification} fortification` : ''}.`);
        break;
      case 'combatEnded':
        if (e.result === 'repelled') log('The attack was repelled.');
        else if (e.result === 'held') log('The tile held.');
        break;
      case 'playerLost':
        log(lossText(ui.game, e.player, e.reason), 'turn');
        break;
      case 'gameOver': {
        const { title, detail } = outcomeText(ui.game, ui.game.outcome!);
        log(`🏁 ${title} ${detail}`, 'turn');
        break;
      }
      case 'turnStarted':
        log(`Day ${e.day}: ${possessive(playerName(e.player))} turn.`, 'turn');
        break;
      case 'foundingTurn':
        log(`Setup: ${playerName(e.player)} founds a settlement.`);
        break;
      case 'apReset':
        harvestPlayer = e.player;
        if (e.ap > 0) harvested.ap = (harvested.ap ?? 0) + e.ap;
        break;
      case 'apExpired':
        log(`${playerName(e.player)} ended the turn with ${e.amount} unused time (lost).`);
        break;
      case 'harvested':
        harvested[e.resource] = (harvested[e.resource] ?? 0) + e.amount;
        break;
    }
  }
  if (harvestPlayer !== null) {
    const parts = Object.entries(harvested).map(([r, n]) => `+${n} ${r === 'ap' ? 'time' : r}`);
    log(`${playerName(harvestPlayer)} harvested: ${parts.length ? parts.join(', ') : 'nothing'}.`);
  }
}

/** Big centred text that fades in and out over the board (XNA TextFade). */
function banner(text: string, color?: string): Promise<void> {
  el.banner.textContent = text;
  el.banner.style.setProperty('--bc', color ?? 'var(--text)');
  el.banner.classList.remove('show');
  void el.banner.offsetWidth; // restart the CSS animation
  el.banner.classList.add('show');
  return new Promise((r) => setTimeout(r, 1100));
}

// ------------------------------------------------------------------ actions

async function dispatch(action: Action): Promise<boolean> {
  // during the computer's turn, clicks and keys do nothing
  if (ui.busy || (active().ai && !aiRunning)) return false;
  const v = validate(ui.game, action);
  if (!v.ok) {
    setStatus(`Can't do that: ${REASON_TEXT[v.reason]}.`, 'error');
    return false;
  }
  const before = ui.game;
  const { state, events } = apply(before, action);
  ui.game = state;

  const newTurn = events.some((e) => e.type === 'turnStarted');
  const isCombat = FIGHT_ACTIONS.has(action.type);

  if (action.type === 'place') {
    // keep selecting the same card type if another copy is in hand (same player only: in the
    // founding round the turn passes on, and the next player picks their own card)
    const card = events.find((e) => e.type === 'placed')?.card;
    const idx = active().id === action.player ? active().hand.findIndex((c) => c.card === card) : -1;
    ui.selectedIndex = idx >= 0 ? idx : null;
    if (idx < 0) setStatus(null);
  } else if (action.type === 'move' && !aiRunning) {
    // keep the moved group selected at its new tile, so it can keep walking
    ui.moveFrom = action.to;
    ui.moveUnits = new Set(action.units);
    setStatus('Moved. Click another green tile to keep going, or Esc.');
  } else if (isCombat) {
    if (!state.combat) {
      clearMove();
      setStatus(null);
    }
  } else {
    ui.selectedIndex = null;
    clearMove();
    setStatus(null);
  }

  logEvents(events);

  const over = events.some((e) => e.type === 'gameOver');
  if (newTurn && !over) {
    combat.dismiss(); // the attacker may have dropped out mid-fight
    await startTurnSequence(before, events);
    return true;
  }

  ui.busy = true;
  renderAll();
  if (events.some((e) => e.type === 'placed')) playSound('letter');
  if (events.some((e) => e.type === 'drew' || e.type === 'shuffled')) playSound('card', 0.5);
  const phase = events.find((e) => e.type === 'phaseChanged');
  const founding = events.find((e) => e.type === 'foundingTurn');
  const autoEnd = movementOver();
  await Promise.all([
    board.play(events),
    combat.play(events, before),
    phase && !movementOver() ? banner('Movement phase') : Promise.resolve(),
  ]);
  // the next founder gets the device, like at the start of a turn
  if (founding) await passDevice(`${active().name}: found your settlement`, 'Setup', active().color);
  ui.busy = false;
  if (founding) foundingPrompt();
  renderAll();
  if (founding) void runAi();
  if (state.combat || combat.open) combat.render();
  if (over) showGameOver(events);
  // nothing left that could move or attack: end the turn without waiting for the button
  else if (autoEnd) return autoEndPhase();
  return true;
}

/** End the movement phase for the player, saying why. */
function autoEndPhase(): Promise<boolean> {
  setStatus('No units can move or attack: turn ended.');
  return dispatch({ type: 'endPhase', player: active().id });
}

/** In the placement phase, unable to draw and with no card in hand that fits anywhere? */
function placementOver(): boolean {
  const g = ui.game;
  return g.turn.phase === 'place' && !g.outcome && !hasPlaysLeft(g, g.turn.player);
}

/** In the movement phase with no combat running, and no unit able to move or attack? */
function movementOver(): boolean {
  const g = ui.game;
  return g.turn.phase === 'move' && !g.combat && !combat.open && !g.outcome && !hasMovesLeft(g, g.turn.player);
}

/** Victory/defeat screen; the board stays visible behind it ("View the board" closes it). */
function showGameOver(events: GameEvent[]) {
  const outcome = ui.game.outcome!;
  const { title, detail } = outcomeText(ui.game, outcome);
  const winner = ui.game.players.find((p) => p.id === outcome.winner);
  // shortcut: player 1 counts as "you" in hot-seat; revisit once there is an AI opponent
  if (outcome.winner === ui.game.players[0]?.id) markCleared(scenarioId);
  el.gameoverTitle.textContent = title;
  el.gameoverTitle.style.setProperty('--pc', winner?.color ?? '#5b4a36');
  el.gameoverDetail.textContent = detail;
  el.gameoverLosses.innerHTML = events
    .flatMap((e) => (e.type === 'playerLost' ? [`<li>${escapeHtml(lossText(ui.game, e.player, e.reason))}</li>`] : []))
    .join('');
  // a cleared campaign level leads on to the next one; otherwise back to the scenario list
  const next = SCENARIOS[SCENARIOS.findIndex((sc) => sc.id === scenarioId) + 1];
  const won = outcome.winner === ui.game.players[0]?.id && SCENARIOS.some((sc) => sc.id === scenarioId);
  el.gameoverNext.textContent = won && next ? 'Next level' : 'Scenarios';
  el.gameoverNext.onclick = () =>
    location.assign(won && next ? `game.html?scenario=${encodeURIComponent(next.id)}` : './');
  el.gameover.hidden = false;
  el.gameoverNext.focus();
  setStatus(`<b>${escapeHtml(title)}</b> ${escapeHtml(detail)}`);
}

const FIGHT_ACTIONS = new Set<Action['type']>(['attack', 'strike', 'endBattle', 'occupy']);

/** The scenario's story popup, if it has one; resolves when the player taps Begin. */
async function showStory(scenario: Scenario) {
  if (!scenario.story) return;
  el.storyTitle.textContent = scenario.name;
  el.storyText.textContent = scenario.story;
  el.story.hidden = false;
  el.storyStart.focus();
  await new Promise<void>((resolve) => el.storyStart.addEventListener('click', () => resolve(), { once: true }));
  el.story.hidden = true;
}

/** Pass-the-device cover: hides the hand until the next player taps Start. */
async function passDevice(title: string, detail: string, color: string, shown?: GameState) {
  // one person at the device (solo, or against idle players): nothing to hide
  if (ui.game.players.filter((p) => !p.idle && !p.ai && !p.lost).length <= 1) return;
  ui.handHidden = true;
  renderAll(shown);
  el.passTitle.textContent = title;
  el.passTitle.style.setProperty('--pc', color);
  el.passRound.textContent = detail;
  el.pass.hidden = false;
  el.passStart.focus();
  await new Promise<void>((resolve) => el.passStart.addEventListener('click', () => resolve(), { once: true }));
  el.pass.hidden = true;
  ui.handHidden = false;
}

/** Hand over to the next player: cover screen, then banner + harvest animation. */
async function startTurnSequence(before: GameState, events: GameEvent[]) {
  const p = active();
  ui.busy = true;
  ui.selectedPos = null;
  await passDevice(`${possessive(p.name)} turn`, `Day ${ui.game.turn.day}`, p.color, before);

  renderAll(before); // resources still show pre-harvest values
  await banner(`${possessive(p.name)} turn`, p.color);
  await board.play(events);
  ui.busy = false;
  renderAll();
  await banner('Placement phase');
  await freeDraw();
  void runAi();
}

/** Off for now: the player makes the free first draw themselves. True brings the auto-draw back. */
const AUTO_DRAW = false;

/** The first draw of a turn is free: do it for the player as their placement phase starts. */
async function freeDraw() {
  if (!AUTO_DRAW) return;
  const p = active();
  const draw: Action = { type: 'draw', player: p.id };
  if (p.ai || ui.game.turn.phase !== 'place' || ui.game.turn.drawn > 0 || drawCost(0) > 0) return;
  if (validate(ui.game, draw).ok) await dispatch(draw);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Pause between the computer's actions, so its turn can be followed. */
const AI_PAUSE = 450;
let aiRunning = false;

/** Play the computer's turn (fights included) one action at a time. Does nothing on a person's turn. */
async function runAi() {
  if (aiRunning) return;
  aiRunning = true;
  // its fight is over: show the result a moment, then close it (it has no Close button)
  const closeFight = async () => {
    if (!combat.open || ui.game.combat) return;
    await sleep(AI_PAUSE * 2);
    combat.dismiss();
    renderAll();
  };
  try {
    for (let i = 0; i < 300 && !ui.game.outcome && active().ai; i++) {
      await sleep(AI_PAUSE);
      await closeFight();
      const action = chooseAction(ui.game, active().id, active().ai);
      if (!action || !(await dispatch(action))) break;
    }
    await closeFight();
  } finally {
    aiRunning = false;
  }
}

/** Pointer type of the last press on a hand card: on touch, tapping only shows the card's popup. */
let handPressPointer = '';

function selectHandCard(index: number) {
  const touch = handPressPointer === 'touch';
  handPressPointer = '';
  // On touch screens a card is played by dragging only; a tap just shows its details.
  if (touch) return hoverHandCard(index);
  if (ui.busy) return;
  ui.selectedIndex = ui.selectedIndex === index ? null : index;
  const card = selectedCard();
  if (card) {
    playSound('card', 0.4);
    setStatus(`Playing <b>${escapeHtml(getCard(card.card).name)}</b> — click a highlighted spot.`);
  } else setStatus(null);
  renderAll();
}

// ------------------------------------------------------------------ drag a hand card onto the board

const handDrag = new HandDrag({
  start(index) {
    ui.selectedIndex = index;
    hoverHandIndex = null;
    hoverCard.hide();
    playSound('card', 0.4);
    if (!ui.busy) renderAll(); // mid-animation the board keeps showing what it animates
  },
  move(x, y) {
    const pos = board.cellAtClient(x, y);
    board.hoverCell(pos);
  },
  async drop(x, y) {
    const pos = board.cellAtClient(x, y);
    board.hoverCell(null);
    // a card picked up during an animation (placement, turn start) lands once it's over
    while (ui.busy) await sleep(50);
    const card = selectedCard();
    if (!pos || !card) {
      ui.selectedIndex = null;
      if (ui.game.turn.phase === 'setup') foundingPrompt();
      else setStatus(null);
      renderAll();
      return;
    }
    const placed = await dispatch({ type: 'place', player: active().id, uid: card.uid, pos });
    // A dropped card is done: don't keep the next copy selected as clicking does.
    ui.selectedIndex = null;
    if (!placed) renderAll();
    else if (!ui.busy) renderAll();
  },
  cancel() {
    board.hoverCell(null);
    ui.selectedIndex = null;
    renderAll();
  },
});

function pressHandCard(index: number, e: PointerEvent) {
  handPressPointer = e.pointerType;
  const card = active().hand[index];
  if (card) handDrag.press(index, e, dragGhostHtml(card.card));
}

function cancelSelection() {
  if (ui.selectedIndex === null && !ui.selectedPos && !ui.moveFrom) return;
  ui.selectedIndex = null;
  ui.selectedPos = null;
  clearMove();
  if (ui.game.turn.phase === 'setup') foundingPrompt();
  else setStatus(null);
  renderAll();
}

const samePos = (a: Pos | null, b: Pos | null) => !!a && !!b && a.x === b.x && a.y === b.y;

async function boardClick(pos: Pos) {
  if (ui.busy) return;
  const card = selectedCard();
  if (card) {
    await dispatch({ type: 'place', player: active().id, uid: card.uid, pos });
    return;
  }

  if (ui.game.turn.phase === 'move') {
    const tile = getTile(ui.game, pos);
    const plan = movePlan();
    if (plan && samePos(plan.from, pos)) {
      cancelSelection();
      return;
    }
    if (plan && moveTargets(ui.game, plan).has(`${pos.x},${pos.y}`)) {
      await dispatch({ type: 'move', player: active().id, from: plan.from, to: pos, units: [...ui.moveUnits] });
      return;
    }
    if (tile && tile.owner === active().id && tile.units.length > 0) {
      startMoveFrom(pos);
      renderAll();
      return;
    }
    if (plan && tile && tile.owner !== active().id) {
      await dispatch({ type: 'attack', player: active().id, from: plan.from, to: pos });
      return;
    }
    if (plan) {
      // explain why this tile isn't reachable
      const v = validate(ui.game, { type: 'move', player: active().id, from: plan.from, to: pos, units: [...ui.moveUnits] });
      if (!v.ok) setStatus(`Can't move there: ${REASON_TEXT[v.reason]}.`, 'error');
      return;
    }
  }

  ui.selectedPos = samePos(ui.selectedPos, pos) ? null : pos;
  renderAll();
}

function boardHover(pos: Pos | null) {
  ui.hoverPos = pos;
  renderInfo();
  const plan = movePlan();
  if (plan && pos && !samePos(plan.from, pos)) {
    const route = moveTargets(ui.game, plan).get(`${pos.x},${pos.y}`);
    const n = plan.unitCount;
    if (route)
      setStatus(
        `Move ${n} unit${n === 1 ? '' : 's'} here: costs each <b>${route.cost} movement</b> (${
          plan.allowance.fresh && route.cost > plan.allowance.points ? 'a first step is always allowed' : `${plan.allowance.points} left`
        }).`,
      );
    else if (attackTargets(ui.game, active().id, plan.from).some((p) => samePos(p, pos))) {
      const target = getTile(ui.game, pos)!;
      const fighters = getTile(ui.game, plan.from)!.units.length;
      setStatus(
        `<b>Attack</b> ${escapeHtml(getCard(target.card).name)} (${target.units.length} defender${target.units.length === 1 ? '' : 's'}) with all ${fighters} unit${fighters === 1 ? '' : 's'} here. Each tile can attack once per turn.`,
      );
    }
    return;
  }
  const card = selectedCard();
  if (card && pos) {
    const v = validate(ui.game, { type: 'place', player: active().id, uid: card.uid, pos });
    const name = escapeHtml(getCard(card.card).name);
    if (v.ok) setStatus(`Play <b>${name}</b> at (${pos.x}, ${pos.y}).`);
    else setStatus(`Can't play ${name} here: ${REASON_TEXT[v.reason]}.`, 'error');
  }
}

// ------------------------------------------------------------------ layout

/**
 * Pixel-perfect scaling. Every piece of pixel art is drawn at an integer number of
 * *device* pixels per art pixel, so no art pixel is ever dropped or smeared, also on
 * screens with 125%/150% OS scaling (devicePixelRatio 1.25/1.5).
 *
 * CSS gets `--art`: the CSS length of one art pixel at the base UI zoom
 * (= z device pixels, z = round(dpr) ≥ 1). Size every image as `calc(N * var(--art))`
 * with N an integer multiple of its native size. `--px` (1 or 2) doubles the wood frames
 * on large screens.
 */
function applyPixelScale() {
  const dpr = window.devicePixelRatio || 1;
  const z = Math.max(1, Math.round(dpr));
  const root = document.documentElement.style;
  root.setProperty('--art', `${z / dpr}px`);
  const px = window.innerWidth >= 1900 && window.innerHeight >= 1000 ? 2 : 1;
  root.setProperty('--px', String(px));
  return dpr;
}

/** Map zoom, 1–3 × the UI's art scale. Until the player picks one it fits the screen. */
let zoom = 1;
let zoomPicked = false;
const MAX_ZOOM = 3;
/** Where the map sits inside the frame, in CSS px (offset of its top-left corner). */
const pan = { x: 0, y: 0 };

/** The corner buttons (settings, zoom) are exactly as tall as the active player tab. */
/**
 * Nudge the resource icons onto whole device pixels. Text widths before them (resource names, numbers)
 * are fractional, so later icons land between pixels and the browser resamples them.
 */
function snapIcons() {
  const icons = [...document.querySelectorAll<HTMLElement>('.tabs .icon, .calendar-panel .icon, .deck-window .icon, .hand-cards .icon')];
  for (const i of icons) i.style.transform = '';
  const dpr = window.devicePixelRatio || 1;
  const off = (v: number) => (Math.round(v * dpr) - v * dpr) / dpr;
  const moves = icons.map((i) => {
    const r = i.getBoundingClientRect();
    return [off(r.left), off(r.top)] as const;
  });
  icons.forEach((i, n) => {
    const [x, y] = moves[n]!;
    if (Math.abs(x) > 0.001 || Math.abs(y) > 0.001) i.style.transform = `translate(${x}px, ${y}px)`;
  });
}

function fitCornerTools() {
  const tab = el.players.querySelector<HTMLElement>('.tab.active') ?? el.players.querySelector<HTMLElement>('.tab');
  if (tab) document.documentElement.style.setProperty('--tools-h', `${tab.offsetHeight}px`);
}

/**
 * When End day or Time is wider than 4 days, grow the days to fill the calendar instead of leaving a gap.
 * In JS so the size stays a whole number of big pixels (the gap): CSS 1fr columns land on fractional
 * pixels, which put the icons off the pixel grid.
 */
function fitCalendarDays() {
  const panel = el.calendarPanel;
  const cal = el.turn.calendar;
  panel.style.removeProperty('--day');
  if (panel.hidden) return;
  const style = getComputedStyle(cal);
  const gap = parseFloat(style.columnGap);
  const day = parseFloat(style.gridTemplateColumns); // the first column: the CSS --day
  const width = cal.getBoundingClientRect().width - (cal.offsetWidth - cal.clientWidth); // less any scrollbar
  const fit = Math.ceil((width - 3 * gap) / 4 / gap) * gap;
  if (gap > 0 && fit > day) panel.style.setProperty('--day', `${fit}px`);
}

function fitBoard(level?: number) {
  const dpr = applyPixelScale();
  fitCornerTools(); // the tabs scale with --art too
  fitCalendarDays(); // --art and the layout may have changed
  snapIcons();
  if (!el.board.clientWidth) return; // hidden (phones, info open): fit again when it's back
  const z = Math.max(1, Math.round(dpr)); // device pixels per art pixel at 1×
  const frame = $('board-frame');
  // the map point in the middle of the view stays there when the zoom changes
  const oldW = parseFloat(app.canvas.style.width);
  const oldH = parseFloat(app.canvas.style.height);
  const midX = oldW ? (frame.clientWidth / 2 - pan.x) / oldW : 0.5;
  const midY = oldH ? (frame.clientHeight / 2 - pan.y) / oldH : 0.5;
  frame.style.width = frame.style.height = ''; // measure the borders without the old size
  const frameCss = frame.offsetWidth - frame.clientWidth; // both borders (none on phones)
  const { width, height } = board.nativeSize;
  // The board panel is a grid cell between the player tabs and the hand bar; fit the board inside it.
  const stacked = window.matchMedia('(max-width: 760px) and (min-height: 501px)').matches; // same breakpoint as hud.css
  const pad = getComputedStyle(el.board);
  const availW = el.board.clientWidth - frameCss;
  const availH = Math.max(1, el.board.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom) - frameCss);
  // Unpicked: the biggest whole zoom that shows the whole map (phones: 1×, like the hand cards).
  const fit = Math.floor(Math.min((availW * dpr) / width, (availH * dpr) / height) / z);
  if (level !== undefined) zoomPicked = true;
  const next = level ?? (zoomPicked ? zoom : Math.min(Math.max(1, fit), stacked ? 1 : MAX_ZOOM));

  const scale = next * z;
  // The canvas backing store is in device pixels; its CSS size maps it 1:1 onto the screen.
  const cssW = (width * scale) / dpr;
  const cssH = (height * scale) / dpr;
  app.renderer.resize(width * scale, height * scale);
  app.canvas.style.width = `${cssW}px`;
  app.canvas.style.height = `${cssH}px`;
  board.setScale(scale);
  // The frame is the viewport and fills the board area: a smaller map can be dragged around in it.
  const viewW = availW;
  const viewH = availH;
  frame.style.width = `${viewW + frameCss}px`;
  frame.style.height = `${viewH + frameCss}px`;
  frame.classList.toggle('pannable', cssW !== viewW || cssH !== viewH);
  setPan(viewW / 2 - midX * cssW, viewH / 2 - midY * cssH);

  zoom = next;
  // zooming out is pointless once the whole map is in view
  el.zoomOut.disabled = next <= 1 || (cssW <= viewW && cssH <= viewH);
  el.zoomIn.disabled = next >= MAX_ZOOM;
}

/**
 * Move the map inside the frame (whole device pixels). A bigger map can't show a gap at its edges;
 * a smaller one can't leave the frame.
 */
function setPan(x: number, y: number) {
  const frame = $('board-frame');
  const dpr = window.devicePixelRatio || 1;
  const clamp = (v: number, view: number, size: number) =>
    Math.round(Math.min(Math.max(0, view - size), Math.max(Math.min(0, view - size), v)) * dpr) / dpr;
  pan.x = clamp(x, frame.clientWidth, parseFloat(app.canvas.style.width));
  pan.y = clamp(y, frame.clientHeight, parseFloat(app.canvas.style.height));
  app.canvas.style.transform = `translate(${pan.x}px, ${pan.y}px)`;
}

/** Drag the map with the left button (or a finger). A drag isn't a click on the tile under it. */
let mapDrag: { x: number; y: number; panX: number; panY: number } | null = null;
let mapDragged = false;
function initMapDrag() {
  // on the frame, so the empty area around a small map drags it too
  $('board-frame').addEventListener('pointerdown', (e) => {
    mapDragged = false;
    if (e.button === 0 && $('board-frame').classList.contains('pannable'))
      mapDrag = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  });
  window.addEventListener('pointermove', (e) => {
    if (!mapDrag) return;
    const dx = e.clientX - mapDrag.x;
    const dy = e.clientY - mapDrag.y;
    if (!mapDragged && Math.hypot(dx, dy) < 6) return; // still a click
    mapDragged = true;
    setPan(mapDrag.panX + dx, mapDrag.panY + dy);
  });
  window.addEventListener('pointerup', () => (mapDrag = null));
  window.addEventListener('pointercancel', () => (mapDrag = null));
}

/** Calendar's top, in CSS px below the top of the board area (kept where it was dropped). */
let calendarY = 8;

/**
 * Put the calendar at height `y` (default: where it was dropped), kept inside its grid area (the board, or on
 * wide screens under the player tabs) and, on the right, under the corner buttons. Clamping doesn't change the
 * remembered height.
 */
function placeCalendar(y?: number) {
  const panel = el.calendarPanel;
  const b = el.board.getBoundingClientRect();
  if (y !== undefined) calendarY = Math.round(y);
  // the top of its grid area: where it would sit without its margin
  const areaTop = panel.getBoundingClientRect().top - parseFloat(getComputedStyle(panel).marginTop);
  const tools = $('corner-tools').getBoundingClientRect();
  const min = panel.classList.contains('right') ? Math.max(8, tools.bottom - areaTop + 8) : 8;
  const max = b.bottom - areaTop - panel.offsetHeight - 8;
  panel.style.marginTop = `${Math.round(Math.max(min, Math.min(calendarY + b.top - areaTop, max)))}px`;
}

/** Drag the calendar anywhere; on release it snaps to the nearer side of the board at the height it was dropped (remembered). */
function initCalendarDrag() {
  const panel = el.calendarPanel;
  try {
    panel.classList.toggle('right', localStorage.getItem('calendarSide') === 'right');
    calendarY = Number(localStorage.getItem('calendarY') ?? calendarY) || calendarY;
  } catch {}
  let start: { x: number; y: number } | null = null;
  panel.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || (e.target as Element).closest('button')) return;
    start = { x: e.clientX, y: e.clientY };
    panel.setPointerCapture(e.pointerId);
    panel.classList.add('dragging');
  });
  panel.addEventListener('pointermove', (e) => {
    if (start) panel.style.transform = `translate(${e.clientX - start.x}px, ${e.clientY - start.y}px)`;
  });
  const drop = () => {
    if (!start) return;
    start = null;
    const r = panel.getBoundingClientRect();
    const b = el.board.getBoundingClientRect();
    const right = r.left + r.width / 2 > b.left + b.width / 2;
    panel.style.transform = '';
    panel.classList.remove('dragging');
    panel.classList.toggle('right', right);
    placeCalendar(r.top - b.top);
    try {
      localStorage.setItem('calendarSide', right ? 'right' : 'left');
      localStorage.setItem('calendarY', String(calendarY));
    } catch {}
  };
  panel.addEventListener('pointerup', drop);
  panel.addEventListener('pointercancel', drop);
}

// ------------------------------------------------------------------ boot

async function main() {
  await document.fonts.load('9px "Pixelify Sans"');
  await loadTextures();

  app = new Application();
  await app.init({ background: '#1e1610', antialias: false, roundPixels: true, width: 576, height: 432 });
  $('board-frame').prepend(app.canvas);
  app.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  initMapDrag();
  initCalendarDrag();
  // older iOS Safari ignores user-scalable=no and touch-action for pinch zoom
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  // touch: a tap anywhere but a hand card closes that card's popup
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' && hoverHandIndex !== null && !(e.target as Element).closest('.hand-card')) hoverHandCard(null);
  });
  // the board area changes size with the window, the info column, the move panel…: refit
  new ResizeObserver(() => {
    fitBoard();
    placeCalendar();
  }).observe(el.board);

  board = new BoardView(app, {
    onHover: boardHover,
    onClick: (p) => void (mapDragged || boardClick(p)),
    onRightClick: cancelSelection,
  });


  newGame();
  renderAll();
  fitBoard();
  // Pixi hit-tests against the last rendered scene; render once now so clicks work even
  // before the first animation frame (e.g. when the page loads in a background tab).
  app.render();

  if (import.meta.env.DEV) {
    // Debug hook for the console / automated checks: __tcrpg.setGame(state) swaps in any state.
    Object.assign(window, {
      __tcrpg: {
        get game() {
          return ui.game;
        },
        setGame(s: GameState) {
          ui.game = s;
          clearMove();
          renderAll();
        },
      },
    });
  }
  void showStory(getScenario(scenarioId)).then(() =>
    banner(
      ui.game.turn.phase === 'setup' ? `${active().name}: found your settlement` : `${possessive(active().name)} turn`,
      active().color,
    ).then(freeDraw),
  );

  el.turn.deck.addEventListener('click', () => void dispatch({ type: 'draw', player: active().id }));
  el.turn.shuffle.addEventListener('click', () => void dispatch({ type: 'shuffle', player: active().id }));
  el.turn.endPhase.addEventListener('click', () => void dispatch({ type: 'endPhase', player: active().id }));
  el.calendarEnd.addEventListener('click', () => void dispatch({ type: 'endPhase', player: active().id }));
  el.zoomIn.addEventListener('click', () => fitBoard(Math.min(MAX_ZOOM, zoom + 1)));
  el.zoomOut.addEventListener('click', () => fitBoard(Math.max(1, zoom - 1)));
  const infoToggle = $<HTMLButtonElement>('toggle-info');
  const showInfo = (show: boolean) => {
    document.body.classList.toggle('show-info', show);
    infoToggle.setAttribute('aria-pressed', String(show));
    fitBoard(); // phones hide the game while the info is open
  };
  infoToggle.addEventListener('click', () => showInfo(!document.body.classList.contains('show-info')));
  $('close-info').addEventListener('click', () => showInfo(false));
  el.toastAction.addEventListener('click', () => void dispatch({ type: 'endPhase', player: active().id }));
  el.gameoverView.addEventListener('click', () => (el.gameover.hidden = true));
  // a stray back swipe/press lands on this extra history entry and asks before leaving the game
  history.pushState(null, '', location.href);
  addEventListener('popstate', () => {
    if (ui.game.outcome || confirm('Leave the game? Progress in this level is lost.')) history.back();
    else history.pushState(null, '', location.href);
  });
  el.newGame.addEventListener('click', () => {
    if (ui.busy || (combat.open && !ui.game.outcome)) return;
    el.gameover.hidden = true;
    combat.dismiss();
    newGame();
    renderAll();
    fitBoard(); // the board size depends on the scenario
    if (ui.game.turn.phase === 'setup') void banner(`${active().name}: found your settlement`, active().color);
    else void freeDraw();
  });
  // Moving the window to a screen with another scale factor changes devicePixelRatio
  // without necessarily firing a resize.
  const watchDpr = () =>
    matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
      'change',
      () => {
        fitBoard();
        watchDpr();
      },
      { once: true },
    );
  watchDpr();
  window.addEventListener('resize', () => {
    hoverCard.hide();
    fitBoard();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cancelSelection();
    // XNA used Space for "next phase".
    const inControl = e.target instanceof Element && e.target.closest('button, select, input, textarea');
    if (e.key === ' ' && !inControl && el.pass.hidden && el.story.hidden && !combat.open) {
      e.preventDefault();
      void dispatch({ type: 'endPhase', player: active().id });
    }
  });
}

main().catch((err) => {
  console.error(err);
  el.board.textContent = `Failed to start: ${err}`;
});
