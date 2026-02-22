const ROWS = 20;
const COLS = 20;
const GRID_SIZE = ROWS * COLS;

const gridEl = document.getElementById("grid");
const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");
const overlayEl = document.getElementById("overlay");
const messageEl = document.getElementById("message");
const restartBtn = document.getElementById("restart");
const levelUpEl = document.getElementById("levelUp");

let cells = [];
let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = null;
let score = 0;
let highScore = 0;
let intervalId = null;
let speed = 200; // ms per tick
let paused = false;
let running = false;

function flashScore() {
  scoreEl.classList.remove("score-bump");
  // force reflow to restart animation
  void scoreEl.offsetWidth;
  scoreEl.classList.add("score-bump");
}

function showLevelUp() {
  if (!levelUpEl) return;
  levelUpEl.classList.remove("show");
  void levelUpEl.offsetWidth;
  levelUpEl.classList.add("show");
}

function createGrid() {
  gridEl.style.setProperty("--rows", ROWS);
  gridEl.style.setProperty("--cols", COLS);
  for (let i = 0; i < GRID_SIZE; i++) {
    const cell = document.createElement("div");
    cell.classList.add("cell");
    gridEl.appendChild(cell);
    cells.push(cell);
  }
}

function posToIndex(pos) {
  return pos.y * COLS + pos.x;
}

function equalPos(a, b) {
  return a.x === b.x && a.y === b.y;
}

function getRandomPosition() {
  return {
    x: Math.floor(Math.random() * COLS),
    y: Math.floor(Math.random() * ROWS),
  };
}

function spawnFood() {
  let tries = 0;
  do {
    food = getRandomPosition();
    tries++;
    // avoid infinite loop; on near-full board this is acceptable fallback
    if (tries > 1000) break;
  } while (snake.some((s) => equalPos(s, food)));
  if (food) {
    cells[posToIndex(food)].classList.add("food");
  }
}

function initGame() {
  // clear previous
  cells.forEach((c) => {
    c.className = "cell";
  });
  snake = [
    { x: 9, y: 10 },
    { x: 8, y: 10 },
    { x: 7, y: 10 },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  speed = 200;
  paused = false;
  running = true;
  overlayEl.classList.add("hidden");
  updateScore();
  // draw initial snake
  snake.forEach((seg, i) => {
    const idx = posToIndex(seg);
    cells[idx].classList.add(i === 0 ? "snake-head" : "snake-body");
  });
  spawnFood();
  startLoop();
}

function updateScore() {
  scoreEl.textContent = score;
  highScore = Math.max(highScore, score);
  highScoreEl.textContent = highScore;
  flashScore();
  try {
    localStorage.setItem("snakeHighScore", String(highScore));
  } catch (e) {}
}

function loadHighScore() {
  try {
    highScore = parseInt(localStorage.getItem("snakeHighScore")) || 0;
  } catch (e) {
    highScore = 0;
  }
  highScoreEl.textContent = highScore;
}

function gameOver() {
  running = false;
  clearInterval(intervalId);
  messageEl.textContent = "Game Over — Score: " + score;
  overlayEl.classList.remove("hidden");
}

function insideBounds(pos) {
  return pos.x >= 0 && pos.x < COLS && pos.y >= 0 && pos.y < ROWS;
}

function tick() {
  // apply nextDirection if it's not a reverse of current
  direction = nextDirection;

  const head = snake[0];
  const newHead = { x: head.x + direction.x, y: head.y + direction.y };

  // collision with walls
  if (!insideBounds(newHead)) {
    gameOver();
    return;
  }

  // collision with self
  if (snake.some((seg) => equalPos(seg, newHead))) {
    gameOver();
    return;
  }

  const ate = food && equalPos(newHead, food);

  // add new head
  snake.unshift(newHead);
  const newHeadIdx = posToIndex(newHead);
  cells[newHeadIdx].classList.add("snake-head");

  // previous head becomes body
  if (snake.length > 1) {
    const prevHead = snake[1];
    cells[posToIndex(prevHead)].classList.remove("snake-head");
    cells[posToIndex(prevHead)].classList.add("snake-body");
  }

  if (ate) {
    score++;
    // remove food class
    cells[posToIndex(food)].classList.remove("food");
    food = null;
    updateScore();
    // every 5 points increase speed
    if (score % 5 === 0) {
      changeSpeed(Math.max(50, speed - 25));
    }
    spawnFood();
  } else {
    // remove tail
    const tail = snake.pop();
    cells[posToIndex(tail)].classList.remove("snake-body");
  }
}

function changeSpeed(newSpeed) {
  speed = newSpeed;
  showLevelUp();
  if (running && !paused) {
    clearInterval(intervalId);
    startLoop();
  }
}

function startLoop() {
  clearInterval(intervalId);
  intervalId = setInterval(() => {
    if (!paused) tick();
  }, speed);
}

function togglePause() {
  paused = !paused;
  if (paused) {
    overlayEl.classList.remove("hidden");
    messageEl.textContent = "Paused";
  } else {
    overlayEl.classList.add("hidden");
    if (running) startLoop();
  }
}

function setDirection(dx, dy) {
  // prevent reversing: new direction must not be opposite of current
  if (dx === -direction.x && dy === -direction.y) return;
  nextDirection = { x: dx, y: dy };
}

// input handlers
window.addEventListener("keydown", (e) => {
  if (!running) return;
  switch (e.key) {
    case "ArrowUp":
      e.preventDefault();
      setDirection(0, -1);
      break;
    case "ArrowDown":
      e.preventDefault();
      setDirection(0, 1);
      break;
    case "ArrowLeft":
      e.preventDefault();
      setDirection(-1, 0);
      break;
    case "ArrowRight":
      e.preventDefault();
      setDirection(1, 0);
      break;
    case " ":
      e.preventDefault();
      togglePause();
      break;
  }
});

restartBtn.addEventListener("click", () => {
  // reset board and restart
  clearInterval(intervalId);
  cells.forEach((c) => (c.className = "cell"));
  spawnFood();
  initGame();
});

// initial setup
createGrid();
loadHighScore();
initGame();

// ensure food doesn't overlap snake at start
if (!food) spawnFood();
