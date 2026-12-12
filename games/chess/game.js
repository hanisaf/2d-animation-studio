import { colorNames, newPosition, professorMove, result } from './model.js';
import { pieceImages } from './pieces.js';

const board = document.querySelector('#board');
const status = document.querySelector('#status');
const turnMarker = document.querySelector('#turn-marker');
const mode = document.querySelector('#mode');
const title = document.querySelector('#mode-title');
const modeDetail = document.querySelector('#mode-detail');
const undo = document.querySelector('#undo');
const history = document.querySelector('#history');
const moves = document.querySelector('#moves');
const noMoves = document.querySelector('#no-moves');
const moveCount = document.querySelector('#move-count');
const promotion = document.querySelector('#promotion');
const promotionOptions = document.querySelector('#promotion-options');
const portrait = document.querySelector('#portrait');
const artwork = pieceImages();
const pieceNames = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

const position = newPosition();
const played = [];
let gameMode = 'solo';
let flipped = false;
let selected = null;
let targets = new Map();
let activeSquare = 'e2';
let pendingPromotion = null;
let replyTimer;
let opponent;
const difficulty = document.querySelector('#difficulty');
difficulty.addEventListener('change', sync);

function workerMain() {
  const engine = chessEngine();
  self.onmessage = ({ data }) => {
    const game = engine.newPosition();
    for (const move of data.moves) game.move(move);
    self.postMessage(engine.professorMove(game, data.level));
  };
}

function startSearch() {
  const level = difficulty.value;
  function fallback() {
    // Bound main-thread work if the browser blocks blob workers.
    const move = professorMove(position, level, 200);
    if (move) commit(move);
  }
  let url;
  try {
    const source = [chessEngine.toString(), '\n(', workerMain.toString(), ')()'];
    url = URL.createObjectURL(new Blob(source, { type: 'text/javascript' }));
    const worker = new Worker(url);
    opponent = worker;
    worker.onmessage = ({ data }) => {
      if (worker === opponent && data) commit(data);
    };
    worker.onerror = () => {
      if (worker === opponent) fallback();
    };
    worker.postMessage({ level, moves: played.map(({ from, to, promotion }) => ({ from, to, promotion })) });
  } catch {
    fallback();
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}
let outcome = '';
let inCheck = false;

function append(parent, tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  parent.append(node);
  return node;
}

const squares = Array.from({ length: 8 }, () => {
  const row = append(board, 'div', 'board-row');
  row.setAttribute('role', 'row');
  return Array.from({ length: 8 }, () => {
    const cell = append(row, 'div', 'cell');
    cell.setAttribute('role', 'gridcell');
    const button = append(cell, 'button', 'square');
    button.type = 'button';
    const image = append(button, 'img', 'piece');
    image.alt = '';
    image.draggable = false;
    const rankLabel = append(button, 'span', 'coordinate rank');
    const fileLabel = append(button, 'span', 'coordinate file');
    rankLabel.setAttribute('aria-hidden', 'true');
    fileLabel.setAttribute('aria-hidden', 'true');
    return { cell, button, image, rankLabel, fileLabel };
  });
}).flat();

function squareAt(row, column) {
  return flipped ? 'hgfedcba'[column] + (row + 1) : 'abcdefgh'[column] + (8 - row);
}

function focusSquare(square) {
  const button = board.querySelector(`[data-square="${square}"]`);
  board.querySelector('[tabindex="0"]').tabIndex = -1;
  activeSquare = square;
  button.tabIndex = 0;
  button.focus({ preventScroll: true });
}

function renderBoard() {
  const last = played.at(-1);
  const turn = position.turn();
  for (const [index, square] of squares.entries()) {
    const { cell, button, image, rankLabel, fileLabel } = square;
    const row = Math.floor(index / 8);
    const column = index % 8;
    const coordinate = squareAt(row, column);
    const piece = position.get(coordinate);
    const target = targets.get(coordinate);
    const isSelected = selected === coordinate;
    const isCheck = inCheck && piece?.type === 'k' && piece.color === turn;
    button.dataset.square = coordinate;
    button.tabIndex = activeSquare === coordinate ? 0 : -1;
    button.classList.toggle('dark', (row + column) % 2 === 1);
    button.classList.toggle('last', last?.from === coordinate || last?.to === coordinate);
    button.classList.toggle('selected', isSelected);
    button.classList.toggle('check', isCheck);
    button.classList.toggle('legal', Boolean(target));
    button.classList.toggle('capture', Boolean(target?.[0].captured));
    cell.setAttribute('aria-selected', String(isSelected));
    let label = coordinate;
    if (piece) label += `, ${colorNames[piece.color]} ${pieceNames[piece.type]}`;
    if (isCheck) label += ', in check';
    if (target) label += target[0].captured ? ', legal capture' : ', legal move';
    button.setAttribute('aria-label', label);
    image.hidden = !piece;
    if (piece && image.getAttribute('src') !== artwork[piece.color + piece.type]) {
      image.src = artwork[piece.color + piece.type];
    }
    rankLabel.textContent = column === 0 ? coordinate[1] : '';
    fileLabel.textContent = row === 7 ? coordinate[0] : '';
  }
}

function renderHistory() {
  history.hidden = played.length === 0;
  noMoves.hidden = played.length > 0;
  moveCount.textContent = played.length ? `Move ${Math.ceil(played.length / 2)}` : '';
  moves.replaceChildren();
  for (let index = 0; index < played.length; index += 2) {
    const row = append(moves, 'tr');
    const number = append(row, 'th');
    number.scope = 'row';
    number.textContent = index / 2 + 1;
    for (const ply of [index, index + 1]) {
      const entry = append(row, 'td', ply === played.length - 1 ? 'latest' : '');
      entry.textContent = played[ply]?.san ?? '';
    }
  }
  history.scrollTop = history.scrollHeight;
}

function renderPortrait(thinking) {
  const previous = X;
  X = portrait.getContext('2d');
  X.clearRect(0, 0, portrait.width, portrait.height);
  safadi(126, 326, 10.3, {
    t: 0, breathe: false, boil: 0, blink: 0, lookX: -.58, lookY: .14,
    eyes: thinking ? 'narrow' : 'open', brows: thinking ? 'focused' : 'quizzical',
    mouth: thinking ? 'flat' : 'smirk', tilt: -.07,
    handR: thinking ? [.8, -16.1] : [4.6, -10.1], handPoseR: thinking ? 'fist' : 'palm',
  });
  X = previous;
}

function computerTurn() {
  return gameMode === 'solo' && position.turn() === 'b' && !outcome;
}

function sync() {
  outcome = result(position);
  inCheck = position.isCheck();
  const turn = position.turn();
  const thinking = computerTurn();
  const turnText = thinking ? 'Professor Safadi is thinking…' : `${colorNames[turn]} to move`;
  status.textContent = outcome || (inCheck ? `Check · ${turnText}` : turnText);
  turnMarker.classList.toggle('black', turn === 'b');
  turnMarker.classList.toggle('finished', Boolean(outcome));
  undo.disabled = played.length === 0;
  portrait.hidden = gameMode === 'local';
  title.textContent = gameMode === 'solo' ? 'Professor Safadi' : 'Two players';
  modeDetail.textContent = gameMode === 'solo' ? 'You play White' : 'Share this board';
  if (gameMode === 'solo') renderPortrait(thinking);
  renderBoard();
  renderHistory();

  clearTimeout(replyTimer);
  opponent?.terminate();
  opponent = null;
  document.querySelector('#strength').hidden = gameMode !== 'solo';
  if (thinking) replyTimer = setTimeout(startSearch, 250);
}

function clearSelection() {
  selected = null;
  targets = new Map();
}

function commit(move) {
  played.push(position.move(move));
  clearSelection();
  sync();
}

function pick(square) {
  if (outcome || computerTurn() || pendingPromotion) return;
  const destination = targets.get(square);
  if (destination?.[0].promotion) {
    pendingPromotion = destination;
    promotionOptions.replaceChildren();
    for (const move of destination) {
      const choice = append(promotionOptions, 'button');
      choice.type = 'submit';
      choice.value = move.promotion;
      choice.setAttribute('aria-label', pieceNames[move.promotion]);
      if (move.promotion === 'q') choice.autofocus = true;
      const image = append(choice, 'img', 'piece');
      image.alt = '';
      image.src = artwork[position.turn() + move.promotion];
    }
    promotion.returnValue = '';
    promotion.showModal();
  } else if (destination) {
    commit(destination[0]);
  } else {
    const piece = position.get(square);
    const choose = piece?.color === position.turn() && selected !== square;
    clearSelection();
    if (choose) {
      selected = square;
      for (const move of position.moves({ square, verbose: true })) {
        const choices = targets.get(move.to) ?? [];
        choices.push(move);
        targets.set(move.to, choices);
      }
    }
    renderBoard();
  }
}

promotion.addEventListener('close', () => {
  const move = pendingPromotion.find(choice => choice.promotion === promotion.returnValue);
  pendingPromotion = null;
  if (move) commit(move);
  focusSquare(activeSquare);
});

board.addEventListener('click', event => {
  const button = event.target.closest('.square');
  if (!button) return;
  focusSquare(button.dataset.square);
  pick(activeSquare);
});

const direction = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };

