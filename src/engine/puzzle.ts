import type { Cmd, Dir, PuzzleLevel } from '../types';

export interface Pos {
  r: number;
  c: number;
}
export interface RoverState extends Pos {
  dir: Dir;
}

const DIRS: Dir[] = ['N', 'E', 'S', 'W'];
const DELTA: Record<Dir, Pos> = { N: { r: -1, c: 0 }, E: { r: 0, c: 1 }, S: { r: 1, c: 0 }, W: { r: 0, c: -1 } };

export function findCell(level: PuzzleLevel, ch: string): Pos {
  for (let r = 0; r < level.grid.length; r++) {
    const c = level.grid[r].indexOf(ch);
    if (c >= 0) return { r, c };
  }
  throw new Error(`Level ${level.id} has no '${ch}'`);
}

export function startState(level: PuzzleLevel): RoverState {
  return { ...findCell(level, 'R'), dir: level.facing };
}

export function isBlocked(level: PuzzleLevel, p: Pos): boolean {
  if (p.r < 0 || p.r >= level.grid.length || p.c < 0 || p.c >= level.grid[0].length) return true;
  return level.grid[p.r][p.c] === '#';
}

export function step(s: RoverState, cmd: Cmd): RoverState {
  if (cmd === 'L') return { ...s, dir: DIRS[(DIRS.indexOf(s.dir) + 3) % 4] };
  if (cmd === 'R') return { ...s, dir: DIRS[(DIRS.indexOf(s.dir) + 1) % 4] };
  const d = DELTA[s.dir];
  return { ...s, r: s.r + d.r, c: s.c + d.c };
}

export type RunOutcome =
  | { kind: 'success'; trail: RoverState[] }
  | { kind: 'crash'; trail: RoverState[]; at: number; offMap: boolean }
  | { kind: 'short'; trail: RoverState[] };

/** Runs the program; the trail includes the start state and every state after each command. */
export function run(level: PuzzleLevel, program: Cmd[]): RunOutcome {
  const goal = findCell(level, 'G');
  let s = startState(level);
  const trail: RoverState[] = [s];
  for (let i = 0; i < program.length; i++) {
    const next = step(s, program[i]);
    if (isBlocked(level, next)) {
      const offMap =
        next.r < 0 || next.r >= level.grid.length || next.c < 0 || next.c >= level.grid[0].length;
      return { kind: 'crash', trail, at: i, offMap };
    }
    s = next;
    trail.push(s);
    if (s.r === goal.r && s.c === goal.c) return { kind: 'success', trail };
  }
  return { kind: 'short', trail };
}

/** Breadth-first search for the fewest commands that reach the beacon (used by tests and hints). */
export function shortestSolution(level: PuzzleLevel): Cmd[] | null {
  const goal = findCell(level, 'G');
  const start = startState(level);
  const key = (s: RoverState) => `${s.r},${s.c},${s.dir}`;
  const seen = new Set([key(start)]);
  let frontier: { s: RoverState; path: Cmd[] }[] = [{ s: start, path: [] }];
  while (frontier.length) {
    const next: typeof frontier = [];
    for (const { s, path } of frontier) {
      for (const cmd of ['F', 'L', 'R'] as Cmd[]) {
        const n = step(s, cmd);
        if (isBlocked(level, n)) continue;
        if (n.r === goal.r && n.c === goal.c) return [...path, cmd];
        if (seen.has(key(n))) continue;
        seen.add(key(n));
        next.push({ s: n, path: [...path, cmd] });
      }
    }
    frontier = next;
  }
  return null;
}
