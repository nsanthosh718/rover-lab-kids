import type { Item, ItemStat, Subject } from '../types';
import { SUBJECTS } from '../types';
import { daysBetween } from './dates';
import { shuffle, type Rng } from './random';

export const BLOCK_SIZE = 5;

export interface PlannedItem {
  item: Item;
  /** display order of choices: order[k] = canonical index shown in slot k */
  order: number[];
}

export interface DrillBlock {
  subject: Subject | 'mixed';
  items: PlannedItem[];
}

/**
 * M1 selection (pre-adaptive): misses due for review first, then unseen items
 * closest to the subject's target level, then the items seen longest ago.
 * M2 replaces this with mastery scores and Leitner boxes.
 */
export function pickItems(
  pool: Item[],
  stats: Record<string, ItemStat>,
  level: number,
  n: number,
  today: string,
  rng: Rng,
  exclude: Set<string> = new Set(),
): Item[] {
  const candidates = shuffle(
    pool.filter((i) => !exclude.has(i.id)),
    rng,
  );
  const rank = (i: Item): [number, number] => {
    const st = stats[i.id];
    if (st && !st.lastCorrect && daysBetween(st.lastSeen, today) >= 1) return [0, Math.abs(i.difficulty - level)];
    if (!st) return [1, Math.abs(i.difficulty - level)];
    if (daysBetween(st.lastSeen, today) < 1) return [3, 0]; // already seen today
    return [2, -daysBetween(st.lastSeen, today)];
  };
  const sorted = candidates
    .map((item) => ({ item, r: rank(item) }))
    .sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1])
    .slice(0, n)
    .map((x) => x.item);
  return orderForPlay(sorted);
}

/** Warm up with easier items; keep items that share a reading passage together. */
export function orderForPlay(items: Item[]): Item[] {
  const groups = new Map<string, Item[]>();
  for (const it of items) {
    const key = it.passageId ?? it.id;
    groups.set(key, [...(groups.get(key) ?? []), it]);
  }
  return [...groups.values()]
    .map((g) => g.sort((a, b) => a.difficulty - b.difficulty))
    .sort((a, b) => Math.min(...a.map((i) => i.difficulty)) - Math.min(...b.map((i) => i.difficulty)))
    .flat();
}

export function planChoices(item: Item, rng: Rng): PlannedItem {
  // Quantitative-comparison answers have a fixed, conventional order.
  const idx = item.choices.map((_, i) => i);
  return { item, order: item.format === 'compare' ? idx : shuffle(idx, rng) };
}

export function planDrill(
  bank: Item[],
  stats: Record<string, ItemStat>,
  levels: Record<Subject, number>,
  mode: 'full' | 'short',
  today: string,
  rng: Rng,
): DrillBlock[] {
  if (mode === 'short') {
    const used = new Set<string>();
    const picks: Item[] = [];
    for (const s of shuffle(SUBJECTS, rng)) {
      const want = picks.length === 0 ? 2 : picks.length === 2 ? 2 : 1;
      const got = pickItems(bank.filter((i) => i.subject === s), stats, levels[s], want, today, rng, used);
      got.forEach((g) => used.add(g.id));
      picks.push(...got);
    }
    return [{ subject: 'mixed', items: orderForPlay(picks).map((i) => planChoices(i, rng)) }];
  }
  return SUBJECTS.map((s) => ({
    subject: s,
    items: pickItems(bank.filter((i) => i.subject === s), stats, levels[s], BLOCK_SIZE, today, rng).map((i) =>
      planChoices(i, rng),
    ),
  }));
}

/** Nudge a subject's target level after a block (keeps success near ~75%). */
export function adjustLevel(level: number, correct: number, total: number): number {
  if (total === 0) return level;
  const rate = correct / total;
  if (rate >= 0.8) return Math.min(10, level + 1);
  if (rate <= 0.4) return Math.max(1, level - 1);
  return level;
}

export function updateStat(prev: ItemStat | undefined, correct: boolean, today: string): ItemStat {
  return {
    seen: (prev?.seen ?? 0) + 1,
    correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
    lastSeen: today,
    lastCorrect: correct,
  };
}
