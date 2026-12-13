import type { Chapter, Story, StoryProgress } from '../types';

export function startProgress(story: Story): StoryProgress {
  return { chapterId: story.start, beat: 0, checksDone: [], choices: {}, waitingForChapter: false };
}

export function fill(text: string, roverName: string): string {
  return text.replaceAll('{rover}', roverName || 'your rover');
}

export interface BeatRef {
  chapterId: string;
  chapter: Chapter;
  index: number;
  isLast: boolean;
}

/** The next unread beat, or null when the story is waiting on a check, a choice or new chapters. */
export function peekBeat(story: Story, p: StoryProgress, offset = 0): BeatRef | null {
  if (p.waitingForChapter) return null;
  const chapter = story.chapters[p.chapterId];
  const index = p.beat + offset;
  if (!chapter || index >= chapter.beats.length) return null;
  return { chapterId: p.chapterId, chapter, index, isLast: index === chapter.beats.length - 1 };
}

export function advanceBeat(p: StoryProgress): StoryProgress {
  return { ...p, beat: p.beat + 1 };
}

export function chapterFinishedReading(story: Story, p: StoryProgress): boolean {
  const ch = story.chapters[p.chapterId];
  return !!ch && p.beat >= ch.beats.length;
}

export function needsChecks(story: Story, p: StoryProgress): boolean {
  return chapterFinishedReading(story, p) && !p.checksDone.includes(p.chapterId) && !p.waitingForChapter;
}

export function needsChoice(story: Story, p: StoryProgress): boolean {
  const ch = story.chapters[p.chapterId];
  return chapterFinishedReading(story, p) && p.checksDone.includes(p.chapterId) && !!ch?.choice && !p.waitingForChapter;
}

export function markChecksDone(story: Story, p: StoryProgress): StoryProgress {
  const next = { ...p, checksDone: [...new Set([...p.checksDone, p.chapterId])] };
  const ch = story.chapters[p.chapterId];
  if (ch.choice) return next;
  if (ch.next && story.chapters[ch.next]) return { ...next, chapterId: ch.next, beat: 0 };
  return { ...next, waitingForChapter: true };
}

export function makeChoice(story: Story, p: StoryProgress, optionId: string): StoryProgress {
  const ch = story.chapters[p.chapterId];
  const opt = ch.choice?.options.find((o) => o.id === optionId);
  if (!opt) throw new Error(`Unknown choice ${optionId}`);
  const choices = { ...p.choices, [p.chapterId]: optionId };
  if (!story.chapters[opt.next]) return { ...p, choices, waitingForChapter: true };
  return { ...p, choices, chapterId: opt.next, beat: 0 };
}

/**
 * A saved game that ran out of story waits at the end of a chapter. When new chapters ship,
 * move it on to the next one (following the choice it already made, if any).
 */
export function resumeIfNewContent(story: Story, p: StoryProgress): StoryProgress {
  if (!p.waitingForChapter) return p;
  const ch = story.chapters[p.chapterId];
  if (!ch) return p;
  const chosen = p.choices[p.chapterId];
  const target = ch.choice ? ch.choice.options.find((o) => o.id === chosen)?.next : ch.next;
  if (!target || !story.chapters[target]) return p;
  return { ...p, chapterId: target, beat: 0, waitingForChapter: false };
}

/** Pick the mission text and dinner prompt for this chapter position (one per two-beat session). */
export function sessionIndexInChapter(beat: number): number {
  return Math.floor(beat / 2);
}
