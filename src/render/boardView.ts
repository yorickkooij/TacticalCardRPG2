import { Application, Container, Graphics, Rectangle, Sprite, Text, TilingSprite } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import { attackTargets, canActFrom, canPlace, fortificationLeft, getCard, getTile, isTileKind, movementLeft, quadrantBounds, quadrantOf, siegeDamage, stepCost, tileStats, tiles, validate, withinReach } from '../core';
import type { Allowance, CardInstance, GameEvent, GameState, Phase, PlayerId, Pos, Route } from '../core';
import { RESOURCE_ICON, boardAsset, cardAsset, iconAsset, tex } from './assets';
import { CARD_SIZE, createCardView } from './cardView';
import { easeInCubic, easeOutBack, easeOutCubic, tween, wait } from './tween';

/** Cell pitch in native pixels: a 64px card plus an 8px gap (XNA spaceBetween = tile/8). */
export const CELL = 72;
const INSET = (CELL - CARD_SIZE) / 2;

export interface BoardViewOptions {
  activePlayer: PlayerId;
  /** Card currently selected in the hand/palette, if any. */
  selectedCard: CardInstance | null;
  /** Tile pinned in the info panel. */
  selectedPos: Pos | null;
  phase: Phase;
  /** Move phase: units selected on `from`, with every route reachable from there. */
  move?: MovePlan | null;
}

export interface MovePlan {
  from: Pos;
  unitCount: number;
  /** Movement the selected group has left this turn. */
  allowance: Allowance;
  routes: Map<string, Route>;
}

/** Destinations the current move plan can actually reach (route, movement points and free slots). */
export function moveTargets(state: GameState, plan: MovePlan): Map<string, Route> {
  const result = new Map<string, Route>();
  if (plan.unitCount === 0) return result;
  for (const [k, r] of plan.routes) {
    const dest = r.path.at(-1)!;
    const tile = getTile(state, dest);
    if (!tile) continue;
    if (!withinReach(r, plan.allowance)) continue;
    if (tile.units.length + plan.unitCount > tileStats(state, dest).unitSlots) continue;
    result.set(k, r);
  }
  return result;
}

export interface BoardCallbacks {
  onHover(pos: Pos | null): void;
  onClick(pos: Pos): void;
  onRightClick(): void;
}

const key = (p: Pos) => `${p.x},${p.y}`;
/** Badge text colours: normal, improved (a Road lowers travel cost), weakened (a damaged fortification). */
const PLAIN = 0xffffff;
const GOOD = 0x9cf09c;
const BAD = 0xff9a8a;
const hexToNum = (hex: string) => parseInt(hex.slice(1), 16);

export class BoardView {
  readonly root = new Container();
  private readonly checker = new Container();
  private checkerSize = '';
  private readonly territory = new Graphics();
  private readonly cells = new Container();
  /** Move phase: the units on each tile, bobbing over its card. */
  private readonly units = new Container();
  /** Units whose walk is being animated: not shown at their new tile until they arrive. */
  private readonly walking = new Set<number>();
  private readonly overlay = new Container();
  private readonly hoverLayer = new Container();
  private readonly effects = new Container();
  private readonly tileViews = new Map<string, Container>();

  private state: GameState | null = null;
  private options: BoardViewOptions = { activePlayer: 1, selectedCard: null, selectedPos: null, phase: 'place' };
  private hovered: Pos | null = null;
  private pulse = 0;
  private scale = 1;

