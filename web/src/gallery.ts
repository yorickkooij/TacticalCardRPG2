import { Application, Container } from 'pixi.js';
import { allCards } from './core';
import type { CardKind } from './core';
import { loadTextures } from './render/assets';
import { CARD_SIZE, createCardView } from './render/cardView';
import { cardTooltipHtml } from './ui/cardTooltip';

// Milestone 0 smoke test: render every card from the data file with the original
// pixel art, crisp at any integer scale, with a DOM tooltip over the canvas.

const KIND_ORDER: CardKind[] = ['settlement', 'environment', 'building', 'unit'];
const GAP = 8;

async function main() {
  const stage = document.getElementById('stage')!;
  const tooltip = document.getElementById('tooltip')!;
  const scaleSelect = document.getElementById('scale') as HTMLSelectElement;

  await document.fonts.load('9px "Pixelify Sans"');
  await loadTextures();

  const app = new Application();
  // Stage units are CSS px; the backing store is in device px (autoDensity), so a card
  // scale of `scale / dpr` lands on exactly `scale` device pixels per art pixel.
  await app.init({
    background: '#23323f',
    antialias: false,
    roundPixels: true,
    resizeTo: stage,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });
  stage.appendChild(app.canvas);

  const gallery = new Container();
  app.stage.addChild(gallery);

  const cards = [...allCards()].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));

  function layout() {
    const scale = Number(scaleSelect.value);
    const k = scale / (window.devicePixelRatio || 1); // CSS px per art pixel
    gallery.position.set(Math.round(16 / k) * k, Math.round(16 / k) * k);
    tooltip.hidden = true;
    gallery.removeChildren().forEach((c) => c.destroy({ children: true }));
    const cell = (CARD_SIZE + GAP) * k;
    const perRow = Math.max(1, Math.floor((stage.clientWidth - 32) / cell));

    // One block per card kind; each block starts on a new row.
    let row = 0;
    for (const kind of KIND_ORDER) {
      const entries = cards
        .filter((d) => d.kind === kind)
        .flatMap((def) => [def.sprite, ...(def.spriteVariants ?? [])].map((sprite) => ({ def, sprite })));
      entries.forEach(({ def, sprite }, i) => {
        const view = createCardView(def, sprite, scale * 2);
        view.scale.set(k);
        view.position.set((i % perRow) * cell, (row + Math.floor(i / perRow)) * cell);
        view.eventMode = 'static';
        view.cursor = 'pointer';
        view.on('pointerover', () => {
          tooltip.innerHTML = cardTooltipHtml(def);
          tooltip.hidden = false;
        });
        view.on('pointermove', (e) => {
          const x = Math.min(e.clientX + 16, window.innerWidth - tooltip.offsetWidth - 8);
          const y = Math.min(e.clientY + 16, window.innerHeight - tooltip.offsetHeight - 8);
          tooltip.style.left = `${x}px`;
          tooltip.style.top = `${y}px`;
        });
        view.on('pointerout', () => (tooltip.hidden = true));
        gallery.addChild(view);
      });
      row += Math.ceil(entries.length / perRow);
    }

    const height = gallery.height + 32 + GAP * k;
    stage.style.height = `${height}px`;
    app.resize();
  }

  scaleSelect.addEventListener('change', layout);
  window.addEventListener('resize', layout);
  layout();
}

main().catch((err) => {
  console.error(err);
  document.getElementById('stage')!.textContent = `Failed to start: ${err}`;
});
