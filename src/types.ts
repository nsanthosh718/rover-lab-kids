export type Subject = 'math' | 'verbal' | 'reading';
export const SUBJECTS: Subject[] = ['math', 'verbal', 'reading'];

export interface Item {
  id: string;
  subject: Subject;
  skill: string;
  difficulty: number; // 1-10
  prompt: string;
  choices: string[];
  answer: number; // index into choices (canonical order)
  why: string; // the correct reasoning, shown after a miss
  format?: 'compare' | 'analogy';
  columnA?: string;
  columnB?: string;
  passageId?: string;
}

export interface ItemBank {
  passages: Record<string, string>;
  items: Item[];
}

export interface ChoiceOption {
  id: string;
  label: string;
  blurb: string;
  icon?: string;
  next: string;
}

export interface Chapter {
  number: number;
  title: string;
  beats: string[];
  missions: string[];
  dinner: string[];
  checks: Item[];
  choice?: { prompt: string; options: ChoiceOption[] };
  /** chapter that follows when there is no choice point */
  next?: string;
  patch?: PartId;
}

export interface Story {
  start: string;
  chapters: Record<string, Chapter>;
}

export type Dir = 'N' | 'E' | 'S' | 'W';
export type Cmd = 'F' | 'L' | 'R';

export interface PuzzleLevel {
  id: string;
  title: string;
  goal: string;
  facing: Dir;
  maxCommands: number;
  grid: string[];
  starter?: Cmd[];
}

export type PartId =
  | 'treads'
  | 'antenna'
  | 'solar'
  | 'camera'
  | 'lights'
  | 'arm'
  | 'shield'
  | 'beacon'
  | 'drill'
  | 'scanner'
  | 'patch-signal'
  | 'patch-explorer'
  | 'drone'
  | 'patch-engineer';

export interface Streak {
  count: number;
  best: number;
  lastDay: string | null; // YYYY-MM-DD (local)
  freezes: number;
  freezeWeek: string | null; // YYYY-MM-DD of that week's Monday
}

export interface StoryProgress {
  chapterId: string;
  beat: number; // index of the next unread beat in the chapter
  checksDone: string[]; // chapter ids whose mission checks are finished
  choices: Record<string, string>; // chapterId -> option id
  waitingForChapter: boolean; // all written chapters read
}

export interface ItemStat {
  seen: number;
  correct: number;
  lastSeen: string; // YYYY-MM-DD
  lastCorrect: boolean;
}

export interface Profile {
  version: 1;
  createdAt: string;
  setupDone: boolean;
  rover: { name: string; color: string; parts: PartId[] };
  streak: Streak;
  story: StoryProgress;
  puzzleLevel: number; // index into levels for the next build challenge
  levels: Record<Subject, number>; // simple per-subject target difficulty (M2 replaces with mastery)
  itemStats: Record<string, ItemStat>;
  sessionsCompleted: number;
  settings: { shortModeDays: number[]; muted: boolean };
  parentPinHash: string | null;
}

export interface Attempt {
  id?: number;
  itemId: string;
  subject: Subject;
  skill: string;
  correct: boolean;
  chosen: number;
  at: string; // ISO timestamp
  day: string;
  sessionId: string;
  source: 'drill' | 'mission-check';
}

export interface Explanation {
  itemId: string;
  prompt: string;
  wasCorrect: boolean;
  text: string;
  effortStar: boolean;
  clarityStar: boolean;
  tip: string;
}

export interface SessionRecord {
  id: string;
  day: string;
  mode: 'full' | 'short';
  startedAt: string;
  endedAt: string;
  minutes: number;
  results: Record<Subject, { correct: number; total: number }>;
  puzzleId: string | null;
  puzzleSolved: boolean;
  explanations: Explanation[];
  partEarned: PartId | null;
  beatsRead: string[]; // "chapterId#beat"
  dinnerPrompt: string;
}
