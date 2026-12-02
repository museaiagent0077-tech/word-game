// Player input: mouse clicks on tiles and keyboard play.
// Clicking a tile next to the last picked one adds it to the word;
// clicking the last picked tile takes it back off. Typing a letter
// picks the matching tile next to the word so far. Enter banks the word.
import { areNeighbours, neighboursOf, shownLetter } from "./grid.js";
import { WORD_PREFIXES, WORD_SET } from "./words.js";
import { bankSelection } from "./game.js";

/** Is a cell already in the current selection? */
function isPicked(state, cell) {
  return state.selection.some((picked) => picked.row === cell.row && picked.col === cell.col);
}

/**
 * What a click on a tile does:
 * - last picked tile again → unpick it;
 * - a neighbour of the last picked tile → pick it;
 * - anything else → start a fresh word from that tile.
 */
export function clickTile(state, cell) {
  const last = state.selection[state.selection.length - 1];
  if (last && last.row === cell.row && last.col === cell.col) {
    state.selection.pop();
    return;
  }
  if (isPicked(state, cell)) return;
  if (!last || areNeighbours(last, cell)) {
    state.selection.push(cell);
    return;
  }
  state.selection = [cell];
}

/**
 * Type a letter: find a tile showing it next to the word so far (or
 * anywhere on the board for the first letter) and pick it. Returns false
 * when no such tile is free, so the caller can flash feedback.
 */
export function typeLetter(state, letter) {
  const upper = letter.toUpperCase();
  const last = state.selection[state.selection.length - 1];
  const candidates = last ? neighboursOf(last) : allCells(state);
  const free = candidates.filter(
    (cell) => !isPicked(state, cell) && shownLetter(state.grid[cell.row][cell.col]) === upper,
  );
  if (free.length === 0) return false;
  // When two tiles show the same letter, prefer the one that keeps the
  // word completable (the typed letters so far stay a real word's prefix).
  const spelled = state.selection
    .map((cell) => shownLetter(state.grid[cell.row][cell.col]))
    .join("");
  const nextWord = spelled + upper;
  const completable = free.filter(
    (cell) => WORD_SET.has(nextWord) || WORD_PREFIXES.has(nextWord),
  );
  state.selection.push(completable[0] ?? free[0]);
  return true;
}

function allCells(state) {
  const cells = [];
  for (let row = 0; row < state.grid.length; row++) {
    for (let col = 0; col < state.grid[row].length; col++) {
      cells.push({ row, col });
    }
  }
  return cells;
}

/**
 * Wire the keyboard: letters spell, Enter banks, Backspace unpicks,
 * Escape clears the word, R starts a new game from the results screen.
 */
export function attachKeyboard(state, refresh, onRestart) {
  document.addEventListener("keydown", (event) => {
    if (state.screen !== "playing") {
      if (event.key === "Enter" && state.screen === "howto") onRestart();
      if (event.key === "r" || event.key === "R") {
        if (state.screen === "game-over") onRestart();
      }
      return;
    }
    if (event.key === "Enter") {
      bankSelection(state);
    } else if (event.key === "Backspace") {
      state.selection.pop();
      event.preventDefault();
    } else if (event.key === "Escape") {
      state.selection = [];
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      if (!typeLetter(state, event.key)) {
        state.feedback = `No "${event.key.toUpperCase()}" tile touches your word.`;
        state.feedbackKind = "bad";
      }
    } else {
      return;
    }
    refresh();
  });
}