  constructor(
    private readonly app: Application,
    private readonly callbacks: BoardCallbacks,
  ) {
    this.root.addChild(this.checker, this.territory, this.cells, this.units, this.overlay, this.hoverLayer, this.effects);
    this.root.eventMode = 'static';
    this.root.on('pointermove', (e) => this.pointerMove(e));
    this.root.on('pointerleave', () => this.setHover(null));
    this.root.on('pointertap', (e) => {
      if (e.button !== 0) return;
      const p = this.cellAt(e);
      if (p) this.callbacks.onClick(p);
    });
    this.root.on('rightclick', () => this.callbacks.onRightClick());
    app.stage.addChild(this.root);

    // Active player's territory pulses (XNA PlayerHighLights: alpha .8–1 over 1.4s).
    app.ticker.add((t) => {
      this.pulse += t.deltaMS / 1000;
      this.territory.alpha = 0.85 + 0.15 * Math.sin((this.pulse * Math.PI * 2) / 1.4);
      // stationed units float up and down, each a little out of step (whole art pixels)
      this.units.children.forEach((u, i) => (u.y = Number(u.label) + Math.round(2 * Math.sin(this.pulse * 3 + i * 1.3))));
    });
  }

  get nativeSize() {
    return { width: (this.state?.width ?? 8) * CELL, height: (this.state?.height ?? 6) * CELL };
  }

  /** Where the card at `pos` is on screen, in viewport (CSS) pixels. */
  cellClientRect(pos: Pos): DOMRect {
    const r = this.app.canvas.getBoundingClientRect();
    const k = r.width / this.nativeSize.width; // CSS px per native px
    return new DOMRect(r.left + (pos.x * CELL + INSET) * k, r.top + (pos.y * CELL + INSET) * k, CARD_SIZE * k, CARD_SIZE * k);
  }

  /** The board cell under a viewport (CSS) point, or null when it's off the board. */
  cellAtClient(clientX: number, clientY: number): Pos | null {
    if (!this.state) return null;
    const r = this.app.canvas.getBoundingClientRect();
    const k = r.width / this.nativeSize.width; // CSS px per native px
    const x = Math.floor((clientX - r.left) / k / CELL);
    const y = Math.floor((clientY - r.top) / k / CELL);
    if (clientX < r.left || clientY < r.top || x >= this.state.width || y >= this.state.height) return null;
    return { x, y };
  }

  /** Hover a cell from outside the canvas (e.g. while dragging a hand card over the board). */
  hoverCell(p: Pos | null) {
    this.setHover(p);
  }

  setScale(scale: number) {
    this.scale = scale;
    this.root.scale.set(scale);
    if (this.state) this.render();
  }

  update(state: GameState, options: BoardViewOptions) {
    this.state = state;
    this.options = options;
    this.render();
  }

  // ------------------------------------------------------------------ rendering

  private render() {
    const s = this.state!;
    const { width, height } = this.nativeSize;
    this.root.hitArea = new Rectangle(0, 0, width, height);

    // Checkerboard (only rebuilt when the board size changes).
    if (this.checkerSize !== `${s.width}x${s.height}`) {
      this.checkerSize = `${s.width}x${s.height}`;
      this.checker.removeChildren().forEach((c) => c.destroy());
      for (let y = 0; y < s.height; y++)
        for (let x = 0; x < s.width; x++) {
          const sq = new Sprite(tex(boardAsset((x + y) % 2 === 0 ? 'tile_blue' : 'tile_white')));
          sq.position.set(x * CELL, y * CELL);
          this.checker.addChild(sq);
        }
    }

    this.renderTerritory();
    this.renderCells();
    this.renderUnits();
    this.renderOverlay();
    this.renderHover();
  }

