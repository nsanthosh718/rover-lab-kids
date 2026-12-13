import { describe, expect, it } from 'vitest';
import { bank, levels, story } from '../src/content';
import { validateBank, validateLevel, validateStory } from '../src/content/validate';
import { run, shortestSolution } from '../src/engine/puzzle';

describe('item bank', () => {
  it('has 50 valid items, split evenly across subjects', () => {
    expect(validateBank(bank)).toEqual([]);
    expect(bank.items).toHaveLength(50);
    const by = (s: string) => bank.items.filter((i) => i.subject === s).length;
    expect([by('math'), by('verbal'), by('reading')]).toEqual([17, 17, 16]);
  });

  it('checks arithmetic answers deterministically where they can be computed', () => {
    const answerOf = (id: string) => {
      const it = bank.items.find((i) => i.id === id)!;
      return it.choices[it.answer];
    };
    expect(answerOf('m11')).toBe(String((12 / 3) * 2));
    expect(answerOf('m12')).toBe(String((28 / 7) * 3));
    expect(answerOf('m13')).toBe(String(15 + 4));
    expect(answerOf('m14')).toBe(String(54 * 3));
    expect(answerOf('m15')).toBe(String(11 + 5));
    expect(answerOf('m16')).toBe(`${15 * 12} meters`);
    expect(answerOf('m17')).toBe(String(2 * (15 - 6)));
    const cmp = (a: number, b: number) => (a > b ? 0 : a < b ? 1 : 2);
    const compareCases: Record<string, [number, number]> = {
      m01: [3 * 8, 4 * 6],
      m02: [36 / 2, 48 / 3],
      m03: [0.7, 3 / 4],
      m04: [3 * 60, 200],
      m05: [0.25 * 80, 0.8 * 25],
      m07: [4 * 6, 2 * (9 + 4)],
    };
    for (const [id, [a, b]] of Object.entries(compareCases))
      expect(bank.items.find((i) => i.id === id)!.answer, id).toBe(cmp(a, b));
    // m06: n + 5 vs 2n for n > 3 has no single answer
    const outcomes = new Set([4, 5, 6].map((n) => cmp(n + 5, 2 * n)));
    expect(outcomes.size).toBeGreaterThan(1);
    // fractions
    const frac = (s: string) => {
      const [a, b] = s.split('/').map(Number);
      return a / b;
    };
    const m08 = bank.items.find((i) => i.id === 'm08')!;
    expect(frac(m08.choices[m08.answer])).toBe(6 / 8);
    const m09 = bank.items.find((i) => i.id === 'm09')!;
    expect(frac(m09.choices[m09.answer])).toBeCloseTo(1 - 1 / 4 - 3 / 8);
    const m10 = bank.items.find((i) => i.id === 'm10')!;
    expect(frac(m10.choices[m10.answer])).toBe(Math.max(...m10.choices.map(frac)));
  });
});

describe('story', () => {
  it('is valid, branching from chapter 1 to two chapter-2 paths', () => {
    expect(validateStory(story)).toEqual([]);
    expect(story.chapters.ch1.choice?.options.map((o) => o.next)).toEqual(['ch2-canyon', 'ch2-cave']);
  });
  it('keeps chapters within 300-500 words', () => {
    for (const [id, ch] of Object.entries(story.chapters)) {
      const words = ch.beats.join(' ').split(/\s+/).length;
      expect(words, id).toBeGreaterThanOrEqual(300);
      expect(words, id).toBeLessThanOrEqual(500);
    }
  });
});

describe('build puzzles', () => {
  it('every level is well formed and solvable within its command limit', () => {
    for (const l of levels) {
      expect(validateLevel(l)).toEqual([]);
      const sol = shortestSolution(l);
      expect(sol, l.id).not.toBeNull();
      expect(sol!.length, l.id).toBeLessThanOrEqual(l.maxCommands);
      expect(run(l, sol!).kind).toBe('success');
    }
  });
  it('bug-hunt starter programs really are broken but fixable with one change', () => {
    for (const l of levels.filter((x) => x.starter)) {
      expect(run(l, l.starter!).kind, l.id).not.toBe('success');
      const fixes: string[][] = [];
      const s = l.starter!;
      for (let i = 0; i < s.length; i++) {
        for (const c of ['F', 'L', 'R'] as const) {
          const swapped = s.map((x, j) => (j === i ? c : x));
          if (run(l, swapped).kind === 'success') fixes.push(swapped);
        }
        const removed = s.filter((_, j) => j !== i);
        if (run(l, removed).kind === 'success') fixes.push(removed);
      }
      expect(fixes.length, l.id).toBeGreaterThan(0);
    }
  });
});
