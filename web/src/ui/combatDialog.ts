import { ADVANTAGE_MULTIPLIER, exchangeDamage, fortificationLeft, getCard, getTile, hasAdvantage, tileStats, unitStats } from '../core';
import type { Action, AttackType, GameEvent, GameState, Player, PlayerId, Pos } from '../core';
import { cardHtml } from './cardHtml';
import { playSound } from './sound';
import { escapeHtml, icon, possessive } from './text';

// The battle screen, laid out like a card-game field, top to bottom: enemy tile, enemy
// units, your units, your tile. Only the attacker chooses: pick one of your units, then
// its target (an enemy unit, or the enemy tile once its units are gone). Each unit attacks
// once. A battle opens with the XNA stand-off: both armies slide past each other over
// scrolling red/blue backgrounds.

export interface CombatHost {
  state(): GameState;
  dispatch(action: Action): Promise<boolean>;
  /** Called when the player dismisses the result screen. */
  onClosed(): void;
}

type Result = Extract<GameEvent, { type: 'combatEnded' }>;

const ATTACK_ICON: Record<AttackType, string> = { melee: 'icon_melee', ranged: 'icon_ranged', stealth: 'icon_stealth', neutral: 'icon_neutral' };
const ATTACK_LABEL: Record<AttackType, string> = { melee: 'Melee', ranged: 'Ranged', stealth: 'Stealth', neutral: 'Neutral' };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

interface FighterInfo {
  uid: number;
  name: string;
  sprite: string;
  type: AttackType;
  attack: number;
  maxDefense: number;
  defense: number;
}

