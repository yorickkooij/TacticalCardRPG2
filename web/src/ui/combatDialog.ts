import { ADVANTAGE_BONUS, FORTIFICATION_REPAIR, exchangeDamage, fortificationLeft, getCard, getTile, hasAdvantage, tileStats, unitStats } from '../core';
import type { Action, AttackType, GameEvent, GameState, Player, PlayerId, Pos } from '../core';
import { playSound } from './sound';
import { escapeHtml, icon } from './text';

// The fight screen: the attacker picks a fighter in the open, the defender answers, and the
// two duel until one falls. Nothing is secret, so there is no look-away gate: the device
// just goes to whoever chooses next. Forced choices are made by the rules engine.

export interface CombatHost {
  state(): GameState;
  dispatch(action: Action): Promise<boolean>;
  /** Called when the player dismisses the result screen. */
  onClosed(): void;
}

type Result = Extract<GameEvent, { type: 'combatEnded' }>;

const ATTACK_ICON: Record<AttackType, string> = { melee: 'icon_melee', ranged: 'icon_ranged', stealth: 'icon_stealth' };
const ATTACK_LABEL: Record<AttackType, string> = { melee: 'Melee', ranged: 'Ranged', stealth: 'Stealth' };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface FighterInfo {
  uid: number;
  name: string;
  sprite: string;
  type: AttackType;
  attack: number;
  maxDefense: number;
  defense: number;
  bonuses: string[];
}

export class CombatDialog {
  private result: Result | null = null;
  private header = { attacker: 0 as PlayerId, defender: null as PlayerId | null, from: { x: 0, y: 0 }, to: { x: 0, y: 0 } };
  private animating = false;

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
    const targetName = getCard(getTile(s, to)!.card).name;

    // the attacker's pick waits on stage, in the open, while the defender answers
    const shown = c && c.stage === 'pickUnits' && c.attackerUnit !== null ? this.fighterInfo(s, from, c.attackerUnit) : null;

