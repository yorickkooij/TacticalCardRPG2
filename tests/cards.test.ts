import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allCards, getCard, hasCard, isTileKind } from '../src/core';
import type { Condition } from '../src/core';

const cardsDir = resolve(import.meta.dirname, '../public/assets/cards');

function referencedCards(c: Condition | undefined): string[] {
  if (!c) return [];
  switch (c.type) {
    case 'tileHas':
    case 'tileLacks':
    case 'inRange':
      return [c.card];
    case 'all':
    case 'any':
      return c.of.flatMap(referencedCards);
    case 'tileIs':
      return [];
  }
}

describe('card data integrity', () => {
  it('contains every card from the original cardDef.xml, plus the new units', () => {
    const expected = [
      'Archer', 'Knight', 'Assassin', 'Farmer', 'Lumberjack', 'Miner',
      'Townsfolk', 'PlagueDoctor', 'King', 'Queen', 'Jester', 'Witch', 'Werewolf', 'Vampire',
      'Village', 'City',
      'Road', 'TownSquare', 'Inn', 'Harbour', 'Church', 'School', 'Castle',
      'Fields', 'Volcano', 'Mountains', 'Forest', 'Ocean', 'Lake',
    ];
    expect(allCards().map((c) => c.id).sort()).toEqual([...expected].sort());
  });

  it.each(allCards().map((c) => [c.id, c] as const))('%s has existing sprite assets', (_id, card) => {
    for (const sprite of [card.sprite, ...(card.spriteVariants ?? [])])
      expect(existsSync(resolve(cardsDir, `${sprite}.png`)), `${sprite}.png`).toBe(true);
  });

  it.each(allCards().map((c) => [c.id, c] as const))('%s is internally consistent', (_id, card) => {
    if (card.kind === 'unit') expect(card.combat).toBeDefined();
    else expect(card.combat).toBeUndefined();
    if (!isTileKind(card.kind)) {
      expect(card.impassable).toBeUndefined();
      expect(card.hostRequires).toBeUndefined();
    }
    const conditions: (Condition | undefined)[] = [
      card.placeRequires,
      ...(card.effects ?? []).map((e) => e.when),
      ...(card.hostRequires ?? []).map((h) => h.tile),
    ];
    for (const id of conditions.flatMap(referencedCards)) expect(hasCard(id), id).toBe(true);
    for (const h of card.hostRequires ?? []) if (h.incoming) expect(hasCard(h.incoming)).toBe(true);
  });

  it('units have a type, attack and defense', () => {
    expect(getCard('Archer').combat).toEqual({ type: 'ranged', attack: 4, defense: 4 });
    expect(getCard('Knight').combat).toEqual({ type: 'melee', attack: 3, defense: 6 });
    expect(getCard('Assassin').combat).toEqual({ type: 'stealth', attack: 3, defense: 5 });
    expect(getCard('Farmer').combat).toEqual({ type: 'neutral', attack: 1, defense: 2 });
    expect(getCard('Lumberjack').combat).toEqual({ type: 'neutral', attack: 1, defense: 2 });
    expect(getCard('Miner').combat).toEqual({ type: 'neutral', attack: 1, defense: 2 });
    expect(getCard('Townsfolk').combat).toEqual({ type: 'melee', attack: 2, defense: 3 });
    expect(getCard('Queen').combat).toEqual({ type: 'neutral', attack: 2, defense: 8 });
    expect(getCard('King').combat).toEqual({ type: 'melee', attack: 4, defense: 9 });
  });

  it('has the redesigned costs', () => {
    expect(getCard('Archer').cost).toEqual({ food: 2, wood: 2 });
    expect(getCard('Knight').cost).toEqual({ food: 2, metal: 2 });
    expect(getCard('Assassin').cost).toEqual({ food: 2, wood: 1, metal: 1 });
    expect(getCard('Inn').cost).toEqual({ food: 1, wood: 2 });
    expect(getCard('Castle').cost).toEqual({ wood: 4, metal: 3 });
    expect(getCard('Road').cost).toEqual({ wood: 1 });
    expect(getCard('Village').cost).toEqual({ food: 2, wood: 2 });
  });
});
