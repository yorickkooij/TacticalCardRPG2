// A floating info window on the paper frame (XNA Tooltip used UI/tooltip.png), placed next to
// whatever is hovered: beside a board tile, or above a hand card. It never takes pointer events,
// so it can't get in the way of clicking.

export type Placement = 'side' | 'above';

const GAP = 10;
const MARGIN = 8;

export class HoverCard {
  private key: string | null = null;

  constructor(private readonly el: HTMLElement) {}

  /**
   * Show `html` next to `anchor` (viewport coordinates). `key` identifies the content so the
   * window isn't rebuilt (and doesn't flicker) while the same thing stays hovered.
   */
  show(key: string, html: () => string, anchor: DOMRect, placement: Placement): void {
    if (key !== this.key) {
      this.el.innerHTML = html();
      this.key = key;
    }
    this.el.hidden = false;
    this.place(anchor, placement);
  }

  hide(): void {
    this.el.hidden = true;
    this.key = null;
  }

  /** Force the next show() to rebuild the content (e.g. after the game state changed). */
  invalidate(): void {
    this.key = null;
  }

  private place(a: DOMRect, placement: Placement) {
    const w = this.el.offsetWidth;
    const h = this.el.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left: number;
    let top: number;

    if (placement === 'side') {
      left = a.right + GAP;
      if (left + w > vw - MARGIN) left = a.left - GAP - w; // flip to the left side
      top = a.top + a.height / 2 - h / 2;
    } else {
      left = a.left + a.width / 2 - w / 2;
      top = a.top - GAP - h;
      if (top < MARGIN) top = a.bottom + GAP; // flip below
    }
    left = Math.max(MARGIN, Math.min(left, vw - w - MARGIN));
    top = Math.max(MARGIN, Math.min(top, vh - h - MARGIN));
    this.el.style.left = `${Math.round(left)}px`;
    this.el.style.top = `${Math.round(top)}px`;
  }
}
