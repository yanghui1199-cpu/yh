(function () {
  'use strict';

  const GRID_SIZE = 20;
  const CELL_SIZE = 20;
  const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;

  const HIGH_SCORE_KEY = 'snake8bit_highscore';
  const APPLE_POINTS = 10;
  const BONUS_POINTS = 30;
  const APPLES_PER_LEVEL = 5;
  const MAX_LEVEL = 9;
  const BONUS_EVERY_N_APPLES = 4;
  const BONUS_DURATION_MS = 7000;

  // Smooth tick intervals (ms per grid step) from LV 1 to LV 9
  const LEVEL_TICK_MS = [150, 138, 126, 115, 104, 94, 85, 77, 70];

  const STATES = Object.freeze({
    TITLE: 'TITLE',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    GAME_OVER: 'GAME_OVER',
  });

  const DIRECTIONS = Object.freeze({
    up: Object.freeze({ x: 0, y: -1, name: 'up' }),
    down: Object.freeze({ x: 0, y: 1, name: 'down' }),
    left: Object.freeze({ x: -1, y: 0, name: 'left' }),
    right: Object.freeze({ x: 1, y: 0, name: 'right' }),
  });

  const PALETTE = Object.freeze({
    bgDark: '#0b140c',
    bgLight: '#101e12',
    border: '#172b1a',
    snakeHead: '#4ade80',
    snakeBody: '#22c55e',
    snakeBodyAlt: '#34d369',
    snakeShade: '#15803d',
    snakeHighlight: '#bbf7d0',
    eyeWhite: '#f0fdf4',
    eyePupil: '#052e16',
    appleMain: '#ff3b5c',
    appleShade: '#be123c',
    appleHighlight: '#fecdd3',
    appleStem: '#a16207',
    appleLeaf: '#4ade80',
    bonusMain: '#facc15',
    bonusShade: '#ca8a04',
    bonusHighlight: '#fef9c3',
    bonusSparkle: '#ffffff',
  });

  // DOM references
  let canvas = null;
  let ctx = null;
  let elScore = null;
  let elHighScore = null;
  let elLevel = null;
  let elStatus = null;
  let elOverlay = null;
  let elOverlayTitle = null;
  let elOverlaySubtitle = null;
  let btnStart = null;
  let btnPause = null;
  let btnMute = null;

  // Game state
  let state = STATES.TITLE;
  let snake = [];
  let direction = DIRECTIONS.right;
  let inputQueue = [];
  let apple = null;
  let bonus = null; // { x, y, remainingMs, totalMs }
  let score = 0;
  let highScore = 0;
  let level = 1;
  let applesEaten = 0;
  let isNewHighScore = false;
  let isBoardCleared = false;
  let fallbackMuted = false;

  // Timing & visual effects
  let animFrameId = null;
  let lastTimestamp = 0;
  let accumulatorMs = 0;
  let animClockMs = 0;
  let flashEffect = null; // { color, alpha, remainingMs, totalMs }
  let shakeRemainingMs = 0;
  let floatingTexts = []; // { text, x, y, color, elapsedMs, durationMs }

  function padNumber(value, width) {
    return String(Math.max(0, Math.floor(value))).padStart(width, '0');
  }

  function loadHighScore() {
    try {
      const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
      const parsed = parseInt(raw, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch (_err) {
      return 0;
    }
  }

  function saveHighScore(value) {
    try {
      window.localStorage.setItem(HIGH_SCORE_KEY, String(value));
    } catch (_err) {
      // Ignore storage quota / private mode errors
    }
  }

  function callAudio(fnName) {
    try {
      const audio = window.SnakeAudio;
      if (audio && typeof audio[fnName] === 'function') {
        return audio[fnName]();
      }
    } catch (_err) {
      // Ignore Web Audio errors
    }
    return undefined;
  }

  function isAudioMuted() {
    const result = callAudio('isMuted');
    if (typeof result === 'boolean') {
      fallbackMuted = result;
      return result;
    }
    return fallbackMuted;
  }

  function toggleAudioMute() {
    const result = callAudio('toggleMute');
    if (typeof result === 'boolean') {
      fallbackMuted = result;
    } else {
      fallbackMuted = !fallbackMuted;
    }
    syncMuteButton();
    return fallbackMuted;
  }

  function getTickMs() {
    const idx = Math.max(0, Math.min(LEVEL_TICK_MS.length - 1, level - 1));
    return LEVEL_TICK_MS[idx];
  }

  function isOpposite(dirA, dirB) {
    return dirA.x + dirB.x === 0 && dirA.y + dirB.y === 0;
  }

  function createInitialSnake() {
    return [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
  }

  function findFreeCell(excludeExtra) {
    const occupied = new Set();
    for (let i = 0; i < snake.length; i += 1) {
      occupied.add(snake[i].x + ',' + snake[i].y);
    }
    if (apple) {
      occupied.add(apple.x + ',' + apple.y);
    }
    if (bonus) {
      occupied.add(bonus.x + ',' + bonus.y);
    }
    if (excludeExtra) {
      occupied.add(excludeExtra.x + ',' + excludeExtra.y);
    }

    const free = [];
    for (let y = 0; y < GRID_SIZE; y += 1) {
      for (let x = 0; x < GRID_SIZE; x += 1) {
        if (!occupied.has(x + ',' + y)) {
          free.push({ x: x, y: y });
        }
      }
    }
    if (free.length === 0) {
      return null;
    }
    const pick = Math.floor(Math.random() * free.length);
    return free[pick];
  }

  function triggerFlash(color, alpha, durationMs) {
    flashEffect = {
      color: color,
      alpha: alpha,
      remainingMs: durationMs,
      totalMs: durationMs,
    };
  }

  function addFloatingText(text, gridX, gridY, color) {
    floatingTexts.push({
      text: text,
      x: gridX * CELL_SIZE + CELL_SIZE / 2,
      y: gridY * CELL_SIZE + 4,
      color: color,
      elapsedMs: 0,
      durationMs: 700,
    });
  }

  function syncMuteButton() {
    if (!btnMute) {
      return;
    }
    const muted = isAudioMuted();
    btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    btnMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }

  function syncHud() {
    if (elScore) {
      elScore.textContent = padNumber(score, 4);
    }
    if (elHighScore) {
      elHighScore.textContent = padNumber(highScore, 4);
    }
    if (elLevel) {
      elLevel.textContent = padNumber(level, 2);
    }
    if (elStatus) {
      if (state === STATES.TITLE) {
        elStatus.textContent = 'READY';
      } else if (state === STATES.PLAYING) {
        elStatus.textContent = 'PLAYING';
      } else if (state === STATES.PAUSED) {
        elStatus.textContent = 'PAUSED';
      } else {
        elStatus.textContent = isBoardCleared ? 'CLEAR!' : 'GAME OVER';
      }
    }
    if (btnPause) {
      btnPause.textContent = state === STATES.PAUSED ? 'RESUME' : 'PAUSE';
      btnPause.setAttribute('aria-pressed', state === STATES.PAUSED ? 'true' : 'false');
    }
  }

  function syncOverlay() {
    if (!elOverlay) {
      return;
    }
    if (state === STATES.PLAYING) {
      elOverlay.classList.add('hidden');
      return;
    }

    elOverlay.classList.remove('hidden');

    if (state === STATES.TITLE) {
      if (elOverlayTitle) {
        elOverlayTitle.textContent = '8-BIT SNAKE';
      }
      if (elOverlaySubtitle) {
        elOverlaySubtitle.textContent = 'PRESS START OR SPACE';
      }
      if (btnStart) {
        btnStart.textContent = 'START GAME';
      }
    } else if (state === STATES.PAUSED) {
      if (elOverlayTitle) {
        elOverlayTitle.textContent = 'PAUSED';
      }
      if (elOverlaySubtitle) {
        elOverlaySubtitle.textContent = 'PRESS P OR SPACE TO RESUME';
      }
      if (btnStart) {
        btnStart.textContent = 'RESUME';
      }
    } else if (state === STATES.GAME_OVER) {
      if (elOverlayTitle) {
        elOverlayTitle.textContent = isBoardCleared ? 'PERFECT CLEAR!' : 'GAME OVER';
      }
      if (elOverlaySubtitle) {
        const prefix = isNewHighScore ? 'NEW HIGH SCORE! ' : '';
        elOverlaySubtitle.textContent =
          prefix + 'SCORE ' + padNumber(score, 4) + ' - PRESS SPACE';
      }
      if (btnStart) {
        btnStart.textContent = 'PLAY AGAIN';
      }
    }
  }

  function syncAllUi() {
    syncHud();
    syncOverlay();
    syncMuteButton();
  }

  function resetBoardForTitle() {
    snake = createInitialSnake();
    direction = DIRECTIONS.right;
    inputQueue = [];
    apple = { x: 15, y: 10 };
    bonus = null;
    score = 0;
    level = 1;
    applesEaten = 0;
    isNewHighScore = false;
    isBoardCleared = false;
    accumulatorMs = 0;
    flashEffect = null;
    shakeRemainingMs = 0;
    floatingTexts = [];
    state = STATES.TITLE;
    syncAllUi();
    render();
  }

  function startNewGame() {
    snake = createInitialSnake();
    direction = DIRECTIONS.right;
    inputQueue = [];
    apple = null;
    bonus = null;
    apple = findFreeCell(null);
    score = 0;
    level = 1;
    applesEaten = 0;
    isNewHighScore = false;
    isBoardCleared = false;
    accumulatorMs = 0;
    flashEffect = null;
    shakeRemainingMs = 0;
    floatingTexts = [];
    state = STATES.PLAYING;
    callAudio('playStart');
    syncAllUi();
    render();
  }

  function startOrResume() {
    if (state === STATES.PAUSED) {
      resumeGame();
      return;
    }
    if (state === STATES.TITLE || state === STATES.GAME_OVER) {
      startNewGame();
    }
  }

  function pauseGame() {
    if (state !== STATES.PLAYING) {
      return;
    }
    state = STATES.PAUSED;
    syncAllUi();
    render();
  }

  function resumeGame() {
    if (state !== STATES.PAUSED) {
      return;
    }
    state = STATES.PLAYING;
    lastTimestamp = performance.now();
    syncAllUi();
    render();
  }

  function togglePause() {
    if (state === STATES.PLAYING) {
      pauseGame();
    } else if (state === STATES.PAUSED) {
      resumeGame();
    }
  }

  function queueDirection(dirName) {
    const nextDir = DIRECTIONS[dirName];
    if (!nextDir) {
      return false;
    }
    if (state !== STATES.PLAYING) {
      return false;
    }
    if (inputQueue.length >= 2) {
      return false;
    }
    const referenceDir =
      inputQueue.length > 0 ? inputQueue[inputQueue.length - 1] : direction;
    if (nextDir === referenceDir || isOpposite(nextDir, referenceDir)) {
      return false;
    }
    inputQueue.push(nextDir);
    return true;
  }

  function addScore(points) {
    score += points;
    if (score > highScore) {
      highScore = score;
      isNewHighScore = true;
      saveHighScore(highScore);
    }
  }

  function triggerGameOver(cleared) {
    state = STATES.GAME_OVER;
    isBoardCleared = Boolean(cleared);
    if (!cleared) {
      triggerFlash('#ff3b5c', 0.36, 260);
      shakeRemainingMs = 160;
      callAudio('playGameOver');
    } else {
      triggerFlash('#4ade80', 0.35, 300);
      callAudio('playLevelUp');
    }
    syncAllUi();
    render();
  }

  function stepGame() {
    if (state !== STATES.PLAYING) {
      return;
    }

    if (inputQueue.length > 0) {
      const nextDir = inputQueue.shift();
      if (!isOpposite(nextDir, direction)) {
        direction = nextDir;
      }
    }

    const head = snake[0];
    const nextHead = {
      x: head.x + direction.x,
      y: head.y + direction.y,
    };

    // Wall collision
    if (
      nextHead.x < 0 ||
      nextHead.x >= GRID_SIZE ||
      nextHead.y < 0 ||
      nextHead.y >= GRID_SIZE
    ) {
      triggerGameOver(false);
      return;
    }

    const eatingApple =
      apple !== null && nextHead.x === apple.x && nextHead.y === apple.y;
    const eatingBonus =
      bonus !== null && nextHead.x === bonus.x && nextHead.y === bonus.y;

    // Self collision: moving into the tail cell is valid when not growing
    const checkLength = eatingApple ? snake.length : snake.length - 1;
    for (let i = 0; i < checkLength; i += 1) {
      if (snake[i].x === nextHead.x && snake[i].y === nextHead.y) {
        triggerGameOver(false);
        return;
      }
    }

    snake.unshift(nextHead);
    if (!eatingApple) {
      snake.pop();
    }

    if (eatingApple) {
      applesEaten += 1;
      addScore(APPLE_POINTS);
      addFloatingText('+' + APPLE_POINTS, nextHead.x, nextHead.y, PALETTE.snakeHighlight);

      const newLevel = Math.min(
        MAX_LEVEL,
        1 + Math.floor(applesEaten / APPLES_PER_LEVEL)
      );
      const leveledUp = newLevel > level;
      level = newLevel;

      if (leveledUp) {
        triggerFlash('#4ade80', 0.28, 220);
        addFloatingText('LV ' + padNumber(level, 2) + '!', nextHead.x, Math.max(1, nextHead.y - 1), PALETTE.bonusMain);
        callAudio('playLevelUp');
      } else {
        triggerFlash('#4ade80', 0.16, 130);
        callAudio('playEat');
      }

      apple = null;
      apple = findFreeCell(null);
      if (!apple) {
        triggerGameOver(true);
        return;
      }

      // Spawn golden bonus berry periodically when none is active
      if (!bonus && applesEaten % BONUS_EVERY_N_APPLES === 0) {
        const bonusPos = findFreeCell(null);
        if (bonusPos) {
          bonus = {
            x: bonusPos.x,
            y: bonusPos.y,
            remainingMs: BONUS_DURATION_MS,
            totalMs: BONUS_DURATION_MS,
          };
        }
      }
    }

    if (eatingBonus) {
      bonus = null;
      addScore(BONUS_POINTS);
      triggerFlash('#facc15', 0.26, 200);
      addFloatingText('+' + BONUS_POINTS, nextHead.x, nextHead.y, PALETTE.bonusMain);
      callAudio('playBonus');
    }

    syncHud();
  }

  function updateEffects(dtMs) {
    animClockMs += dtMs;

    if (state === STATES.PLAYING && bonus) {
      bonus.remainingMs -= dtMs;
      if (bonus.remainingMs <= 0) {
        bonus = null;
      }
    }

    if (flashEffect) {
      flashEffect.remainingMs -= dtMs;
      if (flashEffect.remainingMs <= 0) {
        flashEffect = null;
      }
    }

    if (shakeRemainingMs > 0) {
      shakeRemainingMs = Math.max(0, shakeRemainingMs - dtMs);
    }

    if (floatingTexts.length > 0) {
      for (let i = floatingTexts.length - 1; i >= 0; i -= 1) {
        floatingTexts[i].elapsedMs += dtMs;
        if (floatingTexts[i].elapsedMs >= floatingTexts[i].durationMs) {
          floatingTexts.splice(i, 1);
        }
      }
    }
  }

  // ---- 8-BIT PIXEL RENDERER ----

  function drawGrid() {
    for (let y = 0; y < GRID_SIZE; y += 1) {
      for (let x = 0; x < GRID_SIZE; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.bgDark : PALETTE.bgLight;
        ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
      }
    }
    // Crisp inner CRT edge border
    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, CANVAS_SIZE - 2, CANVAS_SIZE - 2);
  }

  function drawPixelSprite(cellX, cellY, offsetY, rows, colorMap) {
    const px = 2; // 10x10 virtual pixel grid inside 20x20 cell
    const baseX = cellX * CELL_SIZE;
    const baseY = cellY * CELL_SIZE + offsetY;
    for (let r = 0; r < rows.length; r += 1) {
      const row = rows[r];
      for (let c = 0; c < row.length; c += 1) {
        const ch = row[c];
        const color = colorMap[ch];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(baseX + c * px, baseY + r * px, px, px);
        }
      }
    }
  }

  const APPLE_SPRITE = [
    '....SSG...',
    '.....SGG..',
    '..RRRRRR..',
    '.RHRRRRRD.',
    '.RHRRRRRD.',
    '.RRRRRRRD.',
    '.RRRRRRDD.',
    '..RRRRDD..',
    '...DDDD...',
    '..........',
  ];

  const APPLE_COLORS = {
    R: PALETTE.appleMain,
    D: PALETTE.appleShade,
    H: PALETTE.appleHighlight,
    S: PALETTE.appleStem,
    G: PALETTE.appleLeaf,
  };

  const BONUS_SPRITE = [
    '....GG....',
    '...GYYG...',
    '..GYHYYD..',
    '.GYHYYYYD.',
    '.GYYYYYYD.',
    '..GYYYYD..',
    '...GYYD...',
    '....DD....',
    '..........',
    '..........',
  ];

  const BONUS_COLORS = {
    Y: PALETTE.bonusMain,
    D: PALETTE.bonusShade,
    H: PALETTE.bonusHighlight,
    G: PALETTE.bonusSparkle,
  };

  function drawApple() {
    if (!apple) {
      return;
    }
    const pulseFrame = Math.floor(animClockMs / 320) % 2;
    const bobY = pulseFrame === 0 ? 0 : -2;
    drawPixelSprite(apple.x, apple.y, bobY, APPLE_SPRITE, APPLE_COLORS);
  }

  function drawBonus() {
    if (!bonus) {
      return;
    }
    // Blink rapidly when < 2s remaining
    if (bonus.remainingMs < 2000 && Math.floor(animClockMs / 100) % 2 === 0) {
      return;
    }

    const pulseFrame = Math.floor(animClockMs / 220) % 2;
    const bobY = pulseFrame === 0 ? 0 : -2;
    drawPixelSprite(bonus.x, bonus.y, bobY, BONUS_SPRITE, BONUS_COLORS);

    // Animated corner pixel sparkles
    const bx = bonus.x * CELL_SIZE;
    const by = bonus.y * CELL_SIZE;
    ctx.fillStyle = PALETTE.bonusSparkle;
    if (pulseFrame === 0) {
      ctx.fillRect(bx + 2, by + 2, 2, 2);
      ctx.fillRect(bx + 16, by + 12, 2, 2);
    } else {
      ctx.fillRect(bx + 16, by + 2, 2, 2);
      ctx.fillRect(bx + 2, by + 12, 2, 2);
    }

    // Tiny 8-bit countdown bar at the bottom of the cell
    const ratio = Math.max(0, Math.min(1, bonus.remainingMs / bonus.totalMs));
    const barWidth = Math.max(2, Math.round(16 * ratio));
    ctx.fillStyle = '#071108';
    ctx.fillRect(bx + 2, by + 17, 16, 2);
    ctx.fillStyle = ratio < 0.3 ? PALETTE.appleMain : PALETTE.bonusMain;
    ctx.fillRect(bx + 2, by + 17, barWidth, 2);
  }

  function drawSnakeConnector(segA, segB, color) {
    const dx = segB.x - segA.x;
    const dy = segB.y - segA.y;
    const ax = segA.x * CELL_SIZE;
    const ay = segA.y * CELL_SIZE;

    ctx.fillStyle = color;
    if (dx === 1) {
      ctx.fillRect(ax + CELL_SIZE - 4, ay + 4, 8, CELL_SIZE - 8);
    } else if (dx === -1) {
      ctx.fillRect(ax - 4, ay + 4, 8, CELL_SIZE - 8);
    } else if (dy === 1) {
      ctx.fillRect(ax + 4, ay + CELL_SIZE - 4, CELL_SIZE - 8, 8);
    } else if (dy === -1) {
      ctx.fillRect(ax + 4, ay - 4, CELL_SIZE - 8, 8);
    }
  }

  function drawSnakeHead(seg) {
    const x = seg.x * CELL_SIZE;
    const y = seg.y * CELL_SIZE;

    // Stepped 8-bit pixel block (rounded corners cut by 2px)
    ctx.fillStyle = PALETTE.snakeShade;
    ctx.fillRect(x + 2, y + 1, CELL_SIZE - 4, CELL_SIZE - 2);
    ctx.fillRect(x + 1, y + 2, CELL_SIZE - 2, CELL_SIZE - 4);

    ctx.fillStyle = PALETTE.snakeHead;
    ctx.fillRect(x + 3, y + 2, CELL_SIZE - 6, CELL_SIZE - 4);
    ctx.fillRect(x + 2, y + 3, CELL_SIZE - 4, CELL_SIZE - 6);

    // Top-left pixel highlight
    ctx.fillStyle = PALETTE.snakeHighlight;
    ctx.fillRect(x + 4, y + 3, 4, 2);
    ctx.fillRect(x + 3, y + 4, 2, 2);

    // Directional 8-bit eyes
    let eye1X = x + 12;
    let eye1Y = y + 4;
    let eye2X = x + 12;
    let eye2Y = y + 12;
    let pOffX = 2;
    let pOffY = 1;

    if (direction === DIRECTIONS.left) {
      eye1X = x + 4;
      eye1Y = y + 4;
      eye2X = x + 4;
      eye2Y = y + 12;
      pOffX = 0;
      pOffY = 1;
    } else if (direction === DIRECTIONS.up) {
      eye1X = x + 4;
      eye1Y = y + 4;
      eye2X = x + 12;
      eye2Y = y + 4;
      pOffX = 1;
      pOffY = 0;
    } else if (direction === DIRECTIONS.down) {
      eye1X = x + 4;
      eye1Y = y + 12;
      eye2X = x + 12;
      eye2Y = y + 12;
      pOffX = 1;
      pOffY = 2;
    }

    ctx.fillStyle = PALETTE.eyeWhite;
    ctx.fillRect(eye1X, eye1Y, 4, 4);
    ctx.fillRect(eye2X, eye2Y, 4, 4);

    ctx.fillStyle = PALETTE.eyePupil;
    ctx.fillRect(eye1X + pOffX, eye1Y + pOffY, 2, 2);
    ctx.fillRect(eye2X + pOffX, eye2Y + pOffY, 2, 2);
  }

  function drawSnakeSegment(seg, index) {
    const x = seg.x * CELL_SIZE;
    const y = seg.y * CELL_SIZE;
    const isTail = index === snake.length - 1 && snake.length > 1;
    const pad = isTail ? 4 : 2;
    const size = CELL_SIZE - pad * 2;
    const fill = index % 2 === 1 ? PALETTE.snakeBody : PALETTE.snakeBodyAlt;

    // Dark stepped outline
    ctx.fillStyle = PALETTE.snakeShade;
    ctx.fillRect(x + pad, y + pad, size, size);

    // Inner bright green fill
    ctx.fillStyle = fill;
    ctx.fillRect(x + pad + 1, y + pad + 1, size - 2, size - 2);

    // Stepped pixel highlight
    if (!isTail) {
      ctx.fillStyle = PALETTE.snakeHighlight;
      ctx.fillRect(x + pad + 2, y + pad + 2, 3, 2);
    }
  }

  function drawSnake() {
    if (snake.length === 0) {
      return;
    }

    // Draw connectors between adjacent segments for crisp stepped continuity
    for (let i = 0; i < snake.length - 1; i += 1) {
      const color = i % 2 === 0 ? PALETTE.snakeBody : PALETTE.snakeBodyAlt;
      drawSnakeConnector(snake[i], snake[i + 1], color);
    }

    // Draw body from tail to neck
    for (let i = snake.length - 1; i >= 1; i -= 1) {
      drawSnakeSegment(snake[i], i);
    }

    // Draw head on top
    drawSnakeHead(snake[0]);
  }

  function drawFloatingTexts() {
    if (floatingTexts.length === 0) {
      return;
    }
    ctx.save();
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < floatingTexts.length; i += 1) {
      const item = floatingTexts[i];
      const progress = Math.min(1, item.elapsedMs / item.durationMs);
      const alpha = 1 - progress;
      const drawX = Math.round(
        Math.max(24, Math.min(CANVAS_SIZE - 24, item.x))
      );
      const drawY = Math.round(Math.max(12, item.y - progress * 22));

      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#050a06';
      ctx.fillText(item.text, drawX + 2, drawY + 2);
      ctx.fillStyle = item.color;
      ctx.fillText(item.text, drawX, drawY);
    }
    ctx.restore();
  }

  function drawFlash() {
    if (!flashEffect) {
      return;
    }
    const ratio = Math.max(0, flashEffect.remainingMs / flashEffect.totalMs);
    ctx.save();
    ctx.globalAlpha = flashEffect.alpha * ratio;
    ctx.fillStyle = flashEffect.color;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.restore();
  }

  function render() {
    if (!ctx) {
      return;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    if (shakeRemainingMs > 0) {
      const mag = shakeRemainingMs > 80 ? 3 : 2;
      const sx = (Math.floor(animClockMs / 30) % 2 === 0 ? 1 : -1) * mag;
      const sy = (Math.floor(animClockMs / 45) % 2 === 0 ? -1 : 1) * (mag - 1);
      ctx.translate(sx, sy);
    }

    drawGrid();
    drawApple();
    drawBonus();
    drawSnake();
    drawFloatingTexts();
    drawFlash();

    ctx.restore();
  }

  function frameLoop(timestamp) {
    if (!lastTimestamp) {
      lastTimestamp = timestamp;
    }
    const rawDt = timestamp - lastTimestamp;
    lastTimestamp = timestamp;
    const dtMs = Math.max(0, Math.min(rawDt, 100));

    updateEffects(dtMs);

    if (state === STATES.PLAYING) {
      accumulatorMs += dtMs;
      const tickMs = getTickMs();
      let safetySteps = 0;
      while (accumulatorMs >= tickMs && state === STATES.PLAYING && safetySteps < 2) {
        accumulatorMs -= tickMs;
        stepGame();
        safetySteps += 1;
      }
    }

    render();
    animFrameId = window.requestAnimationFrame(frameLoop);
  }

  // ---- INPUT HANDLERS ----

  function mapKeyToDirection(e) {
    const key = e.key;
    const code = e.code;
    if (key === 'ArrowUp' || code === 'KeyW' || key === 'w' || key === 'W') {
      return 'up';
    }
    if (key === 'ArrowDown' || code === 'KeyS' || key === 's' || key === 'S') {
      return 'down';
    }
    if (key === 'ArrowLeft' || code === 'KeyA' || key === 'a' || key === 'A') {
      return 'left';
    }
    if (key === 'ArrowRight' || code === 'KeyD' || key === 'd' || key === 'D') {
      return 'right';
    }
    return null;
  }

  function handleKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }

    const isArrow =
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight';
    const isSpace = e.code === 'Space' || e.key === ' ';
    const isEnter = e.key === 'Enter';

    if (isArrow || isSpace) {
      e.preventDefault();
    }

    const dirName = mapKeyToDirection(e);
    if (dirName) {
      queueDirection(dirName);
      return;
    }

    if (isSpace || isEnter) {
      if (state === STATES.TITLE || state === STATES.GAME_OVER || state === STATES.PAUSED) {
        e.preventDefault();
        startOrResume();
      }
      return;
    }

    if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      togglePause();
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      toggleAudioMute();
    }
  }

  function bindControls() {
    window.addEventListener('keydown', handleKeyDown, { passive: false });

    if (btnStart) {
      btnStart.addEventListener('click', function () {
        btnStart.blur();
        startOrResume();
      });
    }

    if (btnPause) {
      btnPause.addEventListener('click', function () {
        btnPause.blur();
        togglePause();
      });
    }

    if (btnMute) {
      btnMute.addEventListener('click', function () {
        btnMute.blur();
        toggleAudioMute();
      });
    }

    const dpadButtons = document.querySelectorAll('[data-dir]');
    for (let i = 0; i < dpadButtons.length; i += 1) {
      const btn = dpadButtons[i];
      btn.addEventListener('click', function () {
        const dirName = btn.getAttribute('data-dir');
        btn.blur();
        if (dirName) {
          queueDirection(dirName);
        }
      });
    }
  }

  function getStateSnapshot() {
    return Object.freeze({
      state: state,
      score: score,
      highScore: highScore,
      level: level,
      applesEaten: applesEaten,
      tickMs: getTickMs(),
      muted: isAudioMuted(),
      direction: direction.name,
      queuedDirections: inputQueue.map(function (d) {
        return d.name;
      }),
      snake: snake.map(function (seg) {
        return { x: seg.x, y: seg.y };
      }),
      apple: apple ? { x: apple.x, y: apple.y } : null,
      bonus: bonus
        ? {
            x: bonus.x,
            y: bonus.y,
            remainingMs: Math.max(0, Math.round(bonus.remainingMs)),
          }
        : null,
      gridSize: GRID_SIZE,
      cellSize: CELL_SIZE,
    });
  }

  function init() {
    canvas = document.getElementById('game-canvas');
    if (canvas && typeof canvas.getContext === 'function') {
      canvas.width = CANVAS_SIZE;
      canvas.height = CANVAS_SIZE;
      ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
      }
    }

    elScore = document.getElementById('score');
    elHighScore = document.getElementById('high-score');
    elLevel = document.getElementById('level');
    elStatus = document.getElementById('status-text');
    elOverlay = document.getElementById('overlay');
    elOverlayTitle = document.getElementById('overlay-title');
    elOverlaySubtitle = document.getElementById('overlay-subtitle');
    btnStart = document.getElementById('btn-start');
    btnPause = document.getElementById('btn-pause');
    btnMute = document.getElementById('btn-mute');

    highScore = loadHighScore();
    bindControls();
    resetBoardForTitle();

    if (animFrameId === null && typeof window.requestAnimationFrame === 'function') {
      animFrameId = window.requestAnimationFrame(frameLoop);
    }
  }

  window.SnakeGame = Object.freeze({
    STATES: STATES,
    getState: getStateSnapshot,
    start: startOrResume,
    restart: startNewGame,
    pause: pauseGame,
    resume: resumeGame,
    togglePause: togglePause,
    toggleMute: toggleAudioMute,
    setDirection: queueDirection,
    step: stepGame,
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
