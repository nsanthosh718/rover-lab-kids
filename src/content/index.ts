import itemsJson from './items.json';
import storyJson from './story.json';
import puzzlesJson from './puzzles.json';
import type { Item, ItemBank, PuzzleLevel, Story } from '../types';
import { validateBank, validateItem, validateLevel, validateStory } from './validate';

export const bank = itemsJson as ItemBank;
export const story = storyJson as Story;
export const levels = puzzlesJson.levels as PuzzleLevel[];

const problems = [...validateBank(bank), ...validateStory(story), ...levels.flatMap(validateLevel)];
if (problems.length) console.warn('Content problems:', problems);

/** Built-in items plus any valid custom items the parent added. */
export function allItems(custom: Item[] = []): Item[] {
  const ids = new Set(bank.items.map((i) => i.id));
  return [...bank.items, ...custom.filter((c) => !ids.has(c.id) && validateItem(c, bank.passages).length === 0)];
}

export function passageFor(item: Item): string | null {
  return item.passageId ? (bank.passages[item.passageId] ?? null) : null;
}
