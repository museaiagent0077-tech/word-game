// Loomwords game state: rounds, score, found words and feedback.
// The game is three rounds of 60 seconds. Each round has a target score;
// hitting it earns a bonus. Words are banked from the board, and every
// banked word flips its tiles — the loom twist.
import { buildGrid, flipPathTiles, isRealWord, pathWord, shownLetter } from "./grid.js";
import { tilePoints } from "./words.js";

export const ROUND_SECONDS = 60;
export const ROUND_TARGETS = [50, 80, 110];
export const ROUND_BONUS = 25;
export const MIN_WORD_LENGTH = 3;

export const SCREENS = {
  HOW_TO: "howto",
  PLAYING: "playing",
  ROUND_END: "round-end",
  GAME_OVER: "game-over",
};

/** A fresh game: round 1, a fresh board, nothing scored yet. */
export function newGame(random = Math.random) {
  return {
    screen: SCREENS.HOW_TO,
    round: 1,
    grid: buildGrid(random),
    selection: [],
    score: 0,
    roundScore: 0,
    foundWords: [],
    totalWords: 0,
    bestWord: null,
    bestWordPoints: 0,
    timeLeft: ROUND_SECONDS,
    feedback: "Pick tiles to spell a word — 3 letters or more.",
    feedbackKind: "hint",
    targetReached: false,
    roundsWon: 0,
  };
}

/** Points a path is worth right now, before it is banked. */
export function selectionPoints(state) {
  return state.selection.reduce((sum, cell) => {
    const tile = state.grid[cell.row][cell.col];
    return sum + tilePoints(shownLetter(tile), tile.woven);
  }, 0);
}

/** The word the current selection spells. */
export function selectionWord(state) {
  return pathWord(state.grid, state.selection);
}

/** Start round one: hide the how-to screen and start the clock. */
export function startPlaying(state) {
  state.screen = SCREENS.PLAYING;
  state.timeLeft = ROUND_SECONDS;
  state.feedback = "Round 1 — find words, hit 50 points!";
  state.feedbackKind = "hint";
}

/**
 * Try to bank the current selection as a word.
 * Returns true when a word was banked. A bad guess only costs feedback,
 * never points — the game wants you to keep trying.
 */
export function bankSelection(state) {
  const word = selectionWord(state);
  if (state.selection.length < MIN_WORD_LENGTH) {
    state.feedback = `"${word || "..."}" is too short — words need 3+ letters.`;
    state.feedbackKind = "bad";
    state.selection = [];
    return false;
  }
  if (state.foundWords.some((entry) => entry.word === word)) {
    state.feedback = `"${word}" was already woven this round.`;
    state.feedbackKind = "bad";
    state.selection = [];
    return false;
  }
  if (!isRealWord(word)) {
    state.feedback = `"${word}" is not in the word list — try another path.`;
    state.feedbackKind = "bad";
    state.selection = [];
    return false;
  }
  const points = selectionPoints(state);
  const wovenUsed = state.selection.filter(
    (cell) => state.grid[cell.row][cell.col].woven,
  ).length;
  flipPathTiles(state.grid, state.selection);
  state.score += points;
  state.roundScore += points;
  state.totalWords += 1;
  state.foundWords.unshift({ word, points });
  if (points > state.bestWordPoints) {
    state.bestWord = word;
    state.bestWordPoints = points;
  }
  const wovenNote = wovenUsed > 0 ? ` (${wovenUsed} woven tile${wovenUsed > 1 ? "s" : ""} ×2!)` : "";
  state.feedback = `+${points} — "${word}" woven into the loom!${wovenNote} Tiles flipped.`;
  state.feedbackKind = "good";
  state.selection = [];
  awardTargetBonus(state);
  return true;
}

/**
 * The first time the round target is reached, add the +25 bonus and say
 * so in the feedback. Kept separate so the banking flow stays readable.
 */
function awardTargetBonus(state) {
  if (state.targetReached) return;
  if (state.roundScore < ROUND_TARGETS[state.round - 1]) return;
  state.targetReached = true;
  state.score += ROUND_BONUS;
  state.feedback += ` Target hit — +${ROUND_BONUS} bonus!`;
}

/** One second of the round clock. Ends the round at zero. */
export function tickClock(state) {
  if (state.screen !== SCREENS.PLAYING) return;
  state.timeLeft -= 1;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endRound(state);
  }
}

/** Close the round: count a win if the target was reached. */
export function endRound(state) {
  if (state.targetReached) state.roundsWon += 1;
  state.selection = [];
  state.screen = SCREENS.ROUND_END;
  state.feedback = state.targetReached
    ? `Round ${state.round} complete — target beaten!`
    : `Round ${state.round} over — the target was ${ROUND_TARGETS[state.round - 1]}.`;
  state.feedbackKind = state.targetReached ? "good" : "bad";
}

/** Move on: next round with a fresh board, or the final screen. */
export function nextRound(state, random = Math.random) {
  if (state.round >= ROUND_TARGETS.length) {
    state.screen = SCREENS.GAME_OVER;
    state.feedback = "Game over — see how you did!";
    state.feedbackKind = "good";
    return;
  }
  state.round += 1;
  state.grid = buildGrid(random);
  state.selection = [];
  state.roundScore = 0;
  state.foundWords = [];
  state.timeLeft = ROUND_SECONDS;
  state.targetReached = false;
  state.screen = SCREENS.PLAYING;
  state.feedback = `Round ${state.round} — target ${ROUND_TARGETS[state.round - 1]} points. New board, new words!`;
  state.feedbackKind = "hint";
}

/** A title for the final score, shown on the results screen. */
export function finalTitle(state) {
  if (state.score >= 400) return "Loom Master";
  if (state.score >= 280) return "Master Weaver";
  if (state.score >= 180) return "Word Weaver";
  if (state.score >= 100) return "Apprentice Weaver";
  return "Thread Starter";
}
