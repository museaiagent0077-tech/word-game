// Loomwords bootstrap: wires the state (game.js), the board (render.js)
// and the input (input.js) together, runs the round clock, and stages
// deterministic scenes for screenshots (?shot=start|play|roundend|end).
import { findWordPath, wordFitsGrid } from "./grid.js";
import { WORDS } from "./words.js";
import {
  ROUND_TARGETS,
  SCREENS,
  bankSelection,
  endRound,
  newGame,
  nextRound,
  startPlaying,
  tickClock,
} from "./game.js";
import {
  buildBoard,
  renderBoard,
  renderFeedback,
  renderFoundWords,
  renderGameOver,
  renderHud,
  renderRoundEnd,
  showScreen,
} from "./render.js";
import { attachKeyboard, clickTile } from "./input.js";

/** Tiny seeded random (mulberry32) so screenshot boards are repeatable. */
function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
const seed = Number(params.get("seed") ?? 7);
const random = shot ? seededRandom(seed) : Math.random;

const state = newGame(random);

// ---- DOM handles ----
const screens = {
  howto: document.getElementById("screen-howto"),
  playing: document.getElementById("screen-playing"),
  roundEnd: document.getElementById("screen-round-end"),
  gameOver: document.getElementById("screen-game-over"),
};
const boardElement = document.getElementById("board");
const hud = {
  score: document.getElementById("hud-score"),
  round: document.getElementById("hud-round"),
  target: document.getElementById("hud-target"),
  timer: document.getElementById("hud-timer"),
  timerBar: document.getElementById("hud-timer-bar"),
  currentWord: document.getElementById("current-word"),
  currentPoints: document.getElementById("current-points"),
};
const foundWordsElement = document.getElementById("found-words");
const feedbackElement = document.getElementById("feedback");
const roundEndPanel = {
  title: document.getElementById("round-end-title"),
  detail: document.getElementById("round-end-detail"),
  words: document.getElementById("round-end-words"),
  best: document.getElementById("round-end-best"),
  next: document.getElementById("btn-next-round"),
};
const gameOverPanel = {
  title: document.getElementById("game-over-title"),
  score: document.getElementById("game-over-score"),
  words: document.getElementById("game-over-words"),
  rounds: document.getElementById("game-over-rounds"),
  best: document.getElementById("game-over-best"),
};

/** Paint every part of the page from the current state. */
function refresh() {
  showScreen(state, screens);
  renderBoard(state, boardElement);
  renderHud(state, hud);
  renderFoundWords(state, foundWordsElement);
  renderFeedback(state, feedbackElement);
  if (state.screen === SCREENS.ROUND_END) renderRoundEnd(state, roundEndPanel);
  if (state.screen === SCREENS.GAME_OVER) renderGameOver(state, gameOverPanel);
}

/** Start a brand-new game from any screen. */
function restart() {
  const fresh = newGame(random);
  Object.assign(state, fresh);
  state.screen = SCREENS.PLAYING;
  state.timeLeft = 60;
  refresh();
}

// ---- Buttons ----
document.getElementById("btn-start").addEventListener("click", () => {
  startPlaying(state);
  refresh();
});
document.getElementById("btn-bank").addEventListener("click", () => {
  bankSelection(state);
  refresh();
});
document.getElementById("btn-clear").addEventListener("click", () => {
  state.selection = [];
  state.feedback = "Word cleared — pick a new path.";
  state.feedbackKind = "hint";
  refresh();
});
document.getElementById("btn-next-round").addEventListener("click", () => {
  nextRound(state, random);
  refresh();
});
document.getElementById("btn-again").addEventListener("click", restart);

// ---- Board clicks and keyboard ----
buildBoard(boardElement, (cell) => {
  if (state.screen !== SCREENS.PLAYING) return;
  clickTile(state, cell);
  refresh();
});
attachKeyboard(state, refresh, () => {
  if (state.screen === SCREENS.HOW_TO) {
    startPlaying(state);
  } else if (state.screen === SCREENS.GAME_OVER) {
    restart();
  }
  refresh();
});

// ---- Round clock: one tick a second while playing ----
setInterval(() => {
  if (state.screen !== SCREENS.PLAYING) return;
  tickClock(state);
  refresh();
}, 1000);

/** Bank a word by spelling it on the board, as if the player had done it. */
function playWord(word) {
  const path = findWordPath(state.grid, word);
  if (!path) return false;
  state.selection = path;
  return bankSelection(state);
}

/** Stage a scene for a screenshot: play a few real words, then pose. */
function stageShot() {
  if (!shot) return;
  if (shot === "start") {
    // The cover: the how-to screen, exactly as a new player sees it.
    refresh();
    return;
  }
  startPlaying(state);
  const playableNow = () =>
    WORDS.filter(
      (word) =>
        word.length >= 4 &&
        !state.foundWords.some((entry) => entry.word === word) &&
        wordFitsGrid(state.grid, word),
    );
  if (shot === "play") {
    // Bank two words so gold woven tiles and the found-words list show,
    // then leave a third word half-spelled for the live word preview.
    const first = playableNow();
    playWord(first[0]);
    playWord(playableNow()[0]);
    const third = findWordPath(state.grid, playableNow()[0]);
    if (third) state.selection = third.slice(0, 3);
    state.timeLeft = 42;
    state.feedback = `+${state.roundScore} so far — keep weaving!`;
    state.feedbackKind = "hint";
  } else if (shot === "roundend") {
    // Bank real words until the round target is genuinely beaten.
    for (let tries = 0; tries < 12 && state.roundScore < 50; tries++) {
      const next = playableNow()[0];
      if (!next || !playWord(next)) break;
    }
    endRound(state);
  } else if (shot === "end") {
    // Play all three rounds for real: bank words until each target is
    // beaten, then let the game end on its own final screen.
    for (let round = 1; round <= 3; round++) {
      for (let tries = 0; tries < 30 && state.roundScore < ROUND_TARGETS[state.round - 1]; tries++) {
        const next = playableNow()[0];
        if (!next || !playWord(next)) break;
      }
      endRound(state);
      nextRound(state, random);
    }
  }
  refresh();
}

refresh();
stageShot();

// Handle for the screenshot driver and for play-testing from the console.
window.__loomwords = { state, playWord, refresh, WORDS, wordFitsGrid, findWordPath };
window.__shotReady = true;