export class CombatDialog {
  private result: Result | null = null;
  private header = { attacker: 0 as PlayerId, defender: null as PlayerId | null, from: { x: 0, y: 0 }, to: { x: 0, y: 0 } };
  private animating = false;
  /** The attacking unit picked to attack next. */
  private selected: number | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly host: CombatHost,
  ) {}

  get open(): boolean {
    return !this.root.hidden;
  }

  /** Close without callbacks (a new game replaced the one this fight belonged to). */
  dismiss(): void {
    this.result = null;
    this.selected = null;
    this.root.hidden = true;
  }

  // ------------------------------------------------------------------ static rendering

  /** Draw the dialog for `s` (defaults to the live game state). */
  render(s: GameState = this.host.state()): void {
    const c = s.combat;
    if (!c && !this.result) {
      this.root.hidden = true;
      return;
    }
    this.root.hidden = false;
    if (c) this.header = { attacker: c.attacker, defender: c.defender, from: c.from, to: c.to };
    const { attacker, defender, from, to } = this.header;
    const atk = this.player(s, attacker);
    const def = defender === null ? null : this.player(s, defender);

    // keep the selection valid; a lone ready unit is selected for you
    const ready = c?.stage === 'attack' ? getTile(s, from)!.units.filter((u) => !c.spent.includes(u.uid)) : [];
    if (!ready.some((u) => u.uid === this.selected)) this.selected = ready.length === 1 ? ready[0]!.uid : null;

    this.root.innerHTML = `
      <div class="combat-dialog" role="dialog" aria-modal="true" aria-labelledby="combat-title">
        <header class="combat-head">
          <h2 id="combat-title"><span class="chip" style="--pc:${atk.color}">${escapeHtml(atk.name)}</span> attacks
            ${def ? `<span class="chip" style="--pc:${def.color}">${escapeHtml(possessive(def.name))}</span>` : 'the neutral'} ${escapeHtml(getCard(getTile(s, to)!.card).name)}</h2>
        </header>
        <div class="field">
          ${this.tileRowHtml(s, to, def, 'enemy')}
          ${this.unitRowHtml(s, to, 'enemy')}
          <div class="midline"></div>
          ${this.unitRowHtml(s, from, 'mine')}
          ${this.tileRowHtml(s, from, atk, 'mine')}
        </div>
        <div class="controls">${this.controlsHtml(s)}</div>
      </div>`;

    this.bindControls(s);
    this.root.querySelector<HTMLElement>('.controls button:not([disabled]), .field button:not([disabled])')?.focus();
  }

  private player(s: GameState, id: PlayerId): Player {
    return s.players.find((p) => p.id === id)!;
  }

  private fighterInfo(s: GameState, pos: Pos, uid: number): FighterInfo {
    const unit = getTile(s, pos)!.units.find((u) => u.uid === uid)!;
    const st = unitStats(s, pos, uid);
    return { uid, name: getCard(unit.card).name, sprite: unit.sprite, type: st.type, attack: st.attack, maxDefense: st.maxDefense, defense: st.defense };
  }

  /** What can be clicked right now. */
  private choosing(s: GameState): 'unit' | 'target' | null {
    const c = s.combat;
    if (!c || c.stage !== 'attack' || this.animating || this.result) return null;
    return this.selected === null ? 'unit' : 'target';
  }

  private tileRowHtml(s: GameState, pos: Pos, owner: Player | null, side: 'enemy' | 'mine'): string {
    const tile = getTile(s, pos)!;
    const max = side === 'enemy' ? tileStats(s, pos).fortification : 0;
    const fort = max > 0 ? this.fortificationHtml(fortificationLeft(s, pos), max) : '';
    const targetable = side === 'enemy' && this.choosing(s) === 'target' && tile.units.length === 0;
    const card = cardHtml(getCard(tile.card), tile.sprite);
    const body = targetable
      ? `<button type="button" class="tile-card target" data-target="tile" title="Attack the tile">${card}</button>`
      : `<div class="tile-card">${card}</div>`;
    return `<div class="row tile-row ${side}" style="--pc:${owner?.color ?? '#888'}">
      ${body}
      <div class="tile-info"><b>${owner ? escapeHtml(owner.name) : 'Neutral'}</b>${fort}</div>
    </div>`;
  }

  private unitRowHtml(s: GameState, pos: Pos, side: 'enemy' | 'mine'): string {
    const c = s.combat;
    const units = getTile(s, pos)!.units;
    const mode = this.choosing(s);
    const attacker = this.selected === null ? null : this.fighterInfo(s, this.header.from, this.selected);
    const cards = units.map((u) => {
      const f = this.fighterInfo(s, pos, u.uid);
      if (side === 'mine') {
        const spent = !!c?.spent.includes(u.uid);
        const cls = `${spent ? 'spent' : ''} ${this.selected === u.uid ? 'selected' : ''}`;
        return mode && !spent ? this.fighterHtml(f, true, cls, `data-unit="${u.uid}"`) : this.fighterHtml(f, true, cls);
      }
      if (mode === 'target' && attacker) {
        const deals = exchangeDamage(attacker, f.type);
        const takes = exchangeDamage(f, attacker.type);
        const edge = hasAdvantage(attacker.type, f.type) ? 'good' : hasAdvantage(f.type, attacker.type) ? 'bad' : '';
        const forecast = `<span class="forecast ${edge}">deal ${deals} · take ${takes}</span>`;
        return this.fighterHtml(f, false, `target ${edge}`, `data-target="${u.uid}"`, forecast);
      }
      return this.fighterHtml(f, false, '');
    });
    return `<div class="row units ${side}">${cards.join('') || '<p class="empty">No units</p>'}</div>`;
  }

  private fortificationHtml(left: number, max: number): string {
    return `<div class="fortification ${left <= 0 ? 'fallen' : ''}"
        title="Once the defending units are gone, attacks can hit the tile: each strikes the fortification for its attack. Damage stays until healed by the tile's regen.">
      <span class="label">Fortification <b class="fort-left">${left}</b>/${max}</span>
      <span class="hp"><i style="width:${Math.round((100 * left) / max)}%"></i></span>
    </div>`;
  }

  /** A unit card: sprite, type + attack, defense left. A button when `attrs` makes it clickable. */
  private fighterHtml(f: FighterInfo, mirror: boolean, cls: string, attrs = '', extra = ''): string {
    const tag = attrs ? 'button' : 'div';
    return `<${tag} ${attrs ? 'type="button"' : ''} class="fighter ${cls}" data-uid="${f.uid}" ${attrs}
        title="${escapeHtml(f.name)} · ${ATTACK_LABEL[f.type]} · attack ${f.attack} · defense ${f.defense}/${f.maxDefense}">
      <img class="fi-sprite ${mirror ? 'mirror' : ''}" src="/assets/cards/${f.sprite}.png" alt="${escapeHtml(f.name)}">
      <img class="fi-atk" src="/assets/icons/${ATTACK_ICON[f.type]}_small.png" alt="${f.type}">
      <b class="fi-pow">${f.attack}</b>
      <img class="fi-hpicon" src="/assets/icons/icon_health_small.png" alt="defense">
      <b class="fi-hp">${f.defense}</b>
      <span class="fi-name">${escapeHtml(f.name)}</span>
      ${extra}
    </${tag}>`;
  }

  private controlsHtml(s: GameState): string {
    if (this.result) return this.resultHtml(s);
    const c = s.combat!;
    if (this.animating) return '<p class="hint">…</p>';
    if (this.player(s, c.attacker).ai) return '<p class="hint">The enemy picks its next strike…</p>';
    const p = this.player(s, c.attacker);
    const name = `<b class="chip" style="--pc:${p.color}">${escapeHtml(p.name)}</b>`;

    if (c.stage === 'occupy') {
      const room = tileStats(s, c.to).unitSlots - getTile(s, c.to)!.units.length;
      const units = getTile(s, c.from)!.units;
      return `<p>${name} captured the tile! Move units in (room for ${room}):</p>
        <div class="occupy-list">${units
          .map(
            (u, i) => `<label><input type="checkbox" data-uid="${u.uid}" ${i < room ? 'checked' : ''}>
              <img class="sprite mirror" src="/assets/cards/${u.sprite}.png" alt=""> ${escapeHtml(getCard(u.card).name)}</label>`,
          )
          .join('')}</div>
        <button type="button" class="primary" data-act="occupy">Confirm</button>`;
    }

    const noDefenders = getTile(s, c.to)!.units.length === 0;
    const prompt =
      this.selected === null
        ? `${name}, pick a unit to attack with. Each unit attacks once.`
        : `${name}, pick a target for ${escapeHtml(getCard(getTile(s, c.from)!.units.find((u) => u.uid === this.selected)!.card).name)}${
            noDefenders ? ': the defenders are gone, so attack the tile.' : '. It strikes back at the same time.'
          }`;
    return `<p>${prompt}</p>
      <div class="battle-buttons">
        ${this.selected !== null && getTile(s, c.from)!.units.filter((u) => !c.spent.includes(u.uid)).length > 1 ? '<button type="button" data-act="deselect">Pick another unit</button>' : ''}
        <button type="button" data-act="end">End battle</button>
      </div>
      <p class="hint">${TRIANGLE}</p>`;
  }

  private resultHtml(s: GameState): string {
    const r = this.result!;
    const atk = this.player(s, r.attacker);
    const text =
      r.result === 'captured'
        ? `<b class="chip" style="--pc:${atk.color}">${escapeHtml(atk.name)}</b> captured the tile!`
        : r.result === 'repelled'
          ? 'The attack was repelled.'
          : r.result === 'held'
            ? 'The tile held. Damage lasts until the end of this turn: attack from another tile to finish it.'
            : s.outcome
              ? 'The game has been decided.'
              : 'A player is out of the game: the fight is over.';
    // the computer's fights close themselves
    const close = atk.ai ? '' : '<button type="button" class="primary" data-act="close">Close</button>';
    return `<p class="result">${text}</p>${close}`;
  }

  private bindControls(s: GameState) {
    const c = s.combat;
    // the computer fights on its own: its buttons stay inert
    if (this.player(s, this.header.attacker).ai) return;
    this.root.querySelectorAll<HTMLButtonElement>('[data-unit]').forEach((b) =>
      b.addEventListener('click', () => {
        this.selected = Number(b.dataset.unit);
        this.render();
      }),
    );
    this.root.querySelectorAll<HTMLButtonElement>('[data-target]').forEach((b) =>
      b.addEventListener('click', async () => {
        const t = b.dataset.target!;
        const unit = this.selected!;
        this.selected = null;
        await this.host.dispatch({ type: 'strike', player: c!.attacker, unit, target: t === 'tile' ? null : Number(t) });
      }),
    );
    this.root.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) =>
      b.addEventListener('click', async () => {
        switch (b.dataset.act) {
          case 'close':
            this.result = null;
            this.root.hidden = true;
            this.host.onClosed();
            return;
          case 'deselect':
            this.selected = null;
            this.render();
            return;
          case 'end':
            await this.host.dispatch({ type: 'endBattle', player: c!.attacker });
            return;
          case 'occupy': {
            const units = [...this.root.querySelectorAll<HTMLInputElement>('.occupy-list input:checked')].map((i) =>
              Number(i.dataset.uid),
            );
            const ok = await this.host.dispatch({ type: 'occupy', player: c!.attacker, units });
            if (!ok) this.root.querySelector('.controls p')!.insertAdjacentHTML('beforeend', ' <b class="error">Too many units.</b>');
            return;
          }
        }
      }),
    );
  }

  // ------------------------------------------------------------------ event playback

  /**
   * Animate combat events. `before` is the state the action was applied to (so units that
   * die during this batch can still be drawn).
   */
  async play(events: GameEvent[], before: GameState): Promise<void> {
    const combatEvents = events.filter((e) =>
      ['combatStarted', 'exchange', 'unitDied', 'siege', 'fortificationFell', 'captured', 'occupied', 'combatEnded'].includes(e.type),
    );
    if (combatEvents.length === 0) return;
    this.animating = true;
    // Draw the dialog as it was before this batch, then animate on top of it.
    const first = combatEvents[0]!;
    const view = first.type === 'combatStarted' && !before.combat ? { ...before, combat: syntheticCombat(first) } : before;
    this.render(view);

    for (const e of combatEvents) {
      switch (e.type) {
        case 'combatStarted':
          if (!reducedMotion()) await this.standoff(before, e.from, e.to);
          break;
        case 'exchange':
          await this.animateExchange(e);
          break;
        case 'unitDied':
          await this.animateDeath(e.uid);
          break;
        case 'siege': {
          const a = this.card('mine', e.strikes[0]!.uid);
          const tile = this.root.querySelector<HTMLElement>('.tile-row.enemy .tile-card');
          if (a && tile) await this.lunge(a, tile);
          playSound('swords', 0.6);
          a?.classList.add('spent');
          const old = this.root.querySelector<HTMLElement>('.tile-row.enemy .fortification');
          if (old) old.outerHTML = this.fortificationHtml(e.left, e.max);
          if (tile) {
            tile.classList.add('hurt');
            this.floatText(tile, e.damage > 0 ? `-${e.damage}` : 'No damage', e.damage > 0 ? 'damage' : 'blocked');
          }
          await sleep(800);
          tile?.classList.remove('hurt');
          break;
        }
        case 'fortificationFell':
          this.root.querySelector('.tile-row.enemy .fortification')?.classList.add('fallen');
          await this.flash('The fortification fell!');
          break;
        case 'captured':
          playSound('letter');
          await this.flash('Captured!');
          break;
        case 'combatEnded':
          this.result = e;
          break;
      }
    }
    this.animating = false;
  }

  private card(side: 'mine' | 'enemy', uid: number): HTMLElement | null {
    return this.root.querySelector<HTMLElement>(`.units.${side} .fighter[data-uid="${uid}"]`);
  }

  /** XNA StartFightAnimation: both armies slide past each other over scrolling backgrounds. */
  private async standoff(s: GameState, from: Pos, to: Pos) {
    const field = this.root.querySelector<HTMLElement>('.field');
    if (!field) return;
    const sprites = (pos: Pos, mirror: boolean) =>
      getTile(s, pos)!
        .units.map((u) => `<img class="${mirror ? 'mirror' : ''}" src="/assets/cards/${u.sprite}.png" alt="">`)
        .join('');
    const el = document.createElement('div');
    el.className = 'standoff';
    el.innerHTML = `
      <div class="half enemy"><div class="army">${sprites(to, false)}</div></div>
      <div class="half mine"><div class="army">${sprites(from, true)}</div></div>`;
    field.appendChild(el);

    const ms = 2200;
    const width = el.clientWidth;
    // Each unit eases out, then back in (XNA EaseOutIn sine): fast in, a beat face to face,
    // fast out. The leading unit goes first and the rest follow a beat apart, each with
    // its own timing, so the army doesn't move as one block.
    const stagger = 140;
    const glide = (army: HTMLElement, rightward: boolean) => {
      const w = army.offsetWidth;
      const [start, end] = rightward ? [-w, width] : [width, -w];
      const mid = (width - w) / 2;
      const units = [...army.children] as HTMLElement[];
      return Promise.all(
        units.map((unit, i) => {
          const order = rightward ? units.length - 1 - i : i; // the unit in front leads
          return unit.animate(
            [
              { transform: `translateX(${start}px)`, easing: 'cubic-bezier(0.61, 1, 0.88, 1)' },
              { transform: `translateX(${mid}px)`, offset: 0.45 + Math.random() * 0.1, easing: 'cubic-bezier(0.12, 0, 0.39, 0)' },
              { transform: `translateX(${end}px)` },
            ],
            { duration: ms * (0.92 + Math.random() * 0.16), delay: order * stagger, fill: 'both' },
          ).finished;
        }),
      );
    };
    const [enemy, mine] = [...el.querySelectorAll<HTMLElement>('.army')];
    setTimeout(() => playSound('swords', 0.5), ms / 2);
    await Promise.all([enemy ? glide(enemy, false) : null, mine ? glide(mine, true) : null]);
    await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished;
    el.remove();
  }

  /** Move `card` toward `target` and back (an attack). */
  private async lunge(card: HTMLElement, target: HTMLElement) {
    const a = card.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const dx = (b.left + b.width / 2 - (a.left + a.width / 2)) * 0.6;
    const dy = (b.top + b.height / 2 - (a.top + a.height / 2)) * 0.6;
    card.style.zIndex = '2';
    await card.animate(
      [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px)`, offset: 0.6 }, { transform: 'none' }],
      { duration: 420, easing: 'ease-in' },
    ).finished;
    card.style.zIndex = '';
  }

  private async animateExchange(e: Extract<GameEvent, { type: 'exchange' }>) {
    const a = this.card('mine', e.attackerUnit);
    const d = this.card('enemy', e.defenderUnit);
    if (!d) return;
    // a Witch's curse spreading to the other defenders: just the hit, no clash or strike back
    if (e.splash) return this.hit(d, e.attackerType, e.attackerAdvantage, e.damageToDefender, e.defenderDefense);
    if (!a) return;
    void this.lunge(a, d);
    await sleep(250);
    // clash between the two (XNA ClashEffect + swords sound)
    playSound('swords', 0.5);
    await this.sheet(d, 'effects/clash.png', 2, 2, 3, 130, 128, 'center');
    a.classList.add('spent');
    await Promise.all([
      this.hit(d, e.attackerType, e.attackerAdvantage, e.damageToDefender, e.defenderDefense),
      this.hit(a, e.defenderType, e.defenderAdvantage, e.damageToAttacker, e.attackerDefense),
    ]);    await sleep(300);
  }

  /** Play an `attack`-type hit landing on `fighter`. */
  private async hit(fighter: HTMLElement, attack: AttackType, advantage: boolean, damage: number, newDefense: number) {
    if (damage <= 0) {
      this.floatText(fighter, 'No damage', 'blocked');
      return;
    }
    if (attack === 'melee' || attack === 'neutral') {
      const n = 1 + Math.floor(Math.random() * 3);
      const fx = document.createElement('div');
      fx.className = 'fx slash';
      fx.style.backgroundImage = `url(/assets/effects/Slash${n}.png)`;
      fighter.appendChild(fx);
      setTimeout(() => fx.remove(), 600);
    } else {
      void this.sheet(fighter, attack === 'ranged' ? 'effects/hitbyarrow.png' : 'effects/hitbystealth.png', 4, 3, 12, 1000 / 12, 96);
    }
    fighter.classList.add('hurt');
    this.floatText(fighter, advantage ? `-${damage} (advantage)` : `-${damage}`, 'damage');
    const hp = fighter.querySelector('.fi-hp');
    if (hp) hp.textContent = String(newDefense);
    await sleep(700);
    fighter.classList.remove('hurt');
  }

  private async animateDeath(uid: number) {
    const fighter = this.root.querySelector<HTMLElement>(`.fighter[data-uid="${uid}"]`);
    if (!fighter) return;
    fighter.classList.add('dying');
    await this.sheet(fighter, 'effects/fade.png', 4, 4, 16, 1000 / 16, 128);
    fighter.remove();
  }

  private floatText(target: HTMLElement, text: string, kind: string) {
    const el = document.createElement('span');
    el.className = `float ${kind}`;
    el.textContent = text;
    target.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }

  private async flash(text: string) {
    const field = this.root.querySelector('.field');
    if (!field) return;
    const el = document.createElement('div');
    el.className = 'stage-flash';
    el.textContent = text;
    field.appendChild(el);
    await sleep(800);
    el.remove();
  }

  /**
   * Play a sprite-sheet animation (XNA Animation: frames row by row) inside `parent`.
   * `size` is the on-screen frame size in art pixels at the base zoom (an integer multiple
   * of the sheet's frame size, so the effect stays pixel-perfect).
   */
  private sheet(parent: Element, src: string, cols: number, rows: number, frames: number, frameMs: number, size: number, align = 'fill') {
    return new Promise<void>((resolve) => {
      const fx = document.createElement('div');
      fx.className = `fx sheet ${align}`;
      const u = (n: number) => `calc(${n} * var(--art))`;
      fx.style.width = fx.style.height = u(size);
      fx.style.backgroundImage = `url(/assets/${src})`;
      fx.style.backgroundSize = `${u(cols * size)} ${u(rows * size)}`;
      parent.appendChild(fx);
      let frame = 0;
      const step = () => {
        const x = frame % cols;
        const y = Math.floor(frame / cols) % rows;
        fx.style.backgroundPosition = `${u(-x * size)} ${u(-y * size)}`;
        frame++;
        if (frame > frames) {
          fx.remove();
          resolve();
        } else setTimeout(step, frameMs);
      };
      step();
    });
  }
}

function syntheticCombat(e: Extract<GameEvent, { type: 'combatStarted' }>) {
  return { attacker: e.attacker, defender: e.defender, from: e.from, to: e.to, stage: 'attack' as const, spent: [] };
}

const TRIANGLE = `${icon('icon_ranged2', 'Ranged')} beats ${icon('icon_melee2', 'Melee')} beats ${icon('icon_stealth2', 'Stealth')} beats ${icon('icon_ranged2', 'Ranged')}: the winning type deals ${ADVANTAGE_MULTIPLIER}× damage. ${icon('icon_neutral2', 'Neutral')} Neutral units neither get nor give the bonus.`;
