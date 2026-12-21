import { SnakeGame, DIRS } from './game.js';
import { JungleMathGame } from './microgames/mathGame.js';
import { ObjectIdentifyGame } from './microgames/objectGame.js';
import { SoundFX } from './audio.js';
import {
  MICROGAMES,
  ALPHABET_LEVELS,
  NUMBER_LEVELS,
  MATH_LEVELS,
  OBJECT_LEVELS,
  AZ_LETTERS,
} from './microgames/registry.js';

const BEST_SCORE_KEY = 'snake3d_best_score';
const SOUND_KEY = 'snake3d_sound_enabled';

const container = document.getElementById('canvas-container');
const pillLevel = document.getElementById('pill-level');
const levelDisplayEl = document.getElementById('level-display');
const pillScore = document.getElementById('pill-score');
const pillBest = document.getElementById('pill-best');
const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('best-score');
const alphabetStripEl = document.getElementById('alphabet-strip');

const mathStatusEl = document.getElementById('math-status');
const mathHeartsEl = document.getElementById('math-hearts');
const mathProgressEl = document.getElementById('math-progress');
const mathPanelEl = document.getElementById('math-panel');
const mathNumberLineEl = document.getElementById('math-number-line');
const mathEquationEl = document.getElementById('math-equation');
const mathOptionsEl = document.getElementById('math-options');

const objectPanelEl = document.getElementById('object-panel');
const objectPromptEl = document.getElementById('object-prompt');
const objectOptionsEl = document.getElementById('object-options');

const overlayStart = document.getElementById('overlay-start');
const overlayPause = document.getElementById('overlay-pause');
const overlayWin = document.getElementById('overlay-win');
const overlayGameOver = document.getElementById('overlay-gameover');
const microgameListEl = document.getElementById('microgame-list');

const winBadgeEl = document.getElementById('win-badge');
const winTitleEl = document.getElementById('win-title');
const winSubtitleEl = document.getElementById('win-subtitle');
const btnNextLevel = document.getElementById('btn-next-level');
const btnWinHome = document.getElementById('btn-win-home');

const deathReasonEl = document.getElementById('death-reason');
const finalScoreTitleEl = document.getElementById('final-score-title');
const newBestMsgEl = document.getElementById('new-best-msg');

const btnPause = document.getElementById('btn-pause');
const btnResume = document.getElementById('btn-resume');
const btnRestartPause = document.getElementById('btn-restart-pause');
const btnHomePause = document.getElementById('btn-home-pause');
const btnRestart = document.getElementById('btn-restart');
const btnRestartFirst = document.getElementById('btn-restart-first');
const btnGameOverHome = document.getElementById('btn-gameover-home');
const btnSound = document.getElementById('btn-sound');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');

let bestScore = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
bestScoreEl.textContent = String(bestScore);

let soundEnabled = localStorage.getItem(SOUND_KEY) !== 'false';
const sound = new SoundFX();
sound.setEnabled(soundEnabled);

let activeMicrogame = null; // 'alphabet' | 'numbers' | 'math' | 'classic'
let currentLevelIdx = 0;
let collectedCount = 0;

function updateSoundIcon() {
  iconSoundOn.classList.toggle('hidden', !soundEnabled);
  iconSoundOff.classList.toggle('hidden', soundEnabled);
}
updateSoundIcon();

function showOverlay(target) {
  overlayStart.classList.toggle('hidden', target !== 'start');
  overlayPause.classList.toggle('hidden', target !== 'pause');
  overlayWin.classList.toggle('hidden', target !== 'win');
  overlayGameOver.classList.toggle('hidden', target !== 'gameover');
  btnPause.classList.toggle('hidden', target !== null);
}

function getActiveLevels() {
  if (activeMicrogame === 'alphabet') return ALPHABET_LEVELS;
  if (activeMicrogame === 'az') {
    return [{ level: 1, title: 'Full Alphabet A–Z', letters: AZ_LETTERS, stepMs: 330 }];
  }
  if (activeMicrogame === 'numbers') return NUMBER_LEVELS;
  if (activeMicrogame === 'math') return MATH_LEVELS;
  if (activeMicrogame === 'objects') return OBJECT_LEVELS;
  return null;
}

function getLevelItems(lvl) {
  if (activeMicrogame === 'alphabet' || activeMicrogame === 'az') return lvl.letters;
  if (activeMicrogame === 'numbers') return lvl.numbers;
  return null;
}

