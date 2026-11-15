import type { Scenario } from './core';
import { isUnlocked, loadCleared } from './data/progress';
import { CHAPTERS, SANDBOX, SCENARIOS } from './data/scenarios';
import { escapeHtml } from './ui/text';

// Scenario list: number, description, cleared tick; locked rows can't be picked.
// Picking one opens the game page with ?scenario=<id>.

const list = document.getElementById('scenario-list')!;
const cleared = loadCleared();
const ids = SCENARIOS.map((sc) => sc.id);
const row = (sc: Scenario, num: string, locked: boolean, season = '') =>
  `<li class="${season}"><button type="button" data-id="${escapeHtml(sc.id)}"${locked ? ' disabled' : ''} title="${escapeHtml(sc.name)}">
    <span class="scenario-num">${num}</span>
    <span class="scenario-desc"><b>${escapeHtml(sc.name)}</b> ${escapeHtml(sc.description)}</span>
    <input type="checkbox" disabled${cleared.has(sc.id) ? ' checked' : ''} aria-label="Cleared" />
  </button></li>`;
let i = 0;
list.innerHTML =
  CHAPTERS.map(
    (ch) =>
      `<li class="scenario-heading ${ch.season}">${escapeHtml(ch.name)}</li>` +
      ch.scenarios.map((sc) => row(sc, String(++i), !isUnlocked(ids, cleared, i - 1), ch.season)).join(''),
  ).join('') +
  '<li class="scenario-heading">Sandbox</li>' +
  SANDBOX.map((sc) => row(sc, '–', false)).join('');

list.addEventListener('click', (e) => {
  const id = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-id]')?.dataset.id;
  if (id) location.assign(`game.html?scenario=${encodeURIComponent(id)}`);
});
