import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { commitSession, exportAll, importAll, listSessions, loadProfile, wipeAll } from '../src/storage/db';
import type { SessionRecord } from '../src/types';

const session: SessionRecord = {
  id: 's1', day: '2026-12-13', mode: 'full', startedAt: '2026-12-13T16:00:00Z', endedAt: '2026-12-13T16:22:00Z',
  minutes: 22, results: { math: { correct: 4, total: 5 }, verbal: { correct: 3, total: 5 }, reading: { correct: 5, total: 5 } },
  puzzleId: 'b1', puzzleSolved: true, explanations: [], partEarned: 'treads', beatsRead: ['ch1#0', 'ch1#1'], dinnerPrompt: 'x',
};

describe('local storage', () => {
  it('saves a session atomically and round-trips through export/import', async () => {
    const p = await loadProfile();
    expect(p.setupDone).toBe(false);
    await commitSession({ ...p, setupDone: true, sessionsCompleted: 1 }, session, [
      { itemId: 'm01', subject: 'math', skill: 'quant-compare', correct: true, chosen: 2, at: 'now', day: session.day, sessionId: 's1', source: 'drill' },
    ]);
    const backup = JSON.parse(JSON.stringify(await exportAll()));
    expect(backup.attempts).toHaveLength(1);
    await wipeAll();
    expect((await loadProfile()).sessionsCompleted).toBe(0);
    await importAll(backup);
    expect((await loadProfile()).sessionsCompleted).toBe(1);
    expect(await listSessions()).toHaveLength(1);
    await expect(importAll({} as never)).rejects.toThrow();
  });
});
