import { describe, expect, it } from 'vitest';
import { completeDay, newStreak, viewStreak } from '../src/engine/streak';
import { addDays, weekKey } from '../src/engine/dates';

const MON = '2026-12-07';

describe('streak', () => {
  it('counts consecutive days and ignores a second session on the same day', () => {
    let s = completeDay(newStreak(), MON).streak;
    s = completeDay(s, MON).streak;
    s = completeDay(s, addDays(MON, 1)).streak;
    expect(s.count).toBe(2);
    expect(s.best).toBe(2);
  });

  it('uses a freeze token for one missed day instead of breaking the streak', () => {
    let s = completeDay(newStreak(), MON).streak; // Mon
    s = completeDay(s, addDays(MON, 1)).streak; // Tue
    expect(viewStreak(s, addDays(MON, 3))).toMatchObject({ count: 2, frozenDays: 1 }); // Thu, Wed missed
    const u = completeDay(s, addDays(MON, 3));
    expect(u.freezesUsed).toBe(1);
    expect(u.streak.count).toBe(3);
    expect(u.streak.freezes).toBe(1);
  });

  it('resets when more days are missed than freezes remain', () => {
    let s = completeDay(newStreak(), MON).streak;
    s = completeDay(s, addDays(MON, 4)).streak; // Fri: 3 missed, only 2 freezes
    expect(s.count).toBe(1);
    expect(s.best).toBe(1);
    expect(viewStreak(completeDay(newStreak(), MON).streak, addDays(MON, 4)).count).toBe(0);
  });

  it('refills freezes to 2 each new week', () => {
    let s = completeDay(newStreak(), MON).streak; // Mon
    s = completeDay(s, addDays(MON, 2)).streak; // Wed (Tue frozen)
    s = completeDay(s, addDays(MON, 4)).streak; // Fri (Thu frozen) -> 0 left
    expect(s.freezes).toBe(0);
    expect(s.count).toBe(3);
    s = completeDay(s, addDays(MON, 7)).streak; // next Mon: refilled to 2, covers Sat+Sun
    expect(s.count).toBe(4);
    expect(s.freezes).toBe(0);
    expect(weekKey(addDays(MON, 6))).toBe(MON); // Sunday belongs to the same week
  });
});