board.addEventListener('keydown', event => {
  const button = event.target.closest('.square');
  if (!button) return;
  if (event.key === 'Escape' && selected) {
    clearSelection();
    renderBoard();
    event.preventDefault();
  }
  if (!Object.hasOwn(direction, event.key)) return;
  const delta = direction[event.key];
  event.preventDefault();
  const index = squares.findIndex(square => square.button === button);
  const row = Math.min(7, Math.max(0, Math.floor(index / 8) + delta[0]));
  const column = Math.min(7, Math.max(0, index % 8 + delta[1]));
  focusSquare(squareAt(row, column));
});

document.querySelector('#flip').addEventListener('click', () => {
  flipped = !flipped;
  renderBoard();
});

function reset() {
  position.reset();
  played.length = 0;
  activeSquare = 'e2';
  clearSelection();
  sync();
}

document.querySelector('#restart').addEventListener('click', () => {
  if (!played.length || outcome || window.confirm('Start a new game and clear the move history?')) reset();
});

mode.addEventListener('change', () => {
  if (played.length && !outcome && !window.confirm('Change mode and start a new game?')) {
    mode.value = gameMode;
    return;
  }
  gameMode = mode.value;
  flipped = false;
  reset();
});

undo.addEventListener('click', () => {
  let last = played.pop();
  if (!last) return;
  position.undo();
  if (gameMode === 'solo' && last.color === 'b') {
    last = played.pop();
    position.undo();
  }
  activeSquare = last.from;
  clearSelection();
  sync();
});

sync();
