// The letter board: a 5x5 grid of double-sided tiles.
// Each tile shows a front letter and hides a back letter. Banking a word
// flips its tiles to the back side, so the board keeps changing shape as
// you play — that is the loom twist.
import { WORDS, WORD_SET, randomLetter } from "./words.js";

export const GRID_SIZE = 5;

// Eight neighbours: up, down, left, right and the four diagonals.
const NEIGHBOUR_OFFSETS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

/** One tile: the letter showing now, the letter hiding behind it, and
 *  whether the tile is currently woven (showing its back, worth double). */
export function makeTile(front, back) {
  return { front, back, woven: false };
}

/** The letter a tile shows right now: back while woven, front otherwise. */
export function shownLetter(tile) {
  return tile.woven ? tile.back : tile.front;
}

/** Are two grid cells neighbours (including diagonals)? */
export function areNeighbours(a, b) {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr <= 1 && dc <= 1 && !(dr === 0 && dc === 0);
}

/** All cells next to a cell, inside the grid. */
export function neighboursOf(cell) {
  const out = [];
  for (const [dr, dc] of NEIGHBOUR_OFFSETS) {
    const row = cell.row + dr;
    const col = cell.col + dc;
    if (row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE) {
      out.push({ row, col });
    }
  }
  return out;
}

/** Can the word be traced on this grid as a path of touching tiles? */
export function wordFitsGrid(grid, word) {
  const letters = word.split("");
  const seen = new Set();
  const walk = (row, col, index) => {
    if (shownLetter(grid[row][col]) !== letters[index]) return false;
    if (index === letters.length - 1) return true;
    seen.add(`${row},${col}`);
    for (const next of neighboursOf({ row, col })) {
      const key = `${next.row},${next.col}`;
      if (!seen.has(key) && walk(next.row, next.col, index + 1)) return true;
    }
    seen.delete(`${row},${col}`);
    return false;
  };
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (walk(row, col, 0)) return true;
    }
  }
  return false;
}

/** One path of touching tiles that spells the word, or null if none. */
export function findWordPath(grid, word) {
  const letters = word.split("");
  const seen = new Set();
  const walk = (row, col, index, path) => {
    if (shownLetter(grid[row][col]) !== letters[index]) return null;
    const nextPath = [...path, { row, col }];
    if (index === letters.length - 1) return nextPath;
    seen.add(`${row},${col}`);
    for (const next of neighboursOf({ row, col })) {
      const key = `${next.row},${next.col}`;
      if (seen.has(key)) continue;
      const found = walk(next.row, next.col, index + 1, nextPath);
      if (found) return found;
    }
    seen.delete(`${row},${col}`);
    return null;
  };
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const found = walk(row, col, 0, []);
      if (found) return found;
    }
  }
  return null;
}

/** How many list words can be traced on this grid? */
export function countPlayableWords(grid) {
  let count = 0;
  for (const word of WORDS) {
    if (wordFitsGrid(grid, word)) count++;
  }
  return count;
}

/** Lay one word along a random wandering path on the grid. */
function plantWord(grid, word, random) {
  const path = [];
  let row = Math.floor(random() * GRID_SIZE);
  let col = Math.floor(random() * GRID_SIZE);
  path.push({ row, col });
  for (let step = 1; step < word.length; step++) {
    const options = neighboursOf({ row, col }).filter(
      (cell) => !path.some((p) => p.row === cell.row && p.col === cell.col),
    );
    if (options.length === 0) return false;
    const next = options[Math.floor(random() * options.length)];
    row = next.row;
    col = next.col;
    path.push({ row, col });
  }
  path.forEach((cell, index) => {
    grid[cell.row][cell.col] = makeTile(word[index], grid[cell.row][cell.col].back);
  });
  return true;
}

/**
 * Build a fresh board. A few real words are planted on it first so the
 * player always has something to find, the rest is weighted random letters,
 * and the board is only kept when at least six list words are traceable.
 */
export function buildGrid(random = Math.random) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const grid = [];
    for (let row = 0; row < GRID_SIZE; row++) {
      const line = [];
      for (let col = 0; col < GRID_SIZE; col++) {
        line.push(makeTile(randomLetter(random), randomLetter(random)));
      }
      grid.push(line);
    }
    const seeds = [...WORDS].sort(() => random() - 0.5).slice(0, 4);
    for (const seed of seeds) plantWord(grid, seed, random);
    if (countPlayableWords(grid) >= 6) return grid;
  }
  // Fallback: a board built from planted words alone still plays fine.
  const grid = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    const line = [];
    for (let col = 0; col < GRID_SIZE; col++) {
      line.push(makeTile(randomLetter(random), randomLetter(random)));
    }
    grid.push(line);
  }
  for (const seed of ["WEAVE", "LOOM", "WORD", "PLAY"]) plantWord(grid, seed, random);
  return grid;
}

/** The word spelled by a path of cells, reading the shown letters. */
export function pathWord(grid, path) {
  return path.map((cell) => shownLetter(grid[cell.row][cell.col])).join("");
}

/** Is the word a real word in the list? */
export function isRealWord(word) {
  return word.length >= 3 && WORD_SET.has(word);
}

/** Flip every tile on a path: woven tiles flip back, plain tiles go woven. */
export function flipPathTiles(grid, path) {
  for (const cell of path) {
    const tile = grid[cell.row][cell.col];
    tile.woven = !tile.woven;
  }
}
