import type { CardDef, CardKind } from '../core';
import { escapeHtml } from './text';

// A card drawn in the DOM with the same layout as render/cardView.ts (and XNA RenderCard):
// frame by kind, 48×30 sprite at (8, 26), name in the top box. Size comes from --card.

const FRAME: Record<CardKind, string> = {
  unit: 'card_unit',
  settlement: 'card_manmade',
  environment: 'card_nature',
  building: 'card_building',
};

export function cardHtml(def: CardDef, sprite = def.sprite): string {
  return `<span class="card" style="background-image:url(/assets/cards/${FRAME[def.kind]}.png)">
    <img class="art" src="/assets/cards/${sprite}.png" alt="" draggable="false">
    <span class="name">${escapeHtml(def.name)}</span>
  </span>`;
}
