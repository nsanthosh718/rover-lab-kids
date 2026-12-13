import type { Item, ItemBank, PuzzleLevel, Story } from '../types';
import { SUBJECTS } from '../types';

/** Returns a list of problems; empty means the content is usable. */
export function validateItem(it: Item, passages: Record<string, string> = {}): string[] {
  const p: string[] = [];
  const where = `item ${it.id ?? '?'}`;
  if (!it.id) p.push(`${where}: missing id`);
  if (!SUBJECTS.includes(it.subject)) p.push(`${where}: bad subject`);
  if (!it.skill) p.push(`${where}: missing skill`);
  if (!(it.difficulty >= 1 && it.difficulty <= 10)) p.push(`${where}: difficulty must be 1-10`);
  if (!it.prompt) p.push(`${where}: missing prompt`);
  if (!Array.isArray(it.choices) || it.choices.length < 2) p.push(`${where}: needs 2+ choices`);
  else if (new Set(it.choices).size !== it.choices.length) p.push(`${where}: duplicate choices`);
  if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= (it.choices?.length ?? 0))
    p.push(`${where}: answer index out of range`);
  if (!it.why) p.push(`${where}: missing explanation (why)`);
  if (it.format === 'compare' && (!it.columnA || !it.columnB)) p.push(`${where}: compare needs columnA/columnB`);
  if (it.passageId && !passages[it.passageId]) p.push(`${where}: unknown passage ${it.passageId}`);
  return p;
}

export function validateBank(bank: ItemBank): string[] {
  const p = bank.items.flatMap((i) => validateItem(i, bank.passages));
  const ids = bank.items.map((i) => i.id);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) p.push(`duplicate ids: ${dup.join(', ')}`);
  return p;
}

export function validateStory(story: Story): string[] {
  const p: string[] = [];
  if (!story.chapters[story.start]) p.push('start chapter missing');
  for (const [id, ch] of Object.entries(story.chapters)) {
    if (ch.beats.length === 0) p.push(`${id}: no beats`);
    if (ch.beats.length % 2 !== 0) p.push(`${id}: beats should be even (2 per session)`);
    if (ch.missions.length < Math.ceil(ch.beats.length / 2)) p.push(`${id}: needs a mission per session`);
    if (ch.dinner.length < Math.ceil(ch.beats.length / 2)) p.push(`${id}: needs a dinner prompt per session`);
    if (ch.checks.length < 2 || ch.checks.length > 3) p.push(`${id}: needs 2-3 mission checks`);
    ch.checks.forEach((c) => p.push(...validateItem(c)));
    for (const o of ch.choice?.options ?? []) if (!story.chapters[o.next]) p.push(`${id}: choice ${o.id} -> missing ${o.next}`);
    if (ch.choice && ch.next) p.push(`${id}: has both a choice and next`);
    if (ch.next && !story.chapters[ch.next]) p.push(`${id}: next -> missing ${ch.next}`);
  }
  return p;
}

export function validateLevel(l: PuzzleLevel): string[] {
  const p: string[] = [];
  const w = l.grid[0]?.length ?? 0;
  if (l.grid.some((row) => row.length !== w)) p.push(`${l.id}: ragged grid`);
  const all = l.grid.join('');
  if ((all.match(/R/g) ?? []).length !== 1) p.push(`${l.id}: needs exactly one R`);
  if ((all.match(/G/g) ?? []).length !== 1) p.push(`${l.id}: needs exactly one G`);
  if (/[^.#RG]/.test(all)) p.push(`${l.id}: unknown cell`);
  return p;
}
