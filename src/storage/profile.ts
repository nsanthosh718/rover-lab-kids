import type { Profile } from '../types';
import { newStreak } from '../engine/streak';
import { startProgress } from '../engine/story';
import { story } from '../content';

export function newProfile(): Profile {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    setupDone: false,
    rover: { name: '', color: '#ff8a3d', parts: [] },
    streak: newStreak(),
    story: startProgress(story),
    puzzleLevel: 0,
    levels: { math: 4, verbal: 4, reading: 4 },
    itemStats: {},
    sessionsCompleted: 0,
    settings: { shortModeDays: [], muted: false },
    parentPinHash: null,
  };
}

/** Kid-proof gate, not real security: everything lives on this device anyway. */
export function hashPin(pin: string): string {
  let h = 0x811c9dc5;
  for (const ch of `rover-lab:${pin}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}
