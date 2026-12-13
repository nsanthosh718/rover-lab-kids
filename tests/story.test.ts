import { describe, expect, it } from 'vitest';
import { story } from '../src/content';
import {
  advanceBeat,
  makeChoice,
  markChecksDone,
  needsChecks,
  needsChoice,
  peekBeat,
  resumeIfNewContent,
  startProgress,
} from '../src/engine/story';
import type { StoryProgress } from '../src/types';

/** Every chapter sequence a reader can take from the start. */
function allPaths(): string[][] {
  const out: string[][] = [];
  const walk = (id: string, path: string[]) => {
    const ch = story.chapters[id];
    const p = [...path, id];
    const nexts = ch.choice ? ch.choice.options.map((o) => o.next) : ch.next ? [ch.next] : [];
    if (nexts.length === 0) out.push(p);
    nexts.forEach((n) => walk(n, p));
  };
  walk(story.start, []);
  return out;
}

describe('season 1 story structure', () => {
  it('every path is 8 chapters, numbered 1-8, ending at the finale', () => {
    const paths = allPaths();
    expect(paths).toHaveLength(4); // 2 choices x 2 options
    for (const p of paths) {
      expect(p).toHaveLength(8);
      expect(p.map((id) => story.chapters[id].number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(p.at(-1)).toBe('ch8');
    }
  });

  it('every chapter is reachable', () => {
    const reached = new Set(allPaths().flat());
    expect([...reached].sort()).toEqual(Object.keys(story.chapters).sort());
  });

  it('the scout drone joins in chapter 4 and the season ends with the engineer badge', () => {
    expect(story.chapters.ch4.patch).toBe('drone');
    expect(story.chapters.ch8.patch).toBe('patch-engineer');
  });
});

describe('story progression', () => {
  /** Play a whole path: read every beat, do the checks, take the given choices. */
  function play(choices: Record<string, string>) {
    let p = startProgress(story);
    const visited: string[] = [];
    let beats = 0;
    for (let guard = 0; guard < 200; guard++) {
      const b = peekBeat(story, p);
      if (b) {
        if (!visited.includes(b.chapterId)) visited.push(b.chapterId);
        p = advanceBeat(p);
        beats++;
      } else if (needsChecks(story, p)) p = markChecksDone(story, p);
      else if (needsChoice(story, p)) p = makeChoice(story, p, choices[p.chapterId]);
      else break;
    }
    return { p, visited, beats };
  }

  it('reads straight through a no-choice chapter into the next one', () => {
    const { p, visited, beats } = play({ ch1: 'cave', ch4: 'dunes' });
    expect(visited).toEqual(['ch1', 'ch2-cave', 'ch3', 'ch4', 'ch5-dunes', 'ch6', 'ch7', 'ch8']);
    expect(beats).toBe(48); // 24 sessions at 2 beats each
    expect(p.waitingForChapter).toBe(true);
    expect(p.checksDone).toHaveLength(8);
  });

  it('moves a saved game that was waiting after chapter 2 on to chapter 3', () => {
    const waiting: StoryProgress = {
      chapterId: 'ch2-canyon',
      beat: 6,
      checksDone: ['ch1', 'ch2-canyon'],
      choices: { ch1: 'canyon' },
      waitingForChapter: true,
    };
    expect(resumeIfNewContent(story, waiting)).toMatchObject({ chapterId: 'ch3', beat: 0, waitingForChapter: false });
    // nothing to resume at the true end of the story
    const end: StoryProgress = { ...waiting, chapterId: 'ch8', checksDone: [...waiting.checksDone, 'ch8'] };
    expect(resumeIfNewContent(story, end)).toBe(end);
  });
});
