import type { Streak } from '../types';
import { daysBetween, weekKey } from './dates';

export const FREEZES_PER_WEEK = 2;

export function newStreak(): Streak {
  return { count: 0, best: 0, lastDay: null, freezes: FREEZES_PER_WEEK, freezeWeek: null };
}

/** Refill freeze tokens at the start of each week (they do not stack beyond 2). */
export function refreshFreezes(s: Streak, today: string): Streak {
  const wk = weekKey(today);
  if (s.freezeWeek === wk) return s;
  return { ...s, freezes: FREEZES_PER_WEEK, freezeWeek: wk };
}

export interface StreakView {
  count: number;
  /** missed days currently covered by freeze tokens (spent at the next session) */
  frozenDays: number;
  /** freeze tokens left after covering those days */
  freezesLeft: number;
  doneToday: boolean;
}

/** What the streak looks like right now, without changing anything. */
export function viewStreak(raw: Streak, today: string): StreakView {
  const s = refreshFreezes(raw, today);
  const base = { count: s.count, frozenDays: 0, freezesLeft: s.freezes, doneToday: false };
  if (!s.lastDay) return { ...base, count: 0 };
  const gap = daysBetween(s.lastDay, today);
  if (gap <= 0) return { ...base, doneToday: true };
  const missed = gap - 1;
  if (missed === 0) return base;
  if (missed <= s.freezes) return { ...base, frozenDays: missed, freezesLeft: s.freezes - missed };
  return { ...base, count: 0 };
}

export interface StreakUpdate {
  streak: Streak;
  freezesUsed: number;
  extended: boolean;
}

/** Apply a completed session on `today`. Missed days are covered by freezes when possible. */
export function completeDay(raw: Streak, today: string): StreakUpdate {
  const s = refreshFreezes(raw, today);
  if (s.lastDay === null) {
    const count = 1;
    return { streak: { ...s, count, best: Math.max(s.best, count), lastDay: today }, freezesUsed: 0, extended: true };
  }
  const gap = daysBetween(s.lastDay, today);
  if (gap <= 0) return { streak: s, freezesUsed: 0, extended: false };
  const missed = gap - 1;
  let freezes = s.freezes;
  let count: number;
  let used = 0;
  if (missed === 0) count = s.count + 1;
  else if (missed <= freezes) {
    used = missed;
    freezes -= missed;
    count = s.count + 1;
  } else count = 1;
  return {
    streak: { ...s, count, freezes, best: Math.max(s.best, count), lastDay: today },
    freezesUsed: used,
    extended: true,
  };
}
