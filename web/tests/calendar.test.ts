import { describe, expect, it } from 'vitest';
import { isNight } from '../src/core';
import { calendarHtml } from '../src/ui/panels';
import { P1, P2, game, put } from './helpers';

const cells = (html: string) => [...html.matchAll(/<li [^>]*>(.*?)<\/li>/g)].map((m) => m[1]!);

describe('calendar', () => {
  it('is empty without events', () => {
    expect(calendarHtml(game(), P1)).toBe('');
  });

  it('shows every day up to the last event: events, daybreak and nightfall as icons', () => {
    const s = game(); // 2 players: days 1-2 light, 3-4 night, 5-6 light
    for (const p of s.players) p.deck = p.deck.filter((c) => c.card !== 'Werewolf' && c.card !== 'Vampire');
    put(s, P2, { x: 3, y: 3 }, 'Village', 'Vampire'); // a nocturnal card brings day and night
    s.turn.day = 4;
    s.goals.lose.push({ type: 'turnLimit', days: 6, players: [P1] });
    const days = cells(calendarHtml(s, P1));
    expect(days).toHaveLength(6);
    expect(days[0]).toContain('icon_sun');
    expect(days[1]).toBe('2');
    expect(days[2]).toContain('icon_moon');
    expect(days[3]).toBe('4');
    expect(days[4]).toContain('icon_sun');
    expect(days[5]).toContain('icon_skull'); // a real event wins over the light
    expect(calendarHtml(s, P1)).toContain('class="day today night" title="Day 4 (today)"');
    expect(calendarHtml(s, P2)).toBe(''); // not P2's deadline
  });

  it('no suns or moons without nocturnal cards', () => {
    const s = game();
    for (const p of s.players) p.deck = p.deck.filter((c) => c.card !== 'Werewolf' && c.card !== 'Vampire');
    s.goals.lose.push({ type: 'turnLimit', days: 6 });
    const html = calendarHtml(s, P1);
    expect(cells(html)).toEqual(['1', '2', '3', '4', '5', expect.stringContaining('icon_skull')]);
    expect(html).not.toContain('night');
  });

  it('day and night swap every round', () => {
    expect([1, 2, 3, 4].map((d) => isNight(d, 1))).toEqual([false, true, false, true]);
    expect([1, 2, 3, 4, 5].map((d) => isNight(d, 2))).toEqual([false, false, true, true, false]);
  });
});
