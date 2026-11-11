import { Container, Sprite, Text, TextureSource } from 'pixi.js';
import type { CardDef } from '../core';
import { FRAMES, cardAsset, tex } from './assets';

// Pixel art: never smooth.
TextureSource.defaultOptions.scaleMode = 'nearest';

/** Native card size in source pixels (frames are 64×64). */
export const CARD_SIZE = 64;

/**
 * Build a card at native resolution (64×64). Scale the returned container to zoom;
 * textures stay crisp because scaleMode is 'nearest'. `resolution` should be at least
 * the on-screen scale in device pixels so the name text stays sharp.
 * Layout matches the XNA RenderCard: name box at the top, 48×30 sprite at (8, 26).
 */
export function createCardView(def: CardDef, sprite = def.sprite, resolution = 8): Container {
  const view = new Container();
  view.label = def.id;

  view.addChild(new Sprite(tex(cardAsset(FRAMES[def.kind]))));

  const art = new Sprite(tex(cardAsset(sprite)));
  art.position.set(8, 26);
  view.addChild(art);

  const name = new Text({
    text: def.name,
    resolution,
    style: { fontFamily: 'Pixelify Sans', fontSize: 9, fill: 0x1e1610, align: 'center' },
  });
  name.anchor.set(0.5, 0);
  name.position.set(32, 7);
  // Squeeze long names into the 48px name box.
  if (name.width > 46) name.scale.x = 46 / name.width;
  view.addChild(name);

  return view;
}
