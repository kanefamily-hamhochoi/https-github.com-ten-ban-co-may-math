import part1 from './chapters1to5';
import part2 from './chapters6to10';

export const CHAPTERS = [...part1, ...part2];

export function getChapter(id) {
  return CHAPTERS.find((c) => c.id === Number(id)) || null;
}
