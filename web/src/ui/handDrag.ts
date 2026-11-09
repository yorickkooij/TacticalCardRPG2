// Drag a hand card onto the board, with mouse, touch or pen.
//
// A press only arms the drag; it starts once the pointer has moved a few pixels, so a plain
// mouse click still selects the card (a touch tap only shows its details; see main.ts). While
// dragging, a copy of the card follows the pointer.
//
// Mouse and pen use Pointer Events on `window`. Touch uses Touch Events on the pressed card
// element itself: starting the drag re-renders the hand, which removes that element, and the
// browser keeps sending a touch's events to its original (now detached) target, so they no
// longer bubble to `window`. Listening on the element keeps the drag alive, and cancelling
// those touchmoves stops the browser from scrolling the page underneath the drag.

const THRESHOLD = 6; // CSS px before a press becomes a drag

export interface HandDragHost {
  /** The drag started: select the card, hide tooltips. */
  start(index: number): void;
  /** The pointer moved (viewport coordinates). */
  move(clientX: number, clientY: number): void;
  /** Released (viewport coordinates). */
  drop(clientX: number, clientY: number): void;
  /** Interrupted (e.g. the browser took over the touch for scrolling). */
  cancel(): void;
}

interface Armed {
  index: number;
  x: number;
  y: number;
  html: string;
  /** Pointer id (mouse/pen) or touch identifier (touch). */
  id: number;
  touch: HTMLElement | null;
}

export class HandDrag {
  private armed: Armed | null = null;
  private ghost: HTMLElement | null = null;

  constructor(private readonly host: HandDragHost) {}

  get active(): boolean {
    return this.ghost !== null;
  }

  /** Call from the card's pointerdown. `html` is what the ghost shows (the card face). */
  press(index: number, e: PointerEvent, html: string): void {
    if (this.armed || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const base = { index, x: e.clientX, y: e.clientY, html };
    if (e.pointerType === 'touch') {
      // The matching touchstart follows this pointerdown; take its identifier there.
      const el = e.currentTarget as HTMLElement;
      this.armed = { ...base, id: -1, touch: el };
      el.addEventListener('touchstart', this.onTouchStart, { once: true });
      el.addEventListener('touchmove', this.onTouchMove, { passive: false });
      el.addEventListener('touchend', this.onTouchEnd);
      el.addEventListener('touchcancel', this.onTouchCancel);
    } else {
      this.armed = { ...base, id: e.pointerId, touch: null };
      window.addEventListener('pointermove', this.onPointerMove);
      window.addEventListener('pointerup', this.onPointerUp);
      window.addEventListener('pointercancel', this.onPointerCancel);
    }
  }

  // ---------------------------------------------------------------- shared steps

  /** Returns false while the press hasn't moved far enough to count as a drag. */
  private moveTo(x: number, y: number): boolean {
    const a = this.armed!;
    if (!this.ghost) {
      if (Math.hypot(x - a.x, y - a.y) < THRESHOLD) return false;
      this.ghost = document.createElement('div');
      this.ghost.className = 'drag-ghost';
      this.ghost.innerHTML = a.html;
      document.body.appendChild(this.ghost);
      this.host.start(a.index);
    }
    this.place(x, y);
    this.host.move(x, y);
    return true;
  }

  private release(x: number, y: number) {
    const dragged = this.ghost !== null;
    this.end();
    if (!dragged) return; // a plain click/tap: the card's click handler takes it from here
    // The click that follows a drag must not also select/deselect a card.
    window.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
    this.host.drop(x, y);
  }

  private abort() {
    const dragged = this.ghost !== null;
    this.end();
    if (dragged) this.host.cancel();
  }

  // ---------------------------------------------------------------- mouse / pen

  private readonly onPointerMove = (e: PointerEvent) => {
    if (e.pointerId !== this.armed?.id) return;
    if (this.moveTo(e.clientX, e.clientY)) e.preventDefault();
  };

  private readonly onPointerUp = (e: PointerEvent) => {
    if (e.pointerId === this.armed?.id) this.release(e.clientX, e.clientY);
  };

  private readonly onPointerCancel = (e: PointerEvent) => {
    if (e.pointerId === this.armed?.id) this.abort();
  };

  // ---------------------------------------------------------------- touch

  private ourTouch(list: TouchList): Touch | null {
    const a = this.armed;
    if (!a) return null;
    if (a.id === -1 && list[0]) a.id = list[0].identifier; // touchstart came before pointerdown
    for (const t of Array.from(list)) if (t.identifier === a.id) return t;
    return null;
  }

  private readonly onTouchStart = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (this.armed && t) this.armed.id = t.identifier;
  };

  private readonly onTouchMove = (e: TouchEvent) => {
    const t = this.ourTouch(e.changedTouches);
    if (!t) return;
    if (this.ghost) {
      e.preventDefault(); // dragging: the page must not scroll
      this.moveTo(t.clientX, t.clientY);
      return;
    }
    // Not dragging yet: a sideways swipe scrolls the hand (touch-action: pan-x), anything else drags.
    const a = this.armed!;
    const dx = Math.abs(t.clientX - a.x);
    const dy = Math.abs(t.clientY - a.y);
    if (dx > dy) {
      if (dx >= THRESHOLD) this.abort(); // the browser scrolls the hand instead
      return;
    }
    if (e.cancelable) e.preventDefault();
    this.moveTo(t.clientX, t.clientY);
  };

  private readonly onTouchEnd = (e: TouchEvent) => {
    const t = this.ourTouch(e.changedTouches);
    if (t) this.release(t.clientX, t.clientY);
  };

  private readonly onTouchCancel = (e: TouchEvent) => {
    if (this.ourTouch(e.changedTouches)) this.abort();
  };

  // ---------------------------------------------------------------- helpers

  /** Centre the ghost on the pointer, snapped to whole device pixels so the art stays crisp. */
  private place(x: number, y: number) {
    const g = this.ghost!;
    const dpr = window.devicePixelRatio || 1;
    const snap = (v: number) => Math.round(v * dpr) / dpr;
    g.style.transform = `translate(${snap(x - g.offsetWidth / 2)}px, ${snap(y - g.offsetHeight / 2)}px)`;
  }

  private end() {
    const el = this.armed?.touch;
    if (el) {
      el.removeEventListener('touchstart', this.onTouchStart);
      el.removeEventListener('touchmove', this.onTouchMove);
      el.removeEventListener('touchend', this.onTouchEnd);
      el.removeEventListener('touchcancel', this.onTouchCancel);
    }
    this.armed = null;
    this.ghost?.remove();
    this.ghost = null;
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
  }
}

function swallow(e: Event) {
  e.stopPropagation();
  e.preventDefault();
}
