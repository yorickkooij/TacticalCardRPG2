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
  unitSlots: 'icon_units',
  buildingSlots: 'icon_buildings',
};

const MOD_LABEL: Record<string, string> = {
  ap: 'AP',
  travelCost: 'travel cost',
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
  return `<span class="stat" title="${key}"><img src="/assets/icons/${icon}.png" alt="${key}">${text}</span>`;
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
  const combat = def.combat ? [stat(def.combat.type, def.combat.attack), stat('defense', def.combat.defense)] : [];
  const capacity = [
    ...(def.unitSlots ? [stat('unitSlots', def.unitSlots, !isTile)] : []),
    ...(def.buildingSlots ? [stat('buildingSlots', def.buildingSlots, !isTile)] : []),
  ];
  const travel = def.impassable
    ? 'Impassable'
    : isTile
      ? `Travel cost ${def.travelCost ?? 1}`
      : def.travelCost
        ? `Travel cost ${def.travelCost > 0 ? '+' : ''}${def.travelCost}`
        : '';
  const synergies = (def.effects ?? [])
    .map((e) => {
      const mods = Object.entries(e.add)
        .map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${MOD_LABEL[k] ?? k}`)
        .join(', ');
      const who = e.target === 'unitsHere' ? 'units here: ' : '';
      return `<div>✦ ${escape(e.label)} → ${who}${escape(mods)}</div>`;
    })
    .join('');

  const unitInfo =
    def.kind === 'unit'
      ? `<div class="label">Movement ${def.movement ?? DEFAULT_MOVEMENT} per turn · recruit in a settlement${
          def.recruitOn?.length ? ` or on ${def.recruitOn.map((id) => escape(getCard(id).name)).join(', ')}` : ''
        }</div>`
      : '';

  return `
    <div class="kind">${KIND_LABEL[def.kind]}</div>
    <h2>${escape(def.name)}</h2>
    <p>${escape(def.desc)}</p>
    ${row('Cost', resources(def.cost))}
    ${row('Yield', resources(def.yield))}
    ${row('Stats', combat)}
    ${row(isTile ? 'Capacity' : 'Grants', capacity)}
    ${travel ? `<div class="label">${travel}</div>` : ''}
    ${unitInfo}
    ${def.fortification ? `<div class="label">Fortification ${isTile ? '' : '+'}${def.fortification}: the tile holds out once its units are gone</div>` : ''}
    ${synergies ? `<p>${synergies}</p>` : ''}
  `;
}