function renderProgressStrip() {
  if (activeMicrogame !== 'alphabet' && activeMicrogame !== 'az' && activeMicrogame !== 'numbers') {
    alphabetStripEl.classList.add('hidden');
    return;
  }
  const levels = getActiveLevels();
  const items = getLevelItems(levels[currentLevelIdx]);
  alphabetStripEl.classList.remove('hidden');
  alphabetStripEl.innerHTML = '';

  items.forEach((item, idx) => {
    const chip = document.createElement('span');
    chip.className = 'letter-chip';
    if (idx < collectedCount) {
      chip.classList.add('done');
    }
    chip.textContent = item;
    alphabetStripEl.appendChild(chip);
  });
}

function updateHudForMode() {
  const isLeveled =
    activeMicrogame !== null &&
    activeMicrogame !== 'classic' &&
    activeMicrogame !== 'az' &&
    activeMicrogame !== 'objects';
  const isMath = activeMicrogame === 'math';
  const isObjects = activeMicrogame === 'objects';
  const isClassic = activeMicrogame === 'classic';

  pillLevel.classList.toggle('hidden', !isLeveled);
  pillBest.classList.toggle('hidden', !isClassic);
  pillScore.classList.toggle('hidden', !isClassic);
  mathStatusEl.classList.toggle('hidden', !(isMath || isObjects));
  mathPanelEl.classList.toggle('hidden', !isMath);
  objectPanelEl.classList.toggle('hidden', !isObjects);

  if (isLeveled) {
    const levels = getActiveLevels();
    levelDisplayEl.textContent = `${currentLevelIdx + 1}/${levels.length}`;
  }
  renderProgressStrip();
}

const snakeGame = new SnakeGame(container, {
  onScoreChange: (score) => {
    scoreEl.textContent = String(score);
    if (activeMicrogame === 'classic' && score > bestScore) {
      bestScore = score;
      bestScoreEl.textContent = String(bestScore);
      localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
    }
  },
  onEat: (eatenLabel) => {
    sound.playEat();
    if (
      activeMicrogame === 'alphabet' ||
      activeMicrogame === 'az' ||
      activeMicrogame === 'numbers'
    ) {
      collectedCount += 1;
      renderProgressStrip();
      if (eatenLabel) {
        sound.speakLetter(eatenLabel);
      }
    }
  },
  onWin: () => handleLevelWin(),
  onGameOver: (finalScore, reason) => handleLevelLoss(finalScore, reason),
});

function renderNumberLine(startNum, answerNum = null) {
  mathNumberLineEl.innerHTML = '';
  for (let n = 0; n <= 10; n++) {
    const node = document.createElement('span');
    node.className = 'nl-node';
    if (n === startNum) {
      node.classList.add('start');
    }
    if (answerNum !== null) {
      const low = Math.min(startNum, answerNum);
      const high = Math.max(startNum, answerNum);
      if (n > low && n < high) {
        node.classList.add('hop');
      }
      if (n === answerNum) {
        node.classList.add('answer');
      }
    }
    node.textContent = String(n);
    mathNumberLineEl.appendChild(node);
  }
}

const mathGame = new JungleMathGame(container, {
  onQuestionChange: ({ problem, questionIndex, totalQuestions, lives }) => {
    mathHeartsEl.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
    mathProgressEl.textContent = `${questionIndex + 1}/${totalQuestions}`;
    mathEquationEl.textContent = `${problem.a} ${problem.symbol} ${problem.b} = ?`;
    renderNumberLine(problem.a, null);

    mathOptionsEl.innerHTML = '';
    for (const val of problem.options) {
      const btn = document.createElement('button');
      btn.className = 'math-opt-btn';
      btn.textContent = String(val);
      btn.addEventListener('click', () => mathGame.submitAnswer(val));
      mathOptionsEl.appendChild(btn);
    }
  },
  onEggCount: (count) => {
    sound.playEat();
    sound.speakLetter(String(count));
  },
  onCorrect: (answer, problem) => {
    sound.playEat();
    sound.speakLetter(String(answer));
    mathEquationEl.textContent = `${problem.a} ${problem.symbol} ${problem.b} = ${answer}`;
    renderNumberLine(problem.a, answer);
  },
  onWrong: (lives) => {
    sound.playGameOver();
    mathHeartsEl.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
  },
  onWin: () => handleLevelWin(),
  onGameOver: (reason) => handleLevelLoss(0, reason),
});

const objectGame = new ObjectIdentifyGame(container, {
  onQuestionChange: ({ options, questionIndex, totalQuestions, lives }) => {
    mathHeartsEl.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
    mathProgressEl.textContent = `${questionIndex + 1}/${totalQuestions}`;
    objectPromptEl.textContent = 'What is this?';

    objectOptionsEl.innerHTML = '';
    for (const opt of options) {
      const btn = document.createElement('button');
      btn.className = 'math-opt-btn object-opt-btn';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => objectGame.submitAnswer(opt.id));
      objectOptionsEl.appendChild(btn);
    }
  },
  onObjectTap: () => {
    sound.playEat();
  },
  onCorrect: (item) => {
    sound.playEat();
    sound.speakLetter(item.label);
    objectPromptEl.textContent = `${item.label}!`;
  },
  onWrong: (lives) => {
    sound.playGameOver();
    mathHeartsEl.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
  },
  onWin: () => handleLevelWin(),
  onGameOver: (reason) => handleLevelLoss(0, reason),
});

