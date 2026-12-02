// Renders the game into the page: the tile board, the score bar, the
// found-words list, the feedback line and the four screens (how-to, play,
// round end, game over). It only touches the DOM — all rules live in
// game.js and grid.js.
import { GRID_SIZE, shownLetter } from "./grid.js";
import { ROUND_TARGETS, SCREENS, finalTitle, selectionPoints, selectionWord } from "./game.js";

const LETTER_CLASS = "tile";

/** Build the empty board once: 25 buttons, one per tile. */
export function buildBoard(boardElement, onTileClick) {
  boardElement.innerHTML = "";
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = LETTER_CLASS;
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      tile.addEventListener("click", () => onTileClick({ row, col }));
      boardElement.appendChild(tile);
    }
  }
}

/** Paint the board: letters, woven gold, and the current selection order. */
export function renderBoard(state, boardElement) {
  const tiles = boardElement.querySelectorAll(`.${LETTER_CLASS}`);
  tiles.forEach((tile) => {
    const row = Number(tile.dataset.row);
    const col = Number(tile.dataset.col);
    const cell = state.grid[row][col];
    tile.textContent = shownLetter(cell);
    tile.classList.toggle("woven", cell.woven);
    const picked = state.selection.findIndex(
      (pickedCell) => pickedCell.row === row && pickedCell.col === col,
    );
    tile.classList.toggle("picked", picked >= 0);
    tile.style.setProperty("--pick-order", picked >= 0 ? `"${picked + 1}"` : '""');
  });
}

/** Score, round, target, timer bar and the live word preview. */
export function renderHud(state, hud) {
  hud.score.textContent = String(state.score);
  hud.round.textContent = `Round ${state.round} / 3`;
  const target = ROUND_TARGETS[state.round - 1];
  hud.target.textContent = `Target ${target} · this round ${state.roundScore}`;
  hud.timer.textContent = `${state.timeLeft}s`;
  hud.timerBar.style.width = `${(state.timeLeft / 60) * 100}%`;
  hud.timerBar.classList.toggle("low", state.timeLeft <= 10);
  const word = selectionWord(state);
  hud.currentWord.textContent = word || "—";
  hud.currentPoints.textContent = state.selection.length > 0 ? `+${selectionPoints(state)}` : "";
}

/** The list of words banked this round, newest first. */
export function renderFoundWords(state, listElement) {
  listElement.innerHTML = "";
  if (state.foundWords.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No words yet — weave your first one!";
    listElement.appendChild(empty);
    return;
  }
  for (const entry of state.foundWords) {
    const item = document.createElement("li");
    const word = document.createElement("span");
    word.className = "found-word";
    word.textContent = entry.word;
    const points = document.createElement("span");
    points.className = "found-points";
    points.textContent = `+${entry.points}`;
    item.append(word, points);
    listElement.appendChild(item);
  }
}

/** The feedback line under the board: good news green, bad news red. */
export function renderFeedback(state, feedbackElement) {
  feedbackElement.textContent = state.feedback;
  feedbackElement.className = `feedback ${state.feedbackKind}`;
}

/** Round-end summary: score, target, words found, best word. */
export function renderRoundEnd(state, panel) {
  const target = ROUND_TARGETS[state.round - 1];
  panel.title.textContent = state.targetReached
    ? `Round ${state.round} — target beaten!`
    : `Round ${state.round} — time!`;
  panel.detail.textContent = state.targetReached
    ? `You scored ${state.roundScore} points (target ${target}) and earned the +25 bonus.`
    : `You scored ${state.roundScore} of ${target} target points.`;
  panel.words.textContent = `Words woven: ${state.foundWords.length}`;
  panel.best.textContent = state.bestWord
    ? `Best word: ${state.bestWord} (+${state.bestWordPoints})`
    : "No words woven this round — the next board is fresh.";
  panel.next.textContent = state.round >= 3 ? "See my results" : `Start round ${state.round + 1}`;
}

/** Final results: total score, words, rounds won, best word and a title. */
export function renderGameOver(state, panel) {
  panel.title.textContent = finalTitle(state);
  panel.score.textContent = `${state.score} points`;
  panel.words.textContent = `${state.totalWords} words woven`;
  panel.rounds.textContent = `${state.roundsWon} of 3 round targets beaten`;
  panel.best.textContent = state.bestWord
    ? `Best word: ${state.bestWord} (+${state.bestWordPoints})`
    : "No words woven — give the loom another spin!";
}

/** Show exactly one screen; hide the other three. */
export function showScreen(state, screens) {
  screens.howto.classList.toggle("hidden", state.screen !== SCREENS.HOW_TO);
  screens.playing.classList.toggle("hidden", state.screen !== SCREENS.PLAYING);
  screens.roundEnd.classList.toggle("hidden", state.screen !== SCREENS.ROUND_END);
  screens.gameOver.classList.toggle("hidden", state.screen !== SCREENS.GAME_OVER);
}
