import { CARDS } from '../data/cards';
import type { CardDef } from './types';

const byId = new Map<string, CardDef>();
for (const card of CARDS) {
  if (byId.has(card.id)) throw new Error(`Duplicate card id: ${card.id}`);
  byId.set(card.id, card);
}

export function getCard(id: string): CardDef {
  const card = byId.get(id);
  if (!card) throw new Error(`Unknown card: ${id}`);
  return card;
}

export function hasCard(id: string): boolean {
  return byId.has(id);
}

export function allCards(): readonly CardDef[] {
  return CARDS;
}