function handleLevelWin() {
  sound.playLevelComplete();
  const levels = getActiveLevels();
  const lvl = levels[currentLevelIdx];
  const isFinalLevel = currentLevelIdx >= levels.length - 1;

  if (isFinalLevel) {
    const isSingleLevel = activeMicrogame === 'az' || activeMicrogame === 'objects';
    winBadgeEl.textContent = isSingleLevel ? 'Complete!' : 'All Levels Complete!';
    if (activeMicrogame === 'alphabet' || activeMicrogame === 'az') {
      winTitleEl.textContent = 'You Learned A–Z!';
    } else if (activeMicrogame === 'numbers') {
      winTitleEl.textContent = 'You Learned 1–20!';
    } else if (activeMicrogame === 'objects') {
      winTitleEl.textContent = 'Object Explorer!';
    } else {
      winTitleEl.textContent = 'Math Champion!';
    }
    if (activeMicrogame === 'az') {
      winSubtitleEl.textContent = 'Amazing job collecting all 26 letters A to Z!';
    } else if (activeMicrogame === 'objects') {
      winSubtitleEl.textContent = 'Amazing job identifying all 5 objects!';
    } else {
      winSubtitleEl.textContent = `Amazing job finishing all ${levels.length} levels!`;
    }
    btnNextLevel.textContent = isSingleLevel ? 'Play Again' : 'Play Again from Level 1';
  } else {
    winBadgeEl.textContent = `Level ${lvl.level} Complete!`;
    winTitleEl.textContent = 'Great Job!';
    winSubtitleEl.textContent = `You finished ${lvl.title}!`;
    btnNextLevel.textContent = `Start Level ${lvl.level + 1}`;
  }
  mathPanelEl.classList.add('hidden');
  objectPanelEl.classList.add('hidden');
  showOverlay('win');
}

function handleLevelLoss(finalScore, reason) {
  sound.playGameOver();
  deathReasonEl.textContent = reason;

  if (activeMicrogame === 'az') {
    finalScoreTitleEl.textContent = `Collected ${collectedCount} / 26`;
    newBestMsgEl.classList.add('hidden');
    btnRestart.textContent = 'Try Again';
    btnRestartFirst.classList.add('hidden');
  } else if (activeMicrogame === 'objects') {
    finalScoreTitleEl.textContent = '5 Everyday Objects';
    newBestMsgEl.classList.add('hidden');
    btnRestart.textContent = 'Try Again';
    btnRestartFirst.classList.add('hidden');
  } else if (activeMicrogame !== 'classic') {
    const levels = getActiveLevels();
    const lvl = levels[currentLevelIdx];
    finalScoreTitleEl.textContent = `Level ${lvl.level}: ${lvl.title}`;
    newBestMsgEl.classList.add('hidden');
    btnRestart.textContent = `Retry Level ${lvl.level}`;
    btnRestartFirst.classList.remove('hidden');
  } else {
    finalScoreTitleEl.textContent = `Score: ${finalScore}`;
    const isNewBest = finalScore > 0 && finalScore >= bestScore;
    newBestMsgEl.classList.toggle('hidden', !isNewBest);
    btnRestart.textContent = 'Play Again';
    btnRestartFirst.classList.add('hidden');
  }
  mathPanelEl.classList.add('hidden');
  objectPanelEl.classList.add('hidden');
  showOverlay('gameover');
}

function startLeveledGame(type, levelIdx) {
  activeMicrogame = type;
  currentLevelIdx = levelIdx;
  collectedCount = 0;
  const levels = getActiveLevels();
  const lvl = levels[levelIdx];
  updateHudForMode();
  showOverlay(null);

  if (type === 'math') {
    snakeGame.setActive(false);
    objectGame.setActive(false);
    mathGame.start(lvl);
  } else if (type === 'objects') {
    snakeGame.setActive(false);
    mathGame.setActive(false);
    objectGame.start(lvl);
  } else {
    mathGame.setActive(false);
    objectGame.setActive(false);
    snakeGame.start({
      baseStepMs: lvl.stepMs,
      progressiveSpeed: false,
      targets: getLevelItems(lvl),
    });
  }
}

function startClassicGame() {
  activeMicrogame = 'classic';
  mathGame.setActive(false);
  objectGame.setActive(false);
  updateHudForMode();
  showOverlay(null);
  snakeGame.start({
    baseStepMs: 155,
    progressiveSpeed: true,
    targets: null,
  });
}

