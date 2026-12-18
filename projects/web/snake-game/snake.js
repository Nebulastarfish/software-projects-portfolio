const BOARD_SIZE = 16;
const TICK_MS = 140;
const STORAGE_KEY = "snake-best-score";

const DIRECTION_VECTORS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITES = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

function positionKey(position) {
  return `${position.x},${position.y}`;
}

function clonePosition(position) {
  return { x: position.x, y: position.y };
}

function createInitialSnake() {
  return [
    { x: 7, y: 8 },
    { x: 6, y: 8 },
    { x: 5, y: 8 },
  ];
}

function listEmptyCells(snake, boardSize = BOARD_SIZE) {
  const occupied = new Set(snake.map(positionKey));
  const cells = [];

  for (let y = 0; y < boardSize; y += 1) {
    for (let x = 0; x < boardSize; x += 1) {
      if (!occupied.has(positionKey({ x, y }))) {
        cells.push({ x, y });
      }
    }
  }

  return cells;
}

function placeFood(snake, boardSize = BOARD_SIZE, random = Math.random) {
  const emptyCells = listEmptyCells(snake, boardSize);

  if (emptyCells.length === 0) {
    return null;
  }

  const index = Math.floor(random() * emptyCells.length);
  return emptyCells[index];
}

function createGameState(random = Math.random) {
  const snake = createInitialSnake();

  return {
    boardSize: BOARD_SIZE,
    snake,
    direction: "right",
    nextDirection: "right",
    food: placeFood(snake, BOARD_SIZE, random),
    score: 0,
    gameOver: false,
    hasStarted: false,
    isPaused: false,
  };
}

function canTurn(currentDirection, requestedDirection) {
  return OPPOSITES[currentDirection] !== requestedDirection;
}

function queueDirection(state, requestedDirection) {
  if (!DIRECTION_VECTORS[requestedDirection]) {
    return state;
  }

  const activeDirection = state.hasStarted ? state.nextDirection : state.direction;
  if (!canTurn(activeDirection, requestedDirection)) {
    return state;
  }

  return {
    ...state,
    hasStarted: true,
    isPaused: false,
    nextDirection: requestedDirection,
  };
}

function stepGame(state, random = Math.random) {
  if (state.gameOver || state.isPaused || !state.hasStarted) {
    return state;
  }

  const direction = state.nextDirection;
  const vector = DIRECTION_VECTORS[direction];
  const nextHead = {
    x: state.snake[0].x + vector.x,
    y: state.snake[0].y + vector.y,
  };

  const hitWall =
    nextHead.x < 0 ||
    nextHead.y < 0 ||
    nextHead.x >= state.boardSize ||
    nextHead.y >= state.boardSize;

  if (hitWall) {
    return {
      ...state,
      direction,
      gameOver: true,
    };
  }

  const grows = Boolean(
    state.food && nextHead.x === state.food.x && nextHead.y === state.food.y
  );
  const nextSnake = [nextHead, ...state.snake.map(clonePosition)];
  if (!grows) {
    nextSnake.pop();
  }

  const hitSelf = nextSnake.slice(1).some(
    (segment) => segment.x === nextHead.x && segment.y === nextHead.y
  );

  if (hitSelf) {
    return {
      ...state,
      direction,
      gameOver: true,
    };
  }

  const nextScore = grows ? state.score + 1 : state.score;
  const nextFood = grows ? placeFood(nextSnake, state.boardSize, random) : state.food;

  return {
    ...state,
    snake: nextSnake,
    direction,
    nextDirection: direction,
    food: nextFood,
    score: nextScore,
    gameOver: nextFood === null,
  };
}

function togglePause(state) {
  if (state.gameOver || !state.hasStarted) {
    return state;
  }

  return {
    ...state,
    isPaused: !state.isPaused,
  };
}

function getStatusText(state) {
  if (state.gameOver) {
    return "Game over. Press Restart to try again.";
  }

  if (!state.hasStarted) {
    return "Press any arrow key or WASD to start.";
  }

  if (state.isPaused) {
    return "Paused. Press Space, P, or Pause to resume.";
  }

  return "Eat the food and avoid walls and your own tail.";
}

function loadBestScore() {
  try {
    return Number(window.localStorage.getItem(STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Ignore storage failures and keep the game playable.
  }
}

function createBoardCells(boardElement, boardSize) {
  const cells = [];

  for (let i = 0; i < boardSize * boardSize; i += 1) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.setAttribute("role", "gridcell");
    boardElement.appendChild(cell);
    cells.push(cell);
  }

  return cells;
}

function createGameApp() {
  const boardElement = document.querySelector("#board");
  const scoreElement = document.querySelector("#score");
  const bestScoreElement = document.querySelector("#best-score");
  const statusElement = document.querySelector("#status");
  const restartButton = document.querySelector("#restart-button");
  const pauseButton = document.querySelector("#pause-button");
  const controlButtons = [...document.querySelectorAll("[data-direction]")];

  if (
    !boardElement ||
    !scoreElement ||
    !bestScoreElement ||
    !statusElement ||
    !restartButton ||
    !pauseButton
  ) {
    return;
  }

  const boardCells = createBoardCells(boardElement, BOARD_SIZE);
  let bestScore = loadBestScore();
  let state = createGameState();

  function updateBestScore() {
    if (state.score > bestScore) {
      bestScore = state.score;
      saveBestScore(bestScore);
    }
    bestScoreElement.textContent = String(bestScore);
  }

  function render() {
    for (const cell of boardCells) {
      cell.className = "cell";
    }

    state.snake.forEach((segment, index) => {
      const cell = boardCells[segment.y * state.boardSize + segment.x];
      cell.classList.add("cell--snake");
      if (index === 0) {
        cell.classList.add("cell--head");
      }
    });

    if (state.food) {
      const foodCell = boardCells[state.food.y * state.boardSize + state.food.x];
      foodCell.classList.add("cell--food");
    }

    scoreElement.textContent = String(state.score);
    updateBestScore();
    statusElement.textContent = getStatusText(state);
    pauseButton.textContent = state.isPaused ? "Resume" : "Pause";
  }

  function restart() {
    state = createGameState();
    render();
  }

  function handleDirection(direction) {
    state = queueDirection(state, direction);
    render();
  }

  function handleKeydown(event) {
    const key = event.key.toLowerCase();
    const keyMap = {
      arrowup: "up",
      w: "up",
      arrowdown: "down",
      s: "down",
      arrowleft: "left",
      a: "left",
      arrowright: "right",
      d: "right",
    };

    if (key in keyMap) {
      event.preventDefault();
      handleDirection(keyMap[key]);
      return;
    }

    if (key === " " || key === "p") {
      event.preventDefault();
      state = togglePause(state);
      render();
    }
  }

  restartButton.addEventListener("click", restart);
  pauseButton.addEventListener("click", () => {
    state = togglePause(state);
    render();
  });

  controlButtons.forEach((button) => {
    button.addEventListener("click", () => {
      handleDirection(button.dataset.direction);
    });
  });

  document.addEventListener("keydown", handleKeydown);

  window.setInterval(() => {
    const nextState = stepGame(state);
    if (nextState !== state) {
      state = nextState;
      render();
    }
  }, TICK_MS);

  render();
}

if (typeof document !== "undefined") {
  createGameApp();
}

export {
  BOARD_SIZE,
  canTurn,
  createGameState,
  createInitialSnake,
  listEmptyCells,
  placeFood,
  queueDirection,
  stepGame,
  togglePause,
};
