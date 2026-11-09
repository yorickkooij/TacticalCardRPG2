import { Assets, Texture } from 'pixi.js';
import { allCards } from '../core';
import type { CardKind, Resource } from '../core';

export const FRAMES: Record<CardKind, string> = {
  unit: 'card_unit',
  settlement: 'card_manmade',
  environment: 'card_nature',
  building: 'card_building',
};

export const cardAsset = (name: string) => `/assets/cards/${name}.png`;
export const boardAsset = (name: string) => `/assets/board/${name}.png`;
export const iconAsset = (name: string) => `/assets/icons/${name}.png`;

export const RESOURCE_ICON: Record<Resource, string> = {
  food: 'icon_food',
  wood: 'icon_wood',
  metal: 'icon_metal',
  ap: 'icon_AP',
};

const BOARD = ['tile_blue', 'tile_white', 'emptyspot', 'hover', 'hover_move', 'hover_attack', 'selected', 'selection_trail'];
const ICONS = [...Object.values(RESOURCE_ICON), 'icon_units', 'icon_buildings', 'icon_health', 'icon_fort', 'icon_fort_small', 'icon_move_small'];

export async function loadTextures(): Promise<void> {
  const names = new Set<string>(Object.values(FRAMES));
  for (const card of allCards()) {
    names.add(card.sprite);
    for (const v of card.spriteVariants ?? []) names.add(v);
  }
  await Assets.load([...[...names].map(cardAsset), ...BOARD.map(boardAsset), ...ICONS.map(iconAsset)]);
}

export const tex = (url: string) => Texture.from(url);