function restartCurrent() {
  if (activeMicrogame === 'classic') {
    startClassicGame();
  } else if (activeMicrogame) {
    startLeveledGame(activeMicrogame, currentLevelIdx);
  }
}

function goHome() {
  activeMicrogame = null;
  pillLevel.classList.add('hidden');
  alphabetStripEl.classList.add('hidden');
  mathStatusEl.classList.add('hidden');
  mathPanelEl.classList.add('hidden');
  objectPanelEl.classList.add('hidden');
  pillScore.classList.remove('hidden');
  pillBest.classList.remove('hidden');
  mathGame.setActive(false);
  objectGame.setActive(false);
  snakeGame.setActive(true);
  snakeGame.resetToIdle();
  showOverlay('start');
}

function getCurrentEngine() {
  if (activeMicrogame === 'math') return mathGame;
  if (activeMicrogame === 'objects') return objectGame;
  return snakeGame;
}

function getCurrentEngineState() {
  return getCurrentEngine().state;
}

function togglePause() {
  const engine = getCurrentEngine();
  if (engine.state === 'playing') {
    engine.pause();
    btnRestartPause.textContent = activeMicrogame === 'classic' ? 'Restart' : 'Restart Level';
    mathPanelEl.classList.add('hidden');
    objectPanelEl.classList.add('hidden');
    showOverlay('pause');
  } else if (engine.state === 'paused') {
    showOverlay(null);
    if (activeMicrogame === 'math') mathPanelEl.classList.remove('hidden');
    if (activeMicrogame === 'objects') objectPanelEl.classList.remove('hidden');
    engine.resume();
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  sound.setEnabled(soundEnabled);
  localStorage.setItem(SOUND_KEY, String(soundEnabled));
  updateSoundIcon();
}

function renderMicrogameList() {
  microgameListEl.innerHTML = '';
  for (const mg of MICROGAMES) {
    const btn = document.createElement('button');
    btn.className = 'microgame-card';
    btn.innerHTML = `
      <div class="microgame-card-top">
        <span class="microgame-title">${mg.name}</span>
        <span class="microgame-tag">${mg.badge}</span>
      </div>
      <p class="microgame-desc">${mg.description}</p>
    `;
    btn.addEventListener('click', () => {
      if (mg.type === 'classic') {
        startClassicGame();
      } else {
        startLeveledGame(mg.type, 0);
      }
    });
    microgameListEl.appendChild(btn);
  }
}
renderMicrogameList();

btnNextLevel.addEventListener('click', () => {
  const levels = getActiveLevels();
  const isFinal = currentLevelIdx >= levels.length - 1;
  startLeveledGame(activeMicrogame, isFinal ? 0 : currentLevelIdx + 1);
});
btnWinHome.addEventListener('click', goHome);

btnRestart.addEventListener('click', restartCurrent);
btnRestartFirst.addEventListener('click', () => startLeveledGame(activeMicrogame, 0));
btnGameOverHome.addEventListener('click', goHome);

btnRestartPause.addEventListener('click', restartCurrent);
btnHomePause.addEventListener('click', goHome);
btnPause.addEventListener('click', togglePause);
btnResume.addEventListener('click', togglePause);
btnSound.addEventListener('click', toggleSound);

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  const state = getCurrentEngineState();

  if (key === 'm') {
    toggleSound();
    return;
  }

  if (e.code === 'Space' || e.code === 'Enter') {
    if ((state === 'playing' || state === 'paused') && e.code === 'Space') {
      e.preventDefault();
      togglePause();
      return;
    }
    if (state === 'won') {
      e.preventDefault();
      const levels = getActiveLevels();
      const isFinal = currentLevelIdx >= levels.length - 1;
      startLeveledGame(activeMicrogame, isFinal ? 0 : currentLevelIdx + 1);
      return;
    }
    if (state === 'gameover') {
      e.preventDefault();
      restartCurrent();
      return;
    }
  }

  if (key === 'escape' && (state === 'playing' || state === 'paused')) {
    togglePause();
    return;
  }

  if (state !== 'playing' || activeMicrogame === 'math' || activeMicrogame === 'objects') return;

  switch (key) {
    case 'arrowup':
    case 'w':
      e.preventDefault();
      snakeGame.queueDirection(DIRS.UP);
      break;
    case 'arrowdown':
    case 's':
      e.preventDefault();
      snakeGame.queueDirection(DIRS.DOWN);
      break;
    case 'arrowleft':
    case 'a':
      e.preventDefault();
      snakeGame.queueDirection(DIRS.LEFT);
      break;
    case 'arrowright':
    case 'd':
      e.preventDefault();
      snakeGame.queueDirection(DIRS.RIGHT);
      break;
  }
});
