const coinSound    = new Audio('sound_effects/coins.wav');
const jackpotSound = new Audio('sound_effects/jackpot.wav');
const spinSound    = new Audio('sound_effects/spin.wav');

function playSpinSound() {
  spinSound.currentTime = 0;
  spinSound.play();
}

function playCoinSound() {
  coinSound.currentTime = 0;
  coinSound.volume = 0.6;
  coinSound.play();
}

function playJackpotSound() {
  jackpotSound.currentTime = 0;
  jackpotSound.volume = 1.0;
  jackpotSound.play();
}

const REEL_STRIP = [
  '🌌',
  '🚀', '🚀',
  '👾', '👾', '👾',
  '🪐', '🪐', '🪐',
  '⭐', '⭐', '⭐', '⭐', '⭐',
  '🌙', '🌙', '🌙', '🌙', '🌙', '🌙',
];

const PAYTABLE = {
  '🌌': 55,
  '🚀': 16,
  '👾': 5,
  '🪐': 6,
  '⭐': 3,
  '🌙': 2,
};

const PAYLINES = [
  ['c10', 'c11', 'c12'],
  ['c00', 'c11', 'c22'],
  ['c20', 'c11', 'c02'],
];

let balance = 100;
const BET = 1;

function spinReel() {
  const index = Math.floor(Math.random() * REEL_STRIP.length);
  return REEL_STRIP[index];
}

function fillGrid() {
  const result = {};
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const symbol = spinReel();
      const cellId = `c${row}${col}`;
      document.getElementById(cellId).textContent = symbol;
      result[cellId] = symbol;
    }
  }
  return result;
}

function checkPaylines(result) {
  let totalWin = 0;
  const winningCells = [];

  for (const payline of PAYLINES) {
    const symbols = payline.map(id => result[id]);
    const nonWilds = symbols.filter(s => s !== '🌌');
    const isWin = nonWilds.length === 0 ||
                  nonWilds.every(s => s === nonWilds[0]);

    if (isWin) {
      const paySymbol = nonWilds.length > 0 ? nonWilds[0] : '🌌';
      totalWin += PAYTABLE[paySymbol] * BET;
      for (const cellId of payline) {
        if (!winningCells.includes(cellId)) winningCells.push(cellId);
      }
    }
  }

  return { totalWin, winningCells };
}

function checkNearMiss(result) {
  for (const payline of PAYLINES) {
    const symbols = payline.map(id => result[id]);
    const nonWilds = symbols.filter(s => s !== '🌌');

    // Exactly 2 matching symbols on a payline = near miss
    if (nonWilds.length === 2 && nonWilds[0] === nonWilds[1]) {
      return nonWilds[0];
    }
    if (nonWilds.length === 3 &&
        (nonWilds[0] === nonWilds[1] ||
         nonWilds[1] === nonWilds[2] ||
         nonWilds[0] === nonWilds[2])) {
      const counts = {};
      nonWilds.forEach(s => counts[s] = (counts[s] || 0) + 1);
      const sym = Object.keys(counts).find(k => counts[k] === 2);
      if (sym) return sym;
    }
  }
  return null;
}

function animateBalance(from, to) {
  const display = document.getElementById('balance-display');
  const duration = 600;
  const startTime = performance.now();

  function step(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = from + (to - from) * eased;
    display.textContent = `$ ${current.toFixed(2)}`;
    if (progress < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

function updateDisplay(animate = false, from = balance) {
  if (animate) {
    animateBalance(from, balance);
  } else {
    document.getElementById('balance-display').textContent =
      `$ ${balance.toFixed(2)}`;
  }
}

function showResult(totalWin, winningCells, result) {
  document.querySelectorAll('.cell').forEach(cell => {
    cell.classList.remove('winning');
  });

  const msg = document.getElementById('result-msg');
  msg.className = '';

  if (totalWin === 0) {
    // Check for near miss
    const nearMissSym = checkNearMiss(result);
    if (nearMissSym) {
      msg.textContent = `${nearMissSym} so close...`;
      msg.classList.add('lose');
    } else {
      msg.textContent = 'no luck...';
      msg.classList.add('lose');
    }
    return;
  }

  for (const cellId of winningCells) {
    document.getElementById(cellId).classList.add('winning');
  }

  if (totalWin >= 55) {
    msg.textContent = `🌌 JACKPOT! +$ ${totalWin.toFixed(2)}`;
    msg.classList.add('jackpot');
    flashJackpot();
    playJackpotSound();
  } else {
    msg.textContent = `✨ +$ ${totalWin.toFixed(2)}`;
    msg.classList.add('win');
    playCoinSound();
  }
}

function spin() {
  const btn = document.getElementById('spin-btn');
  btn.disabled = true;
  playSpinSound();

  document.getElementById('result-msg').textContent = '';
  document.querySelectorAll('.cell').forEach(c => {
    c.classList.remove('winning');
    c.classList.add('spinning');
  });

  const balanceBefore = balance;
  balance -= BET;
  updateDisplay(true, balanceBefore);

  let ticks = 0;
  const totalTicks = 12;
  const tickInterval = 50;

  const rolling = setInterval(() => {
    document.querySelectorAll('.cell').forEach(cell => {
      cell.textContent = REEL_STRIP[
        Math.floor(Math.random() * REEL_STRIP.length)
      ];
    });

    ticks++;

    if (ticks >= totalTicks) {
      clearInterval(rolling);

      document.querySelectorAll('.cell').forEach(c => {
        c.classList.remove('spinning');
      });

      const result = fillGrid();
      const { totalWin, winningCells } = checkPaylines(result);

      const balanceBeforeWin = balance;
      balance += totalWin;
      updateDisplay(true, balanceBeforeWin);
      showResult(totalWin, winningCells, result);
      btn.disabled = false;

      if (balance <= 0) {
        btn.disabled = true;
        document.getElementById('result-msg').textContent = '💀 GAME OVER';
        document.getElementById('result-msg').className = 'lose';
      }
    }
  }, tickInterval);
}

function flashJackpot() {
  const overlay = document.getElementById('jackpot-overlay');
  let flashes = 0;
  const totalFlashes = 6;

  const interval = setInterval(() => {
    overlay.classList.toggle('flash');
    flashes++;
    if (flashes >= totalFlashes) {
      clearInterval(interval);
      overlay.classList.remove('flash');
    }
  }, 150);
}

document.getElementById('spin-btn').addEventListener('click', spin);
updateDisplay();