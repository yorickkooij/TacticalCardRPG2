import { DEFAULT_MOVEMENT, getCard } from '../core';
import type { CardDef, Resource } from '../core';

const ICONS: Record<string, string> = {
  food: 'icon_food',
  wood: 'icon_wood',
  metal: 'icon_metal',
  ap: 'icon_AP',
  health: 'icon_health2',
  defense: 'icon_health2',
  attack: 'icon_melee2',
  melee: 'icon_melee2',
  ranged: 'icon_ranged2',
  stealth: 'icon_stealth2',
  neutral: 'icon_neutral2',
  unitSlots: 'icon_units',
  buildingSlots: 'icon_buildings',
  travelCost: 'icon_move',
  movement: 'icon_move',
  fortification: 'icon_fort',
  regen: 'icon_health',
};

const MOD_LABEL: Record<string, string> = {
  ap: 'time',
  travelCost: 'travel cost',
  fortification: 'fortification',
  regen: 'healing per turn',
  movement: 'movement per turn',
  unitSlots: 'unit slots',
  buildingSlots: 'building slots',
};

const KIND_LABEL = {
  unit: 'Unit',
  settlement: 'Settlement',
  environment: 'Environment',
  building: 'Building',
} as const;

function escape(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
}

function stat(key: string, value: number, signed = false): string {
  const icon = ICONS[key];
  const text = signed && value > 0 ? `+${value}` : `${value}`;
  return `<span class="stat" title="${MOD_LABEL[key] ?? key}"><img src="assets/icons/${icon}.png" alt="${MOD_LABEL[key] ?? key}">${text}</span>`;
}

function row(label: string, items: string[]): string {
  return items.length ? `<div class="stats"><span class="label">${label}</span>${items.join('')}</div>` : '';
}

function resources(r: Partial<Record<Resource, number>> | undefined): string[] {
  if (!r) return [];
  return (['food', 'wood', 'metal', 'ap'] as const).filter((k) => (r[k] ?? 0) !== 0).map((k) => stat(k, r[k] ?? 0));
}

export function cardTooltipHtml(def: CardDef): string {
  const isTile = def.kind === 'settlement' || def.kind === 'environment';
  const combat = def.combat
    ? [stat(def.combat.type, def.combat.attack), stat('defense', def.combat.defense), stat('movement', def.movement ?? DEFAULT_MOVEMENT)]
    : [];
  const capacity = [
    ...(def.unitSlots ? [stat('unitSlots', def.unitSlots, !isTile)] : []),
    ...(def.buildingSlots ? [stat('buildingSlots', def.buildingSlots, !isTile)] : []),
  ];
  // Terrain: what it costs to step on, and how well it holds out once its units are gone.
  const terrain = [
    ...(isTile && !def.impassable ? [stat('travelCost', def.travelCost ?? 1)] : []),
    ...(!isTile && def.travelCost ? [stat('travelCost', def.travelCost, true)] : []),
    ...(def.fortification ? [stat('fortification', def.fortification, !isTile)] : []),
    ...(def.regen ? [stat('regen', def.regen, !isTile)] : []),  ];
  const synergies = (def.effects ?? [])
    .map((e) => {
      const mods = Object.entries(e.add)
        .map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${MOD_LABEL[k] ?? k}`)
        .join(', ');
      const who = e.target === 'unitsHere' ? (def.kind === 'unit' ? 'other units here: ' : 'units here: ') : '';
      return `<div>✦ ${escape(e.label)} → ${who}${escape(mods)}</div>`;
    })
    .join('');

  const unitInfo =
    def.kind === 'unit'
      ? `<div class="label">Recruit in a settlement${
          def.recruitOn?.length ? ` or on ${def.recruitOn.map((id) => escape(getCard(id).name)).join(', ')}` : ''
        }</div>${def.hitsAll ? '<div class="label">Hits every defending unit at once</div>' : ''}${def.regenerates ? '<div class="label">Fully heals at the end of every turn</div>' : ''}`
      : '';

  return `
    <div class="kind">${KIND_LABEL[def.kind]}</div>
    <h2>${escape(def.name)}</h2>
    <p>${escape(def.desc)}</p>
    ${row('Cost', resources(def.cost))}
    ${row('Yield', resources(def.yield))}
    ${row('Stats', combat)}
    ${row(isTile ? 'Capacity' : 'Grants', capacity)}
    ${row('Terrain', terrain)}
    ${def.impassable ? '<div class="label">Impassable</div>' : ''}
    ${unitInfo}
    ${synergies ? `<p>${synergies}</p>` : ''}
  `;
}