    this.root.innerHTML = `
      <div class="combat-dialog" role="dialog" aria-modal="true" aria-labelledby="combat-title">
        <header class="combat-head">
          <h2 id="combat-title"><span class="chip" style="--pc:${atk.color}">${escapeHtml(atk.name)}</span> attacks
            ${def ? `<span class="chip" style="--pc:${def.color}">${escapeHtml(def.name)}</span>'s` : 'the neutral'} ${escapeHtml(targetName)}</h2>
        </header>
        <div class="arena">
          ${this.rosterHtml(s, from, atk, 'attacker', c?.attackerUnit ?? null)}
          <div class="stage">
            <div class="fighter-slot left">${shown ? this.fighterHtml(shown, true) : ''}</div>
            <div class="vs">VS</div>
            <div class="fighter-slot right"></div>
            <div class="fx-layer"></div>
          </div>
          ${this.rosterHtml(s, to, def, 'defender', c?.defenderUnit ?? null)}
        </div>
        <div class="controls">${this.controlsHtml(s, shown)}</div>
      </div>`;

    this.bindControls(s);
    this.root.querySelector<HTMLElement>('.controls button:not([disabled])')?.focus();
  }

  private player(s: GameState, id: PlayerId): Player {
    return s.players.find((p) => p.id === id)!;
  }

  private fighterInfo(s: GameState, pos: Pos, uid: number): FighterInfo {
    const unit = getTile(s, pos)!.units.find((u) => u.uid === uid)!;
    const st = unitStats(s, pos, uid);
    return {
      uid,
      name: getCard(unit.card).name,
      sprite: unit.sprite,
      type: st.type,
      attack: st.attack,
      maxDefense: st.maxDefense,
      defense: st.defense,
      bonuses: st.activeEffects.map((a) => {
        const mods = Object.entries(a.effect.add)
          .map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k}`)
          .join(', ');
        return `${a.effect.label} (${mods})`;
      }),
    };
  }

  private rosterHtml(s: GameState, pos: Pos, owner: Player | null, side: string, chosen: number | null): string {
    const tile = getTile(s, pos)!;
    const units = tile.units
      .map((u) => {
        const st = unitStats(s, pos, u.uid);
        const pct = st.maxDefense ? Math.round((100 * st.defense) / st.maxDefense) : 0;
        return `<li data-uid="${u.uid}" class="${chosen === u.uid ? 'fighting' : ''}">
          <img class="sprite ${side === 'attacker' ? 'mirror' : ''}" src="/assets/cards/${u.sprite}.png" alt="">
          <span class="cname">${escapeHtml(getCard(u.card).name)}</span>
          <span class="hp" title="${st.defense}/${st.maxDefense} defense"><i style="width:${pct}%"></i></span>
        </li>`;
      })
      .join('');
    // the defending tile's fortification: struck once its units are gone (not a fighter)
    const max = side === 'defender' ? tileStats(s, pos).fortification : 0;
    const fort = max > 0 ? this.fortificationHtml(fortificationLeft(s, pos), max) : '';
    return `<div class="side ${side}" style="--pc:${owner?.color ?? '#888'}">
      <h3>${owner ? escapeHtml(owner.name) : 'Neutral'} · ${escapeHtml(getCard(tile.card).name)}</h3>
      <ul class="roster">${units || '<li class="empty">No units</li>'}</ul>
      ${fort}
    </div>`;
  }

  private fortificationHtml(left: number, max: number): string {
    return `<div class="fortification ${left <= 0 ? 'fallen' : ''}"
        title="Once the defending units are gone, each attacking unit strikes the fortification once for its attack. Repaired ${FORTIFICATION_REPAIR} per turn.">
      <span class="label">Fortification <b class="fort-left">${left}</b>/${max}</span>
      <span class="hp"><i style="width:${Math.round((100 * left) / max)}%"></i></span>
    </div>`;
  }

  /** A fighter on stage: sprite, type + attack, defense left. */
  private fighterHtml(f: FighterInfo, mirror: boolean): string {
    return `<div class="fighter" data-uid="${f.uid}">
      <img class="fi-sprite ${mirror ? 'mirror' : ''}" src="/assets/cards/${f.sprite}.png" alt="${escapeHtml(f.name)}">
      <img class="fi-atk" src="/assets/icons/${ATTACK_ICON[f.type]}_small.png" alt="${f.type}" title="${ATTACK_LABEL[f.type]} · attack ${f.attack}">
      <b class="fi-pow">${f.attack}</b>
      <img class="fi-hpicon" src="/assets/icons/icon_health_small.png" alt="defense" title="Defense left">
      <b class="fi-hp">${f.defense}</b>
      <span class="fi-name">${escapeHtml(f.name)}</span>
    </div>`;
  }

  /** Whose input is needed next, if anyone's. */
  private chooser(s: GameState): PlayerId | null {
    const c = s.combat;
    if (!c) return null;
    if (c.stage === 'occupy') return c.attacker;
    if (c.attackerUnit === null) return c.attacker;
    if (c.defenderUnit === null) return c.defender;
    return null;
  }

  private controlsHtml(s: GameState, shown: FighterInfo | null): string {
    if (this.result) return this.resultHtml(s);
    const c = s.combat!;
    const who = this.chooser(s);
    if (who === null || this.animating) return '<p class="hint">…</p>';
    const p = this.player(s, who);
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

    const attacking = who === c.attacker;
    const pos = attacking ? c.from : c.to;
    const units = getTile(s, pos)!.units;
    const statLine = (f: FighterInfo) =>
      `${icon(`${ATTACK_ICON[f.type]}2`, `${ATTACK_LABEL[f.type]} · attack`)}${f.attack} ${icon('icon_health2', 'defense')}${f.defense}/${f.maxDefense}`;

    if (attacking || !shown) {
      return `<p>${name}, choose your fighter. Your opponent sees it and answers.</p>
        <div class="choice-list">${units
          .map((u) => {
            const f = this.fighterInfo(s, pos, u.uid);
            return `<button type="button" class="choice" data-act="unit" data-uid="${u.uid}">
              <img class="sprite" src="/assets/cards/${f.sprite}.png" alt="">
              <span class="cname">${escapeHtml(f.name)}</span>
              <span class="stats">${statLine(f)}</span>
            </button>`;
          })
          .join('')}</div>
        <p class="hint">${TRIANGLE}</p>`;
    }

    // the defender answers the attacker's fighter, knowing what it is
    const foe = shown;
    return `<p>${name}, answer ${escapeHtml(foe.name)} (${ATTACK_LABEL[foe.type]}, attack ${foe.attack}, defense ${foe.defense}):</p>
      <div class="choice-list">${units
        .map((u) => {
          const f = this.fighterInfo(s, pos, u.uid);
          const deals = exchangeDamage(f, foe.type);
          const takes = exchangeDamage(foe, f.type);
          const edge = hasAdvantage(f.type, foe.type)
            ? '<b class="edge good">Advantage</b>'
            : hasAdvantage(foe.type, f.type)
              ? '<b class="edge bad">Disadvantage</b>'
              : '';
          return `<button type="button" class="choice" data-act="unit" data-uid="${u.uid}">
            <img class="sprite" src="/assets/cards/${f.sprite}.png" alt="">
            <span class="cname">${escapeHtml(f.name)} ${edge}</span>
            <span class="stats">${statLine(f)}</span>
            <span class="forecast">deals ${deals}, takes ${takes} per exchange</span>
          </button>`;
        })
        .join('')}</div>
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
            ? `The fortification held. Its damage stays (repaired ${FORTIFICATION_REPAIR} per turn): attack again next turn.`
            : r.result === 'decided'
            ? s.outcome
              ? 'The game has been decided.'
              : 'A player is out of the game: the fight is over.'
            : 'Neither side can hurt the other. The attack is called off.';
    return `<p class="result">${text}</p><button type="button" class="primary" data-act="close">Close</button>`;
  }

  private bindControls(s: GameState) {
    const c = s.combat;
    const who = this.chooser(s);
    this.root.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) =>
      b.addEventListener('click', async () => {
        switch (b.dataset.act) {
          case 'close':
            this.result = null;
            this.root.hidden = true;
            this.host.onClosed();
            return;
          case 'unit':
            await this.host.dispatch({ type: 'pickUnit', player: who!, unit: Number(b.dataset.uid) });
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
   * die during this batch can still be drawn); `after` is the resulting state.
   */
  async play(events: GameEvent[], before: GameState): Promise<void> {
    const combatEvents = events.filter((e) =>
      ['combatStarted', 'fightersChosen', 'exchange', 'unitDied', 'siege', 'fortificationFell', 'captured', 'occupied', 'combatEnded'].includes(e.type),
    );
    if (combatEvents.length === 0) return;
    this.animating = true;
    // Draw the dialog as it was before this batch, then animate on top of it.
    const first = combatEvents[0]!;
    const view = first.type === 'combatStarted' && !before.combat ? { ...before, combat: syntheticCombat(first) } : before;
    this.render(view);

    const info = new Map<number, FighterInfo>();
    const remember = (pos: Pos, uid: number) => {
      if (!info.has(uid)) info.set(uid, this.fighterInfo(before, pos, uid));
      return info.get(uid)!;
    };
    let pair: [number, number] | null = null;

    for (const e of combatEvents) {
      switch (e.type) {
        case 'fightersChosen': {
          const a = remember(this.header.from, e.attackerUnit);
          const d = remember(this.header.to, e.defenderUnit);
          pair = [a.uid, d.uid];
          this.setFighters(a, d);
          await sleep(500);
          break;
        }
        case 'exchange': {
          const a = remember(this.header.from, e.attackerUnit);
          const d = remember(this.header.to, e.defenderUnit);
          if (!pair || pair[0] !== a.uid || pair[1] !== d.uid) {
            this.setFighters(a, d);
            pair = [a.uid, d.uid];
          }
          await this.animateExchange(e, a, d);
          a.defense = e.attackerDefense;
          d.defense = e.defenderDefense;
          break;
        }
        case 'unitDied': {
          await this.animateDeath(e.uid);
          this.root.querySelector(`.roster li[data-uid="${e.uid}"]`)?.classList.add('dead');
          pair = null;
          break;
        }
        case 'siege': {
          // clear the stage: no fighters, just the attackers striking the fortification
          this.root.querySelectorAll('.fighter-slot').forEach((el) => (el.innerHTML = ''));
          playSound('swords', 0.6);
          const old = this.root.querySelector<HTMLElement>('.side.defender .fortification');
          if (old) old.outerHTML = this.fortificationHtml(e.left, e.max);
          const fort = this.root.querySelector<HTMLElement>('.side.defender .fortification');
          if (fort) this.floatText(fort, `-${e.damage}`, 'damage');
          this.flash(`Fortification -${e.damage}`);
          await sleep(900);
          this.root.querySelector('.stage-flash')?.remove();
          break;
        }
        case 'fortificationFell':
          this.root.querySelector('.side.defender .fortification')?.classList.add('fallen');
          this.flash('The fortification fell!');
          await sleep(700);
          this.root.querySelector('.stage-flash')?.remove();
          break;
        case 'captured':
          this.flash('Captured!');
          playSound('letter');
          await sleep(700);
          break;
        case 'combatEnded':
          this.result = e;
          break;
      }
    }
    this.animating = false;
  }

  private setFighters(a: FighterInfo, d: FighterInfo) {
    const left = this.root.querySelector('.fighter-slot.left');
    const right = this.root.querySelector('.fighter-slot.right');
    // the attacker may already be waiting on stage: only slide in who is new
    if (left && left.querySelector('.fighter')?.getAttribute('data-uid') !== String(a.uid)) {
      left.innerHTML = this.fighterHtml(a, true);
      left.firstElementChild?.classList.add('enter-left');
    }
    if (right) {
      right.innerHTML = this.fighterHtml(d, false);
      right.firstElementChild?.classList.add('enter-right');
    }
  }

  private async animateExchange(e: Extract<GameEvent, { type: 'exchange' }>, a: FighterInfo, d: FighterInfo) {
    const left = this.root.querySelector<HTMLElement>('.fighter-slot.left');
    const right = this.root.querySelector<HTMLElement>('.fighter-slot.right');
    if (!left || !right) return;
    if (!left.querySelector('.fighter')) left.innerHTML = this.fighterHtml(a, true);
    if (!right.querySelector('.fighter')) right.innerHTML = this.fighterHtml(d, false);
    await sleep(250);

    // clash in the middle (XNA ClashEffect + swords sound)
    playSound('swords', 0.5);
    await this.sheet(this.root.querySelector('.fx-layer')!, 'effects/clash.png', 2, 2, 3, 130, 128, 'center');

    const hits: Promise<void>[] = [];
    hits.push(this.hit(right, e.attackerType, e.attackerAdvantage, e.damageToDefender, e.defenderDefense));
    hits.push(this.hit(left, e.defenderType, e.defenderAdvantage, e.damageToAttacker, e.attackerDefense));
    await Promise.all(hits);
    this.updateRosterHp(a.uid, e.attackerDefense, a.maxDefense);
    this.updateRosterHp(d.uid, e.defenderDefense, d.maxDefense);
    await sleep(400);
  }

  /** Play an `attack`-type hit landing on the fighter in `slot`. */
  private async hit(slot: HTMLElement, attack: AttackType, advantage: boolean, damage: number, newDefense: number) {
    const fighter = slot.querySelector<HTMLElement>('.fighter');
    if (!fighter) return;
    if (damage <= 0) {
      this.floatText(fighter, 'No damage', 'blocked');
      return;
    }
    if (attack === 'melee') {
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

  private flash(text: string) {
    const stage = this.root.querySelector('.stage');
    if (!stage) return;
    const el = document.createElement('div');
    el.className = 'stage-flash';
    el.textContent = text;
    stage.appendChild(el);
  }

  private updateRosterHp(uid: number, health: number, max: number) {
    const bar = this.root.querySelector<HTMLElement>(`.roster li[data-uid="${uid}"] .hp i`);
    if (bar) bar.style.width = `${max ? Math.round((100 * health) / max) : 0}%`;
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
  return {
    attacker: e.attacker,
    defender: e.defender,
    from: e.from,
    to: e.to,
    stage: 'pickUnits' as const,
    exchanges: 0,
    attackerUnit: null,
    defenderUnit: null,
  };
}

const TRIANGLE = `Ranged beats melee, melee beats stealth, stealth beats ranged: the winning type deals +${ADVANTAGE_BONUS} damage.`;
