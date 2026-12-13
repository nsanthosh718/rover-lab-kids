import { describe, expect, it } from 'vitest';
import { bank } from '../src/content';
import { adjustLevel, pickItems, planDrill, updateStat } from '../src/engine/drill';
import { seeded } from '../src/engine/random';
import { evaluateExplanation } from '../src/engine/explain';
import type { ItemStat } from '../src/types';

const levels = { math: 4, verbal: 4, reading: 4 };

describe('drill planning', () => {
  it('builds 3 blocks of 5 (one per subject) for a full session, 1 mixed block for short mode', () => {
    const full = planDrill(bank.items, {}, levels, 'full', '2026-12-13', seeded(1));
    expect(full.map((b) => b.subject)).toEqual(['math', 'verbal', 'reading']);
    full.forEach((b) => expect(b.items).toHaveLength(5));
    const short = planDrill(bank.items, {}, levels, 'short', '2026-12-13', seeded(1));
    expect(short).toHaveLength(1);
    expect(short[0].items).toHaveLength(5);
    expect(new Set(short[0].items.map((p) => p.item.subject)).size).toBe(3);
  });

  it('brings back a missed item the next day before new ones', () => {
    const math = bank.items.filter((i) => i.subject === 'math');
    const stats: Record<string, ItemStat> = { m17: updateStat(undefined, false, '2026-12-12') };
    const picked = pickItems(math, stats, 3, 5, '2026-12-13', seeded(2));
    expect(picked.map((i) => i.id)).toContain('m17');
    // ...but not on the same day it was missed
    const sameDay = pickItems(math, stats, 3, 5, '2026-12-12', seeded(2));
    expect(sameDay.map((i) => i.id)).not.toContain('m17');
  });

  it('keeps reading items from the same passage next to each other', () => {
    const reading = bank.items.filter((i) => i.subject === 'reading');
    for (let seed = 0; seed < 20; seed++) {
      const ids = pickItems(reading, {}, 5, 5, '2026-12-13', seeded(seed)).map((i) => i.passageId);
      const firstIdx = new Map<string, number>();
      ids.forEach((p, i) => {
        if (firstIdx.has(p!)) expect(i - firstIdx.get(p!)!).toBe(1);
        else firstIdx.set(p!, i);
      });
    }
  });

  it('shuffles answer positions but keeps compare items in standard order', () => {
    const blocks = planDrill(bank.items, {}, levels, 'full', '2026-12-13', seeded(3));
    for (const p of blocks.flatMap((b) => b.items)) {
      expect([...p.order].sort()).toEqual(p.item.choices.map((_, i) => i));
      if (p.item.format === 'compare') expect(p.order).toEqual([0, 1, 2, 3]);
    }
  });

  it('adjusts the target level toward ~75% success', () => {
    expect(adjustLevel(4, 5, 5)).toBe(5);
    expect(adjustLevel(4, 2, 5)).toBe(3);
    expect(adjustLevel(4, 3, 5)).toBe(4);
    expect(adjustLevel(10, 5, 5)).toBe(10);
  });
});

describe('offline explain-back feedback', () => {
  it('gives stars for effort and clarity, never a number', () => {
    const item = 'Ana has twice as many stickers as Ben. Cal has 15 stickers.';
    expect(evaluateExplanation('18', item)).toMatchObject({ effortStar: false, clarityStar: false });
    const good = evaluateExplanation('Cal has 15 so Ben has 9 because 15 minus 6 is 9, then Ana has double', item);
    expect(good).toMatchObject({ effortStar: true, clarityStar: true });
    expect(good.tip).not.toMatch(/\d/);
  });
});