  /** Each owned tile fills its whole cell in the owner's colour; the card covers the middle,
   * leaving a coloured border that merges with adjacent tiles of the same owner. */
  private renderTerritory() {
    const s = this.state!;
    const g = this.territory;
    g.clear();
    for (let y = 0; y < s.height; y++)
      for (let x = 0; x < s.width; x++) {
        const t = s.board[y]?.[x];
        if (!t || t.owner === null) continue;
        const player = s.players.find((p) => p.id === t.owner);
        if (!player) continue;
        const active = t.owner === this.options.activePlayer;
        g.rect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2).fill({
          color: hexToNum(player.color),
          alpha: active ? 1 : 0.75,
        });
        // close the gap to same-owner neighbours so territories read as one region
        if (s.board[y]?.[x + 1]?.owner === t.owner)
          g.rect(x * CELL + CELL - 1, y * CELL + 1, 2, CELL - 2).fill({ color: hexToNum(player.color), alpha: active ? 1 : 0.75 });
        if (s.board[y + 1]?.[x]?.owner === t.owner)
          g.rect(x * CELL + 1, y * CELL + CELL - 1, CELL - 2, 2).fill({ color: hexToNum(player.color), alpha: active ? 1 : 0.75 });
      }
  }

  private renderCells() {
    const s = this.state!;
    this.cells.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.tileViews.clear();
    const textRes = this.scale * 2;

    for (let y = 0; y < s.height; y++)
      for (let x = 0; x < s.width; x++) {
        const pos = { x, y };
        const tile = getTile(s, pos);
        if (!tile) continue;
        const view = createCardView(getCard(tile.card), tile.sprite, textRes);
        view.pivot.set(CARD_SIZE / 2, CARD_SIZE / 2);
        view.position.set(x * CELL + INSET + CARD_SIZE / 2, y * CELL + INSET + CARD_SIZE / 2);
        view.addChild(this.slotBadges(s, pos), this.statBadges(s, pos));
        this.cells.addChild(view);
        this.tileViews.set(key(pos), view);
      }
  }

  /** Move phase: each tile's unit sprites over its card: 1 in the middle, 2 side by side, 3 as a
   * pyramid (90° at the top), 4 as a square; more fill rows of 3. Back rows are drawn first. */
  private renderUnits() {
    const s = this.state!;
    this.units.removeChildren().forEach((c) => c.destroy());
    if (this.options.phase !== 'move') return;
    for (const { pos, tile } of tiles(s)) {
      const shown = tile.units.filter((u) => !this.walking.has(u.uid));
      const offsets = unitOffsets(shown.length);
      shown.forEach((u, i) => {
        const sprite = new Sprite(tex(cardAsset(u.sprite)));
        sprite.anchor.set(0.5);
        const [dx, dy] = offsets[i]!;
        const y = pos.y * CELL + CELL / 2 + dy;
        sprite.position.set(pos.x * CELL + CELL / 2 + dx, y);
        sprite.label = String(y); // rest height for the bobbing in the ticker
        this.units.addChild(sprite);
      });
    }
  }

  /** Small squares along the bottom edge: units (left, owner colour) and buildings (right, brown).
   * Filled = occupied, hollow = free slot. */
  private slotBadges(s: GameState, pos: Pos): Graphics {
    const tile = getTile(s, pos)!;
    const stats = tileStats(s, pos);
    const owner = s.players.find((p) => p.id === tile.owner);
    const unitColor = owner ? hexToNum(owner.color) : 0x888888;
    const g = new Graphics();
    const size = 4;
    const step = 5;
    const y = CARD_SIZE - 7;
    const maxShown = 6;
    const units = Math.min(stats.unitSlots, maxShown);
    const buildings = Math.min(stats.buildingSlots, maxShown);

    // Each group sits on its own tray (1px around the pips, clear of the art and frame) so the pips read as
    // indicators rather than card art: metal for units, dark oak for buildings.
    const UNIT_TRAY = { fill: 0x56616b, pip: unitColor, free: 0xc9d1d8 };
    const BUILDING_TRAY = { fill: 0x4e2f16, pip: 0xc9a46a, free: 0xc9a46a };
    const tray = (left: number, count: number, colors: typeof UNIT_TRAY) => {
      if (count === 0) return;
      const w = count * step + 1;
      g.rect(left, y - 1, w, size + 2).fill({ color: colors.fill });
    };
    tray(4, units, UNIT_TRAY);
    tray(CARD_SIZE - 5 - buildings * step, buildings, BUILDING_TRAY);

    // Filled = occupied (unit: owner colour, building: light oak); hollow = free slot.
    const pip = (x: number, filled: boolean, color: number, free: number, alpha = 1) => {
      if (filled) g.rect(x, y, size, size).fill({ color, alpha });
      else g.rect(x, y, size, size).stroke({ color: free, alpha: 0.8, width: 1, alignment: 1 });
    };
    // Move phase: your units that have no movement left this turn are dimmed.
    const tired = (i: number) =>
      this.options.phase === 'move' && tile.owner === this.options.activePlayer && movementLeft(tile.units[i]!) <= 0;
    for (let i = 0; i < units; i++)
      pip(5 + i * step, i < tile.units.length, UNIT_TRAY.pip, UNIT_TRAY.free, i < tile.units.length && tired(i) ? 0.35 : 1);
    for (let i = 0; i < buildings; i++)
      pip(CARD_SIZE - 5 - size - i * step, i < tile.buildings.length, BUILDING_TRAY.pip, BUILDING_TRAY.free);
    return g;
  }

  /** Top corners: travel cost and fortification, always (when the tile has them). */
  private statBadges(s: GameState, pos: Pos): Container {
    const c = new Container();
    const tile = getTile(s, pos)!;
    const stats = tileStats(s, pos);
    if (stats.travelCost !== null) {
      const cheaper = stats.travelCost < (getCard(tile.card).travelCost ?? 1); // a Road helps
      const b = this.badge('icon_move_small', `${stats.travelCost}`, cheaper ? GOOD : PLAIN);
      b.position.set(-3, -5);
      c.addChild(b);
    }
    if (stats.fortification > 0) {
      const left = fortificationLeft(s, pos);
      const hurt = left < stats.fortification;
      const b = this.badge('icon_fort_small', hurt ? `${left}/${stats.fortification}` : `${left}`, hurt ? BAD : PLAIN, 9, true);
      b.position.set(CARD_SIZE - 9, -5);
      c.addChild(b);
    }
    return c;
  }

  /** A 12px icon with text beside it: to the right, or (`textLeft`) to the left of the icon. */
  private badge(icon: string, text: string, fill: number, fontSize = 9, textLeft = false): Container {
    const c = new Container();
    const sprite = new Sprite(tex(iconAsset(icon)));
    const label = new Text({
      text,
      resolution: this.scale * 2,
      style: { fontFamily: 'Pixelify Sans', fontSize, fontWeight: '600', fill, stroke: { color: 0x1e1610, width: fontSize / 4 + 1 } },
    });
    label.anchor.set(textLeft ? 1 : 0, 0.5);
    label.position.set(textLeft ? -1 : 14, 6);
    c.addChild(sprite, label);
    return c;
  }

  /** Where the active player can play: empty spots for tiles, green wash for units/buildings. */
  private renderOverlay() {
    const s = this.state!;
    this.overlay.removeChildren().forEach((c) => c.destroy());
    const { activePlayer, selectedCard, selectedPos, move } = this.options;
    const wash = new Graphics();
    this.overlay.addChild(wash);

    if (this.options.phase === 'move') {
      const targets = move ? moveTargets(s, move) : null;
      // Grey out every tile you can't use right now. Picking a group: anything that isn't one of
      // your tiles with units that can still move or attack. Moving a group: anything it can't reach.
      const usable = (x: number, y: number, t: NonNullable<ReturnType<typeof getTile>>) =>
        move
          ? (x === move.from.x && y === move.from.y) || targets!.has(`${x},${y}`)
          : t.owner === activePlayer && canActFrom(s, activePlayer, { x, y });
      for (let y = 0; y < s.height; y++)
        for (let x = 0; x < s.width; x++) {
          const t = s.board[y]?.[x];
          if (t && !usable(x, y, t))
            wash.rect(x * CELL + INSET, y * CELL + INSET, CARD_SIZE, CARD_SIZE).fill({ color: 0x2a2a2a, alpha: 0.5 });
        }
      if (move) {
        // reachable destinations
        for (const r of targets!.values()) {
          const d = r.path.at(-1)!;
          wash.rect(d.x * CELL + INSET, d.y * CELL + INSET, CARD_SIZE, CARD_SIZE).fill({ color: 0x7cff7c, alpha: 0.22 });
        }
        const sel = new Sprite(tex(boardAsset('selected')));
        sel.position.set(move.from.x * CELL + INSET, move.from.y * CELL + INSET);
        this.overlay.addChild(sel);
      } else {
        // tiles with units that could move: a faint marker so players know where to click
        for (let y = 0; y < s.height; y++)
          for (let x = 0; x < s.width; x++) {
            const t = s.board[y]?.[x];
            if (t && t.owner === activePlayer && canActFrom(s, activePlayer, { x, y }))
              wash.rect(x * CELL + INSET, y * CELL + INSET, CARD_SIZE, CARD_SIZE).fill({ color: 0xffe066, alpha: 0.14 });
          }
      }
      return;
    }

    if (this.options.phase === 'setup' && s.setup?.exclusiveQuadrants) this.drawQuadrants(wash);

    for (let y = 0; y < s.height; y++)
      for (let x = 0; x < s.width; x++) {
        const pos = { x, y };
        const tile = getTile(s, pos);
        const px = x * CELL + INSET;
        const py = y * CELL + INSET;

        if (selectedCard) {
          const ok = validate(s, { type: 'place', player: activePlayer, uid: selectedCard.uid, pos }).ok;
          if (!ok) continue;
          const def = getCard(selectedCard.card);
          if (isTileKind(def.kind) && !def.upgrades) {
            const spot = new Sprite(tex(boardAsset('emptyspot')));
            spot.position.set(px, py);
            this.overlay.addChild(spot);
            wash.rect(px + 2, py + 2, CARD_SIZE - 4, CARD_SIZE - 4).fill({ color: 0x7cff7c, alpha: 0.18 });
          } else {
            wash.rect(px, py, CARD_SIZE, CARD_SIZE).fill({ color: 0x7cff7c, alpha: 0.22 });
          }
        } else if (!tile) {
          // XNA showed the empty-spot outline wherever the active player could expand.
          // Board rules only (Fields is free and has no requirements), ignoring the hand.
          if (canPlace(s, activePlayer, 'Fields', pos).ok) {
            const spot = new Sprite(tex(boardAsset('emptyspot')));
            spot.position.set(px, py);
            spot.alpha = 0.6;
            this.overlay.addChild(spot);
          }
        }
      }

    if (selectedPos) {
      const sel = new Sprite(tex(boardAsset('selected')));
      sel.position.set(selectedPos.x * CELL + INSET, selectedPos.y * CELL + INSET);
      this.overlay.addChild(sel);
    }
  }

  /**
   * Setup phase: divide the board into quarters and tint the ones other players settled.
   * On odd sizes the middle row/column is no-man's-land: darkened, with a divider on each side.
   */
  private drawQuadrants(g: Graphics) {
    const s = this.state!;
    const W = s.width * CELL;
    const H = s.height * CELL;
    for (const { pos, tile } of tiles(s)) {
      if (tile.owner === null || tile.owner === this.options.activePlayer) continue;
      const q = quadrantOf(s, pos);
      if (q === null) continue;
      const color = hexToNum(s.players.find((p) => p.id === tile.owner)?.color ?? '#888888');
      const b = quadrantBounds(s, q);
      g.rect(b.x0 * CELL, b.y0 * CELL, (b.x1 - b.x0) * CELL, (b.y1 - b.y0) * CELL).fill({ color, alpha: 0.18 });
    }
    const lo = (size: number) => Math.floor(size / 2);
    const hi = (size: number) => Math.ceil(size / 2);
    // no-man's-land strips on odd sizes
    if (s.width % 2 === 1) g.rect(lo(s.width) * CELL, 0, CELL, H).fill({ color: 0x10181f, alpha: 0.35 });
    if (s.height % 2 === 1) g.rect(0, lo(s.height) * CELL, W, CELL).fill({ color: 0x10181f, alpha: 0.35 });
    // 2px dividers on the cell edges (two per axis when there is a middle line)
    const lines = (size: number) => [...new Set([lo(size), hi(size)])].filter((i) => i > 0 && i < size);
    for (const x of lines(s.width)) g.rect(x * CELL - 1, 0, 2, H).fill({ color: 0xf1e9d2, alpha: 0.7 });
    for (const y of lines(s.height)) g.rect(0, y * CELL - 1, W, 2).fill({ color: 0xf1e9d2, alpha: 0.7 });
  }

  private renderHover() {
    this.hoverLayer.removeChildren().forEach((c) => c.destroy());
    const p = this.hovered;
    if (!p || !this.state) return;
    const { selectedCard, activePlayer, move } = this.options;
    const px = p.x * CELL + INSET;
    const py = p.y * CELL + INSET;

    if (this.options.phase === 'move' && move) {
      const route = moveTargets(this.state, move).get(key(p));
      if (route) {
        this.drawTrail(route.path);
        this.costLabel(route, move.allowance);
        this.hoverAt(p, 'hover_move');
        return;
      }
      if (attackTargets(this.state, activePlayer, move.from).some((n) => n.x === p.x && n.y === p.y)) {
        this.hoverAt(p, 'hover_attack');
        this.attackLabel(move.from, p);
        return;
      }
    }

    if (selectedCard) {
      const ok = validate(this.state, { type: 'place', player: activePlayer, uid: selectedCard.uid, pos: p }).ok;
      if (!ok) {
        const g = new Graphics().rect(px, py, CARD_SIZE, CARD_SIZE).fill({ color: 0xff3030, alpha: 0.25 });
        this.hoverLayer.addChild(g);
      }
    }
    this.hoverAt(p, 'hover');
  }

  private hoverAt(p: Pos, sprite: string) {
    const h = new Sprite(tex(boardAsset(sprite)));
    h.position.set(p.x * CELL + INSET, p.y * CELL + INSET);
    this.hoverLayer.addChild(h);
  }

  /**
   * XNA SelectionTrail: each tile on the path gets bar segments from its centre towards
   * the previous/next tile. The 32px sprite is tiled out to 36px to bridge the 8px gap.
   */
  private drawTrail(path: Pos[]) {
    const half = CELL / 2;
    path.forEach((pos, i) => {
      const cx = pos.x * CELL + half;
      const cy = pos.y * CELL + half;
      for (const other of [path[i - 1], path[i + 1]]) {
        if (!other) continue;
        // Tiled, not stretched, so the bar keeps whole art pixels.
        const t = tex(boardAsset('selection_trail'));
        const seg = new TilingSprite({ texture: t, width: half, height: t.height });
        seg.anchor.set(1, 0.5); // bar extends from the centre towards -x before rotation
        seg.position.set(cx, cy);
        const dx = other.x - pos.x;
        const dy = other.y - pos.y;
        seg.rotation = dx === -1 ? 0 : dx === 1 ? Math.PI : dy === -1 ? Math.PI / 2 : -Math.PI / 2;
        this.hoverLayer.addChild(seg);
      }
    });
  }

  /** The hovered route: what each step costs, and the total against the group's movement left. */
  private costLabel(route: Route, allowance: Allowance) {
    const s = this.state!;
    for (const step of route.path.slice(1, -1)) {
      const t = new Text({
        text: `+${stepCost(s, step, this.options.activePlayer) ?? 0}`,
        resolution: this.scale * 2,
        style: { fontFamily: 'Pixelify Sans', fontSize: 11, fontWeight: '600', fill: PLAIN, stroke: { color: 0x1e1610, width: 3 } },
      });
      t.anchor.set(0.5, 1);
      t.position.set(step.x * CELL + CELL / 2, step.y * CELL + CELL / 2 - 4);
      this.hoverLayer.addChild(t);
    }
    // Over budget = reachable only through the free first step of an unmoved group.
    const rough = route.cost > allowance.points;
    this.centredLabel(route.path.at(-1)!, 'icon_move_small', rough ? '1 step (rough)' : `${route.cost} of ${allowance.points}`, PLAIN);
  }

  /** Attacking `to`: its defenders and fortification, and whether your strikes break it. */
  private attackLabel(from: Pos, to: Pos) {
    const s = this.state!;
    const defenders = getTile(s, to)!.units.length;
    const max = tileStats(s, to).fortification;
    const left = fortificationLeft(s, to);
    const strike = getTile(s, from)!.units.reduce((sum, u) => sum + siegeDamage(s, from, u.uid), 0);
    const fight = defenders ? `${defenders} defender${defenders > 1 ? 's' : ''}` : '';
    const text =
      max <= 0
        ? fight || 'undefended'
        : defenders
          ? `${fight}, then ${left}`
          : left - strike <= 0
            ? `${left} − ${strike}: falls`
            : `${left} − ${strike}: holds`;
    this.centredLabel(to, 'icon_fort_small', text, !defenders && max > 0 && left - strike > 0 ? BAD : PLAIN);
  }

  private centredLabel(p: Pos, icon: string, text: string, fill: number) {
    const b = this.badge(icon, text, fill, 13);
    b.position.set(p.x * CELL + CELL / 2 - b.width / 2, p.y * CELL + INSET + 26);
    this.hoverLayer.addChild(b);
  }

  // ------------------------------------------------------------------ input

  private cellAt(e: FederatedPointerEvent): Pos | null {
    const local = this.root.toLocal(e.global);
    const x = Math.floor(local.x / CELL);
    const y = Math.floor(local.y / CELL);
    if (!this.state || x < 0 || y < 0 || x >= this.state.width || y >= this.state.height) return null;
    return { x, y };
  }

  private pointerMove(e: FederatedPointerEvent) {
    this.setHover(this.cellAt(e));
  }

  private setHover(p: Pos | null) {
    const same = p === this.hovered || (p && this.hovered && p.x === this.hovered.x && p.y === this.hovered.y);
    if (same) return;
    this.hovered = p;
    this.renderHover();
    this.callbacks.onHover(p);
  }

  // ------------------------------------------------------------------ event playback

  /** Animate a batch of events. Resolves when all animations are done. */
  async play(events: GameEvent[]): Promise<void> {
    const pending: Promise<void>[] = [];
    let harvestIndex = 0;
    for (const e of events) {
      if (e.type === 'placed') pending.push(this.popTile(e.pos));
      if (e.type === 'moved') pending.push(this.walkUnits(e.to, e.units, e.path));
      if (e.type === 'occupied') pending.push(this.walkUnits(e.to, e.units, [e.from, e.to]));
      if (e.type === 'captured') pending.push(this.popTile(e.pos));
      if (e.type === 'healed') {
        if (e.units) pending.push(this.floatIcon(e.pos, 'icon_health', e.units));
        if (e.fortification)
          pending.push(wait(this.app.ticker, e.units ? 0.3 : 0).then(() => this.floatIcon(e.pos, 'icon_fort', e.fortification)));
      }
      if (e.type === 'harvested') {
        // stagger like the XNA HarvestingPhase (0.15s between tiles)
        const delay = harvestIndex++ * 0.15;
        pending.push(wait(this.app.ticker, delay).then(() => this.floatIcon(e.pos, RESOURCE_ICON[e.resource], e.amount)));
      }
    }
    await Promise.all(pending);
  }

  /** Moved units' sprites walk tile by tile along the route, slightly staggered. */
  private async walkUnits(dest: Pos, uids: number[], path: Pos[]): Promise<void> {
    const tile = this.state && getTile(this.state, dest);
    if (!tile || path.length < 2) return;
    const STEP = 0.16;
    uids.forEach((u) => this.walking.add(u));
    if (this.options.phase === 'move') this.renderUnits();
    const walkers = uids.map(async (uid, i) => {
      const unit = tile.units.find((u) => u.uid === uid);
      if (!unit) return;
      await wait(this.app.ticker, i * 0.08);
      const s = new Sprite(tex(cardAsset(unit.sprite)));
      s.anchor.set(0.5, 0.5);
      const at = (p: Pos) => ({ x: p.x * CELL + CELL / 2 + (i % 2 ? 6 : -6), y: p.y * CELL + CELL / 2 + 8 });
      const start = at(path[0]!);
      s.position.set(start.x, start.y);
      this.effects.addChild(s);
      for (let k = 1; k < path.length; k++) {
        const a = at(path[k - 1]!);
        const b = at(path[k]!);
        if (b.x !== a.x) s.scale.x = b.x > a.x ? -1 : 1; // sprites face left; flip when walking right
        await tween(this.app.ticker, STEP, (t) => {
          s.position.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 4);
        });
      }
      await tween(this.app.ticker, 0.15, (t) => (s.alpha = 1 - t));
      s.destroy();
    });
    await Promise.all(walkers);
    uids.forEach((u) => this.walking.delete(u));
    if (this.state) this.renderUnits();
  }

  /** XNA DroppedCard: quick 0.8 → 1 scale bounce. */
  private popTile(pos: Pos): Promise<void> {
    const view = this.tileViews.get(key(pos));
    if (!view) return Promise.resolve();
    // a re-render mid-pop destroys the view; scaling it then would throw and the tween would never end
    return tween(this.app.ticker, 0.25, (t) => view.destroyed || view.scale.set(0.8 + 0.2 * easeOutBack(t)));
  }

  /** Resource icon + amount rising and fading out of a tile. */
  private async floatIcon(pos: Pos, icon: string, amount: number): Promise<void> {
    const c = new Container();
    const sprite = new Sprite(tex(iconAsset(icon)));
    const label = new Text({
      text: `+${amount}`,
      resolution: this.scale * 2,
      style: { fontFamily: 'Pixelify Sans', fontSize: 16, fontWeight: '600', fill: 0xffffff, stroke: { color: 0x1e1610, width: 3 } },
    });
    label.position.set(32, 6);
    c.addChild(sprite, label);
    const startX = pos.x * CELL + CELL / 2 - 24;
    const startY = pos.y * CELL + CELL / 2 - 16;
    c.position.set(startX, startY);
    c.alpha = 0;
    this.effects.addChild(c);
    await tween(this.app.ticker, 0.9, (t) => {
      c.y = startY - 26 * easeOutCubic(t);
      c.alpha = t < 0.25 ? t / 0.25 : 1 - easeInCubic(Math.max(0, (t - 0.6) / 0.4));
    });
    c.destroy({ children: true });
  }
}

/** Sprite centres relative to the cell centre for `n` units (see renderUnits), back rows first. */
export function unitOffsets(n: number): [number, number][] {
  const D = 12; // pyramid/square half-spacing: dx = dy, so the pyramid's top angle is 90°
  if (n === 1) return [[0, 0]];
  if (n === 2) return [[-D, 0], [D, 0]];
  if (n === 3) return [[0, -D / 2], [-D, D / 2], [D, D / 2]];
  if (n === 4) return [[-D, -D], [D, -D], [-D, D], [D, D]];
  const rows = Math.ceil(n / 3);
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / 3);
    const inRow = Math.min(3, n - row * 3);
    return [(i % 3 - (inRow - 1) / 2) * 2 * D, (row - (rows - 1) / 2) * D] as [number, number];
  });
}
