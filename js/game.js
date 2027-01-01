import { SUSHI_TIERS, getSushiSprite, preloadSushiPhotos } from './sushiArt.js';
import { sfx } from './audio.js';
import { initAds, requestRewardedAd, maybeShowInterstitial, notifyGameplayStart, notifyGameplayStop, notifyHappyTime } from './ads.js';

const BEST_KEY = 'omakase_drop_best_v1';
const DELIV_KEY = 'omakase_drop_delivered_v1';
const LANG_KEY = 'omakase_drop_lang_v1';
const DISC_KEY = 'omakase_drop_discovered_v1';

function loadDiscovered() {
  try {
    const raw = JSON.parse(localStorage.getItem(DISC_KEY) || '[]');
    if (Array.isArray(raw) && raw.length > 0) return new Set([...raw, 0, 1, 2, 3]);
  } catch {}
  return new Set([0, 1, 2, 3]);
}
function saveDiscovered(set) {
  try { localStorage.setItem(DISC_KEY, JSON.stringify([...set])); } catch {}
}

let lang = (() => {
  try {
    const s = localStorage.getItem(LANG_KEY);
    if (s === 'ko' || s === 'en') return s;
  } catch {}
  return (navigator.language || 'en').toLowerCase().startsWith('ko') ? 'ko' : 'en';
})();

const TEXT = {
  ko: {
    badge: '🍣 물리 초밥 머지 퍼즐',
    logoTop: '오마카세',
    logoBot: '드롭',
    sub: '초밥을 떨어뜨려 합치고, VIP 주문을 배달해 공간을 비우세요!',
    best: '🏆 최고',
    deliv: '🍽️ 배달',
    play: '🍣 영업 시작하기',
    vipTitle: 'VIP 손님 주문',
    vipDesc: '합쳐서 완성하면 자동 배달 + 공간 비움!',
    chopMsg: '그릇 속 초밥을 탭해서 쏙 집어먹으세요!',
    skChop: '젓가락',
    skShake: '흔들기',
    skWasabi: '와사비팝',
    pause: '⏸️ 일시정지',
    resume: '▶️ 계속하기',
    restart: '🔄 다시 시작',
    quit: '🚪 게임 종료 (타이틀로)',
    overTitle: '그릇이 넘쳤어요!',
    overSub: '초밥이 선 위로 가득 찼습니다.',
    overScore: '최종 점수',
    overBest: '최고 기록',
    overDeliv: 'VIP 배달 성공',
    overRank: '셰프 등급',
    overMax: '최고 단계 초밥',
    adRevive: '📺 광고 보고 위쪽 초밥 비우고 부활!',
    adReviveSub: '현재 점수 그대로 이어하기 (1판 1회)',
    home: '타이틀',
    retry: '다시 도전 🔄',
    vipToast: (name, pts) => `🍽️ ${name} 배달 완료! +${pts}`,
    vipInstant: (name, pts) => `⚡ ${name} 즉시 배달! +${pts}`,
    rankUp: (title) => `👨‍🍳 승급! ${title} (+스킬 1개!)`,
    wasabiToast: '💚 와사비 팝! 작은 초밥 정리!',
    shakeToast: '🌀 그릇 흔들기!',
    chopToast: '🥢 냠! 초밥 제거!',
    qgTitle: '좌우로 조준하고 손을 떼어 드롭!',
    qgSub: '같은 초밥을 합치세요 • VIP 주문 완성 시 공간 비움!',
    shareBtn: '📋 점수 복사해서 자랑하기',
    shareCopied: '✅ 점수가 복사되었습니다!',
    newBest: '🏆 최고 기록 갱신!!',
    newDisc: (name) => `✨ 도감 해금! ${name}`,
  },
  en: {
    badge: '🍣 PHYSICS SUSHI MERGE',
    logoTop: 'OMAKASE',
    logoBot: 'DROP',
    sub: 'Drop & merge sushi! Complete VIP orders to free space!',
    best: '🏆 BEST',
    deliv: '🍽️ DELIVERED',
    play: '🍣 PLAY NOW',
    vipTitle: 'VIP ORDER',
    vipDesc: 'Merge to deliver & free bowl space!',
    chopMsg: 'Tap any sushi in the bowl to eat & remove it!',
    skChop: 'Chopsticks',
    skShake: 'Shake Bowl',
    skWasabi: 'Wasabi Pop',
    pause: '⏸️ PAUSED',
    resume: '▶️ Resume',
    restart: '🔄 Restart',
    quit: '🚪 Quit to Title',
    overTitle: 'BOWL OVERFLOW!',
    overSub: 'Your sushi box is packed to the brim.',
    overScore: 'Final Score',
    overBest: 'Best Score',
    overDeliv: 'VIP Deliveries',
    overRank: 'Chef Rank',
    overMax: 'Highest Tier',
    adRevive: '📺 Watch Ad: Clear Top Sushi & Revive!',
    adReviveSub: 'Keep score & continue (1x per run)',
    home: 'Title',
    retry: 'Play Again 🔄',
    vipToast: (name, pts) => `🍽️ ${name} Delivered! +${pts}`,
    vipInstant: (name, pts) => `⚡ ${name} Instant Delivery! +${pts}`,
    rankUp: (title) => `👨‍🍳 PROMOTED! ${title} (+1 Skill!)`,
    wasabiToast: '💚 Wasabi Pop! Clutter cleared!',
    shakeToast: '🌀 Bowl Shake!',
    chopToast: '🥢 Nom! Sushi eaten!',
    qgTitle: 'Slide & Release to Drop!',
    qgSub: 'Merge matching sushi • VIP order frees space!',
    shareBtn: '📋 Copy & Share Score',
    shareCopied: '✅ Score copied to clipboard!',
    newBest: '🏆 NEW BEST SCORE!!',
    newDisc: (name) => `✨ DISCOVERED! ${name}`,
  },
};

const T = (k, ...a) => {
  const v = TEXT[lang][k];
  return typeof v === 'function' ? v(...a) : v;
};

const $ = (id) => document.getElementById(id);
const canvas = $('game-canvas');
const ctx = canvas.getContext('2d');

const VIP_AVATARS = ['👨‍🍳', '👩‍💼', '🧑‍🎨', '👑', '🦊'];

const CHEF_RANKS = [
  { need: 0,  ko: '🥉 견습 셰프',    en: '🥉 Apprentice' },
  { need: 2,  ko: '🥈 스시 셰프',    en: '🥈 Sushi Chef' },
  { need: 5,  ko: '🥇 수석 셰프',    en: '🥇 Head Chef' },
  { need: 9,  ko: '💎 오마카세 장인', en: '💎 Omakase Master' },
  { need: 14, ko: '👑 미슐랭 3스타', en: '👑 Michelin 3★' },
];

function getChefRankIdx(delivered) {
  let idx = 0;
  for (let i = 0; i < CHEF_RANKS.length; i++) {
    if (delivered >= CHEF_RANKS[i].need) idx = i;
  }
  return idx;
}

// Physics constants (in logical canvas pixels)
const GRAVITY = 1350;
const DANGER_Y = 86;
const DROP_Y = 42;
const SUBSTEPS = 6;

const state = {
  running: false,
  paused: false,
  W: 360,
  H: 540,
  balls: [],
  nextId: 1,

  aimX: 180,
  currentTier: 0,
  nextTier: 1,
  dropCooldown: 0,

  score: 0,
  displayScore: 0,
  best: Number(localStorage.getItem(BEST_KEY) || 0),
  totalDelivered: Number(localStorage.getItem(DELIV_KEY) || 0),
  runDelivered: 0,
  maxTierReached: 0,

  vipTier: 3, // Starts asking for Ebi Shrimp (tier 3), scales up as you deliver!
  vipReward: 600,
  vipAvatar: '👨‍🍳',
  vipInstantTimer: 0,
  chefRankIdx: 0,
  hitstop: 0,

  chopstickMode: false,
  skillChop: 1,
  skillShake: 1,
  skillWasabi: 1,
  reviveUsed: false,

  overflowTimer: 0,
  dangerBeepCd: 0,
  newBestAnnounced: false,
  hasDroppedOnce: false,
  discovered: loadDiscovered(),
  chainCount: 0,
  lastMergeTime: 0,
  fever: 0,
  feverActive: false,
  feverTimeLeft: 0,
  boardFlash: 0,
  tiltGx: 0,
  tiltEnabled: true,
  tiltListening: false,
  particles: [],
  shockwaves: [],
  rays: [], // Starburst light rays on merges
  flares: [], // Brilliant 4-point anime lens flare bursts
  flyingIcons: [], // Flying emojis/coins/sparks arcing across the screen
  flyingDeliveries: [],
};

let lastTs = 0;
let rafId = null;

// ==================== UI & LOCALIZATION ====================
function showScreen(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $(`screen-${name}`).classList.add('active');
}
function openModal(id) { $(id).classList.remove('hidden'); }
function closeModal(id) { $(id).classList.add('hidden'); }

function drawMiniSprite(canvasEl, tier) {
  const c = canvasEl.getContext('2d');
  c.clearRect(0, 0, canvasEl.width, canvasEl.height);
  const spr = getSushiSprite(tier);
  const pad = 3;
  c.drawImage(spr, pad, pad, canvasEl.width - pad * 2, canvasEl.height - pad * 2);
}

const SHORT_NAMES = {
  ko: ['오이', '유부', '계란', '새우', '연어', '참치', '장어', '연어알', '오토로', '황금'],
  en: ['Maki', 'Inari', 'Egg', 'Ebi', 'Salmon', 'Tuna', 'Unagi', 'Ikura', 'Otoro', 'Gold'],
};

function buildEvoStrips() {
  ['title-evo-strip', 'game-evo-strip'].forEach((id) => {
    const el = $(id);
    el.innerHTML = '';
    for (let t = 0; t < SUSHI_TIERS.length; t++) {
      const unlocked = id === 'title-evo-strip' ? true : state.discovered.has(t);
      const chip = document.createElement('div');
      chip.className = `evo-chip ${id === 'game-evo-strip' && t === state.vipTier ? 'is-vip' : ''} ${!unlocked ? 'is-locked' : ''}`;
      chip.dataset.tier = t;

      const mini = document.createElement('canvas');
      mini.width = id === 'title-evo-strip' ? 84 : 52;
      mini.height = id === 'title-evo-strip' ? 84 : 52;
      drawMiniSprite(mini, t);

      const meta = document.createElement('div');
      meta.className = 'evo-chip-meta';
      meta.innerHTML = `<span class="evo-num">${t + 1}</span><span class="evo-name">${SHORT_NAMES[lang][t]}</span>`;

      chip.appendChild(mini);
      chip.appendChild(meta);
      el.appendChild(chip);
    }
  });
}

function applyLang() {
  document.documentElement.lang = lang;
  const langLabel = lang === 'ko' ? '🌐 English' : '🌐 한국어';
  $('btn-lang').textContent = langLabel;
  $('btn-lang-pause').textContent = langLabel;
  $('ui-badge').textContent = T('badge');
  $('ui-logo-top').textContent = T('logoTop');
  $('ui-logo-bot').textContent = T('logoBot');
  $('ui-subtitle').textContent = T('sub');
  $('ui-best-lbl').textContent = T('best');
  $('ui-deliv-lbl').textContent = T('deliv');
  $('btn-play').textContent = T('play');
  $('vip-title').textContent = T('vipTitle');
  $('vip-desc').textContent = T('vipDesc');
  $('ui-chopstick-msg').textContent = T('chopMsg');
  $('ui-sk-chop').textContent = T('skChop');
  $('ui-sk-shake').textContent = T('skShake');
  $('ui-sk-wasabi').textContent = T('skWasabi');
  $('ui-pause-title').textContent = T('pause');
  $('btn-resume').textContent = T('resume');
  $('btn-restart-pause').textContent = T('restart');
  $('btn-home-pause').textContent = T('quit');
  $('ui-over-title').textContent = T('overTitle');
  $('ui-over-sub').textContent = T('overSub');
  $('ui-over-score-lbl').textContent = T('overScore');
  $('ui-over-best-lbl').textContent = T('overBest');
  $('ui-over-deliv-lbl').textContent = T('overDeliv');
  $('ui-over-rank-lbl').textContent = T('overRank');
  $('ui-over-max-lbl').textContent = T('overMax');
  $('ui-ad-revive').textContent = T('adRevive');
  $('ui-ad-revive-sub').textContent = T('adReviveSub');
  $('btn-home-over').textContent = T('home');
  $('btn-retry').textContent = T('retry');
  $('ui-qg-title').textContent = T('qgTitle');
  $('ui-qg-sub').textContent = T('qgSub');
  $('btn-share-score').textContent = T('shareBtn');
  buildEvoStrips();
  updateTitleStats();
}

function updateTitleStats() {
  $('title-best').textContent = state.best.toLocaleString();
  $('title-delivered').textContent = state.totalDelivered.toLocaleString();
}

function updateHud() {
  $('hud-score').textContent = Math.round(state.displayScore).toLocaleString();
  $('hud-best').textContent = Math.max(state.best, state.score).toLocaleString();
  drawMiniSprite($('next-canvas'), state.nextTier);
  drawMiniSprite($('vip-canvas'), state.vipTier);
  $('vip-avatar').textContent = state.vipAvatar;
  $('vip-reward').textContent = `+${state.vipReward}`;
  $('vip-tier-badge').textContent = `#${state.vipTier + 1}`;
  $('vip-target-name').textContent = SHORT_NAMES[lang][state.vipTier];
  const rankObj = CHEF_RANKS[state.chefRankIdx] || CHEF_RANKS[0];
  $('chef-rank-pill').textContent = lang === 'ko' ? rankObj.ko : rankObj.en;

  // Highlight current VIP target tier & discovery status in the bottom 10-tier guide
  document.querySelectorAll('#game-evo-strip .evo-chip').forEach((chip) => {
    const t = Number(chip.dataset.tier);
    chip.classList.toggle('is-vip', t === state.vipTier);
    chip.classList.toggle('is-locked', !state.discovered.has(t));
  });
  updateFeverUI();

  const setSkill = (btnId, cntId, val) => {
    $(cntId).textContent = val > 0 ? val : '📺AD';
    $(btnId).classList.toggle('empty', val <= 0);
  };
  setSkill('skill-chopstick', 'cnt-chopstick', state.skillChop);
  setSkill('skill-shake', 'cnt-shake', state.skillShake);
  setSkill('skill-wasabi', 'cnt-wasabi', state.skillWasabi);
}

function updateFeverUI() {
  const wrap = $('fever-bar-wrap');
  const fill = $('fever-fill');
  const lbl = $('fever-lbl');
  const val = $('fever-val');
  if (state.feverActive) {
    wrap.classList.add('is-active');
    lbl.textContent = '🔥 ×2 FEVER!';
    fill.style.width = `${Math.max(0, Math.min(100, (state.feverTimeLeft / 10) * 100))}%`;
    val.textContent = `${state.feverTimeLeft.toFixed(1)}s`;
  } else {
    wrap.classList.remove('is-active');
    lbl.textContent = '🔥 FEVER';
    fill.style.width = `${Math.max(0, Math.min(100, state.fever))}%`;
    val.textContent = `${Math.round(state.fever)}%`;
  }
}

function spawnFloat(text, xPx, yPx, cls = '') {
  const el = document.createElement('div');
  el.className = `float-pop ${cls}`;
  el.textContent = text;
  el.style.left = `${Math.max(18, Math.min(82, (xPx / state.W) * 100))}%`;
  el.style.top = `${Math.max(10, Math.min(85, (yPx / state.H) * 100))}%`;
  $('fx-layer').appendChild(el);
  setTimeout(() => el.remove(), 1080);
}

function triggerBowlShake(heavy = false) {
  const frame = $('bowl-frame');
  frame.classList.remove('shake', 'shake-heavy');
  void frame.offsetWidth;
  frame.classList.add(heavy ? 'shake-heavy' : 'shake');
}

function spawnSlamBanner(text) {
  const el = document.createElement('div');
  el.className = 'big-slam-banner';
  el.textContent = text;
  $('fx-layer').appendChild(el);
  setTimeout(() => el.remove(), 1080);
}

function spawnFlyingIcons(x, y, icons, count = 6, power = 1.0) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7; // upward fan!
    const sp = (160 + Math.random() * 230) * power;
    state.flyingIcons.push({
      x, y,
      vx: Math.cos(a) * sp + (Math.random() - 0.5) * 90,
      vy: Math.sin(a) * sp - 60,
      rot: (Math.random() - 0.5) * 0.5,
      vrot: (Math.random() - 0.5) * 9,
      size: 16 + Math.random() * 10,
      icon: icons[Math.floor(Math.random() * icons.length)],
      life: 0.75 + Math.random() * 0.4,
      maxLife: 1.15,
    });
  }
}

// 10 Unique Tier-Specific Signature Merge Explosions (Additive Neon Fireworks + Comet Trails + Flying Icons!)
function spawnTierExplosion(tier, x, y) {
  const def = SUSHI_TIERS[tier];

  // 1. Brilliant 4-point Anime Lens Flare at merge center (EVERY tier!)
  state.flares.push({
    x, y,
    size: def.r * (1.7 + tier * 0.15),
    color: tier >= 8 ? '#fef08a' : def.color,
    rot: Math.random() * Math.PI,
    alpha: 1.0,
  });

  // 2. Radial Light Rays (EVERY tier!)
  state.rays.push({
    x, y,
    count: Math.min(18, 6 + tier * 1),
    len: def.r * (1.8 + tier * 0.22),
    color: tier === 9 ? '#fef08a' : def.color,
    alpha: 0.95,
    rot: Math.random() * Math.PI,
  });

  // 3. Multi-layered Shockwave Rings
  state.shockwaves.push({
    x, y, r: def.r * 0.35, maxR: def.r * (2.6 + tier * 0.2),
    color: def.color, alpha: 1.0, lw: 4 + tier * 0.5,
  });
  state.shockwaves.push({
    x, y, r: def.r * 0.15, maxR: def.r * (1.7 + tier * 0.15),
    color: '#ffffff', alpha: 0.9, lw: 2.5,
  });
  if (tier >= 6) {
    state.shockwaves.push({
      x, y, r: 6, maxR: def.r * 4.2,
      color: '#fde047', alpha: 0.95, lw: 6,
    });
  }

  // 4. Tier-specific high-velocity fireworks + comet trails + flying themed icons!
  const configs = [
    { count: 18, shapes: ['comet', 'star'], colors: ['#4ade80', '#bbf7d0', '#ffffff'], power: 1.1, icons: ['🥒', '✨'] },
    { count: 24, shapes: ['comet', 'oval', 'star'], colors: ['#f59e0b', '#fde68a', '#ffffff'], power: 1.2, icons: ['🍙', '✨'] },
    { count: 30, shapes: ['comet', 'star', 'confetti'], colors: ['#fde047', '#fef9c3', '#f59e0b'], power: 1.3, icons: ['🍳', '⭐', '✨'] },
    { count: 36, shapes: ['comet', 'petal', 'star'], colors: ['#fb7185', '#fda4af', '#fff1f2', '#fde047'], power: 1.4, icons: ['🍤', '🌸', '✨'] },
    { count: 42, shapes: ['comet', 'confetti', 'star'], colors: ['#fb923c', '#ffedd5', '#f97316', '#fde047'], power: 1.5, icons: ['🍣', '🔥', '✨'] },
    { count: 48, shapes: ['comet', 'diamond', 'star'], colors: ['#ef4444', '#fca5a5', '#fde047', '#ffffff'], power: 1.65, icons: ['🍣', '💥', '⭐'] },
    { count: 54, shapes: ['comet', 'star', 'confetti'], colors: ['#f59e0b', '#ea580c', '#fde047', '#ffffff'], power: 1.75, icons: ['🔥', '✨', '⚡'] },
    { count: 62, shapes: ['comet', 'pearl', 'star'], colors: ['#fb923c', '#f97316', '#fde047', '#ffffff'], power: 1.85, icons: ['🟠', '✨', '💫', '🍣'] },
    { count: 72, shapes: ['comet', 'confetti', 'diamond', 'star'], colors: ['#f472b6', '#fbcfe8', '#fde047', '#ffffff'], power: 2.0, icons: ['💎', '✨', '🌟', '🍣'] },
    { count: 95, shapes: ['comet', 'star', 'confetti', 'pearl'], colors: ['#fde047', '#ffffff', '#fb923c', '#f472b6', '#4ade80', '#38bdf8'], power: 2.3, icons: ['👑', '🌟', '🎉', '💰', '🍣'] },
  ];

  const cfg = configs[Math.min(tier, configs.length - 1)];
  for (let i = 0; i < cfg.count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (85 + Math.random() * 260) * cfg.power;
    const sx = x + (Math.random() - 0.5) * def.r * 0.5;
    const sy = y + (Math.random() - 0.5) * def.r * 0.5;
    state.particles.push({
      x: sx, y: sy,
      px: sx, py: sy,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 95 * cfg.power,
      size: (3.2 + Math.random() * 5.2) * (tier >= 6 ? 1.2 : 1),
      color: cfg.colors[Math.floor(Math.random() * cfg.colors.length)],
      shape: cfg.shapes[Math.floor(Math.random() * cfg.shapes.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 16,
      life: 0.65 + Math.random() * 0.45,
      maxLife: 1.1,
    });
  }

  // Launch flying themed icons arcing across the bowl!
  spawnFlyingIcons(x, y, cfg.icons, Math.min(10, 3 + Math.floor(tier * 0.8)), 0.9 + tier * 0.08);

  // Punchy screen flash & bowl shake!
  if (tier >= 3) {
    triggerBowlShake(tier >= 6);
    state.boardFlash = tier >= 8 ? 0.45 : tier >= 5 ? 0.24 : 0.11;
  }

  // Physics radial impulse nudges nearby sushi to spark chain merges!
  if (tier >= 3) {
    const blastR = def.r * 3.5;
    const strength = 100 + tier * 24;
    for (const b of state.balls) {
      const dx = b.x - x;
      const dy = b.y - y;
      const d = Math.hypot(dx, dy);
      if (d > 1 && d < blastR) {
        const push = (1 - d / blastR) * strength;
        b.vx += (dx / d) * push;
        b.vy += (dy / d) * push - 38;
      }
    }
  }
}

function spawnBurst(x, y, color, count = 16, maxWave = 75) {
  state.shockwaves.push({ x, y, r: 8, maxR: maxWave, color, alpha: 0.95, lw: 4 });
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 55 + Math.random() * 190;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 50,
      size: 3 + Math.random() * 5,
      color: Math.random() < 0.3 ? '#fef08a' : color,
      shape: 'circle',
      rot: 0,
      vrot: 0,
      life: 0.5 + Math.random() * 0.35,
      maxLife: 0.85,
    });
  }
}

function rollDropTier() {
  // Drop tiers 0..3 (Kappa, Inari, Tamago, Ebi) weighted cleanly
  const r = Math.random();
  if (r < 0.34) return 0;
  if (r < 0.64) return 1;
  if (r < 0.86) return 2;
  return 3;
}

function pickNextVipOrder() {
  // Smooth onboarding: 1st VIP is always #4 Ebi (tier 3) for fast 15-sec gratification,
  // 2nd is #4~#5, then gradually scales up to #6 Tuna / #7 Unagi / #8 Ikura!
  if (state.runDelivered === 0) {
    state.vipTier = 3;
  } else if (state.runDelivered === 1) {
    state.vipTier = Math.random() < 0.5 ? 3 : 4;
  } else {
    const minT = Math.min(5, 3 + Math.floor(state.runDelivered / 3));
    const maxT = Math.min(7, minT + 2);
    state.vipTier = minT + Math.floor(Math.random() * (maxT - minT + 1));
  }
  state.vipReward = Math.round((SUSHI_TIERS[state.vipTier].pts * 3) / 50) * 50;
  state.vipAvatar = VIP_AVATARS[Math.floor(Math.random() * VIP_AVATARS.length)];
  state.vipInstantTimer = 0.55; // Check if player already has this sushi in the bowl!
}

function fulfillVipDelivery(tier, x, y, isInstant = false) {
  const def = SUSHI_TIERS[tier];
  const feverMult = state.feverActive ? 2 : 1;
  const vipBonus = state.vipReward * feverMult;
  state.score += vipBonus;
  state.runDelivered++;
  state.totalDelivered++;
  localStorage.setItem(DELIV_KEY, String(state.totalDelivered));

  state.flyingDeliveries.push({
    tier,
    x,
    y,
    tx: state.W * 0.8,
    ty: -20,
    t: 0,
  });
  spawnFlyingIcons(x, y, ['💰', '🪙', '✨', '🎉'], 10, 1.35);
  triggerBowlShake(true);
  state.boardFlash = 0.3;
  sfx.playVipDeliver();
  notifyHappyTime();
  $('vip-bar').classList.add('vip-flash');
  setTimeout(() => $('vip-bar').classList.remove('vip-flash'), 550);
  const name = lang === 'ko' ? def.ko : def.en;
  spawnFloat(isInstant ? T('vipInstant', name, vipBonus) : T('vipToast', name, vipBonus), x, y - 12, 'vip');

  // Check Chef Rank Promotion + Bonus Free Skill!
  const nextRankIdx = getChefRankIdx(state.runDelivered);
  if (nextRankIdx > state.chefRankIdx) {
    state.chefRankIdx = nextRankIdx;
    const rankTitle = lang === 'ko' ? CHEF_RANKS[nextRankIdx].ko : CHEF_RANKS[nextRankIdx].en;
    const pick = nextRankIdx % 3;
    if (pick === 1) state.skillChop++;
    else if (pick === 2) state.skillShake++;
    else state.skillWasabi++;
    spawnSlamBanner(T('rankUp', rankTitle));
    spawnFlyingIcons(state.W / 2, state.H * 0.38, ['👨‍🍳', '⭐', '🎉', '🍣'], 10, 1.3);
  }

  pickNextVipOrder();
  updateHud();
}

// ==================== GAME LIFECYCLE ====================
function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  state.W = rect.width;
  state.H = rect.height;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.aimX = Math.max(30, Math.min(state.W - 30, state.aimX));
}

function initTiltGravity() {
  if (state.tiltListening) return;
  const startListening = () => {
    if (state.tiltListening) return;
    state.tiltListening = true;
    window.addEventListener('deviceorientation', (e) => {
      if (!state.tiltEnabled || e.gamma == null) return;
      const g = e.gamma; // -90 (left) .. +90 (right)
      if (Math.abs(g) < 4) {
        state.tiltGx = 0;
      } else {
        const clamped = Math.max(-35, Math.min(35, g));
        state.tiltGx = (clamped / 35) * 540;
      }
    });
  };
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission()
        .then((res) => { if (res === 'granted') startListening(); })
        .catch(() => {});
    } else if (typeof DeviceOrientationEvent !== 'undefined') {
      startListening();
    }
  } catch {}
}

function startGame() {
  sfx.init();
  initTiltGravity();
  closeModal('modal-pause');
  closeModal('modal-gameover');
  showScreen('game');

  state.balls = [];
  state.particles = [];
  state.shockwaves = [];
  state.rays = [];
  state.flares = [];
  state.flyingIcons = [];
  state.flyingDeliveries = [];
  state.score = 0;
  state.displayScore = 0;
  state.runDelivered = 0;
  state.chefRankIdx = 0;
  state.hitstop = 0;
  state.vipInstantTimer = 0;
  state.maxTierReached = 0;
  state.overflowTimer = 0;
  state.dangerBeepCd = 0;
  state.newBestAnnounced = false;
  state.hasDroppedOnce = false;
  $('bowl-frame').classList.remove('danger-pulse');
  const qg = $('quick-guide');
  qg.classList.remove('hidden', 'fade-out');
  state.chainCount = 0;
  state.lastMergeTime = 0;
  state.fever = 0;
  state.feverActive = false;
  state.feverTimeLeft = 0;
  sfx.setFever(false);
  state.boardFlash = 0;
  $('bowl-frame').classList.remove('fever-glow');
  state.chopstickMode = false;
  $('chopstick-banner').classList.add('hidden');
  $('skill-chopstick').classList.remove('active-tool');

  state.skillChop = 1;
  state.skillShake = 1;
  state.skillWasabi = 1;
  state.reviveUsed = false;

  state.currentTier = 0;
  state.nextTier = 1;
  state.dropCooldown = 0;
  pickNextVipOrder();

  resizeCanvas();
  state.aimX = state.W / 2;
  state.running = true;
  state.paused = false;

  updateHud();
  sfx.startBgm();
  notifyGameplayStart();

  lastTs = performance.now();
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
}

function triggerGameOver() {
  state.running = false;
  cancelAnimationFrame(rafId);
  sfx.stopBgm();
  sfx.playGameOver();
  notifyGameplayStop();

  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem(BEST_KEY, String(state.best));
  }

  const maxDef = SUSHI_TIERS[state.maxTierReached];
  const rankObj = CHEF_RANKS[state.chefRankIdx] || CHEF_RANKS[0];
  $('over-score').textContent = state.score.toLocaleString();
  $('over-best').textContent = state.best.toLocaleString();
  $('over-delivered').textContent = state.runDelivered;
  $('over-rank').textContent = lang === 'ko' ? rankObj.ko : rankObj.en;
  $('over-max-tier').textContent = lang === 'ko' ? maxDef.ko : maxDef.en;
  $('btn-ad-revive').classList.toggle('hidden', state.reviveUsed);
  openModal('modal-gameover');
}

function dropCurrentSushi(clientX) {
  if (!state.running || state.paused || state.dropCooldown > 0) return;

  if (clientX !== undefined) {
    const rect = canvas.getBoundingClientRect();
    const r = SUSHI_TIERS[state.currentTier].r;
    state.aimX = Math.max(r + 4, Math.min(state.W - r - 4, clientX - rect.left));
  }

  const tier = state.currentTier;
  const r = SUSHI_TIERS[tier].r;
  const x = Math.max(r + 4, Math.min(state.W - r - 4, state.aimX));

  state.balls.push({
    id: state.nextId++,
    tier,
    r,
    x,
    y: DROP_Y,
    vx: (Math.random() - 0.5) * 18,
    vy: 20,
    angle: (Math.random() - 0.5) * 0.4,
    angVel: 0,
    age: 0,
    popScale: 1.15,
    squashX: 1,
    squashY: 1,
    merging: false,
  });

  if (!state.hasDroppedOnce) {
    state.hasDroppedOnce = true;
    const qg = $('quick-guide');
    qg.classList.add('fade-out');
    setTimeout(() => qg.classList.add('hidden'), 320);
  }

  sfx.playDrop();
  state.currentTier = state.nextTier;
  state.nextTier = rollDropTier();
  state.dropCooldown = 0.42;
  updateHud();
}

// ==================== 60FPS 2D RIGID-BODY PHYSICS & MERGE ====================
function stepPhysics(dt) {
  const subDt = dt / SUBSTEPS;
  const W = state.W;
  const H = state.H;
  const mergeQueue = [];

  for (let s = 0; s < SUBSTEPS; s++) {
    // 1. Integrate forces & boundaries (including live mobile phone tilt gravity!)
    for (const b of state.balls) {
      b.vy += GRAVITY * subDt;
      if (state.tiltEnabled && state.tiltGx !== 0) {
        b.vx += state.tiltGx * subDt;
      }
      b.x += b.vx * subDt;
      b.y += b.vy * subDt;
      b.angle += b.angVel * subDt;
      b.angVel *= 0.994;
      b.vx *= 0.9985;

      // Floor: lively rolling with realistic wheel spin & gentle bounce!
      if (b.y + b.r > H - 4) {
        b.y = H - 4 - b.r;
        if (b.vy > 180) {
          b.squashX = 1.18;
          b.squashY = 0.84;
        }
        if (Math.abs(b.vy) > 35) b.vy = -b.vy * 0.34;
        else b.vy = 0;
        b.vx *= 0.992;
        b.angVel = b.vx / Math.max(10, b.r);
      }
      // Left / Right walls: lively rebound!
      if (b.x - b.r < 4) {
        b.x = 4 + b.r;
        b.vx = Math.abs(b.vx) * 0.45;
      } else if (b.x + b.r > W - 4) {
        b.x = W - 4 - b.r;
        b.vx = -Math.abs(b.vx) * 0.45;
      }
    }

    // 2. Circle-Circle Collisions & Same-Tier Merge Detection
    const n = state.balls.length;
    for (let i = 0; i < n; i++) {
      const a = state.balls[i];
      if (a.merging) continue;
      for (let j = i + 1; j < n; j++) {
        const b = state.balls[j];
        if (b.merging) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        const minDist = a.r + b.r;

        // Subtle magnetic assist when two SAME-TIER sushi are nearly touching -> sparks juicy chains!
        const magnetDist = minDist * 1.24;
        if (a.tier === b.tier && distSq >= minDist * minDist && distSq < magnetDist * magnetDist) {
          const d = Math.sqrt(distSq) || 1;
          const pull = 280 * subDt;
          a.vx += (dx / d) * pull;
          a.vy += (dy / d) * pull;
          b.vx -= (dx / d) * pull;
          b.vy -= (dy / d) * pull;
        }

        if (distSq < minDist * minDist) {
          // Check same-tier merge (including Double Tier 9 Golden Omakase Supernova!)
          if (a.tier === b.tier) {
            a.merging = true;
            b.merging = true;
            mergeQueue.push([a, b]);
            continue;
          }

          const dist = Math.sqrt(distSq) || 0.01;
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          const massA = a.r * a.r;
          const massB = b.r * b.r;
          const totalM = massA + massB;

          a.x -= nx * overlap * (massB / totalM);
          a.y -= ny * overlap * (massB / totalM);
          b.x += nx * overlap * (massA / totalM);
          b.y += ny * overlap * (massA / totalM);

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            if (velAlongNormal < -190) {
              a.squashX = 1.14; a.squashY = 0.88;
              b.squashX = 1.14; b.squashY = 0.88;
            }
            const restitution = 0.32;
            const imp = (-(1 + restitution) * velAlongNormal) / (1 / massA + 1 / massB);
            a.vx -= (imp * nx) / massA;
            a.vy -= (imp * ny) / massA;
            b.vx += (imp * nx) / massB;
            b.vy += (imp * ny) / massB;

            // Active tangential roll & slope slide so sushi rolls lively off curved domes!
            const tx = -ny;
            const ty = nx;
            const vt = rvx * tx + rvy * ty;
            a.angVel += (vt * 0.032) / a.r;
            b.angVel -= (vt * 0.032) / b.r;
            if (Math.abs(dx) < 3 && Math.abs(dy) > 4) {
              const nudge = (a.id % 2 === 0 ? 1 : -1) * 28 * subDt;
              a.vx += nudge;
              b.vx -= nudge;
            }
          }
        }
      }
    }
  }

  // 3. Process Merges!
  if (mergeQueue.length > 0) {
    const removeIds = new Set();
    for (const [a, b] of mergeQueue) {
      removeIds.add(a.id);
      removeIds.add(b.id);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;

      // DOUBLE TIER 9 (👑 Golden Omakase + 👑 Golden Omakase) -> +10,000 Supernova Clear!
      if (a.tier === SUSHI_TIERS.length - 1) {
        const superPts = state.feverActive ? 20000 : 10000;
        state.score += superPts;
        sfx.playVipDeliver();
        notifyHappyTime();
        spawnTierExplosion(9, mx, my);
        spawnTierExplosion(9, mx, my);
        triggerBowlShake(true);
        state.boardFlash = 0.6;
        spawnSlamBanner(lang === 'ko' ? `👑 더블 오마카세 대폭발! +${superPts.toLocaleString()}` : `👑 DOUBLE OMAKASE! +${superPts.toLocaleString()}`);
        continue;
      }

      const newTier = a.tier + 1;
      const def = SUSHI_TIERS[newTier];

      if (newTier > state.maxTierReached) state.maxTierReached = newTier;

      // Sushi Discovery Unlock!
      if (!state.discovered.has(newTier)) {
        state.discovered.add(newTier);
        saveDiscovered(state.discovered);
        const chip = document.querySelector(`#game-evo-strip .evo-chip[data-tier="${newTier}"]`);
        if (chip) {
          chip.classList.remove('is-locked');
          chip.classList.add('is-new');
          setTimeout(() => chip.classList.remove('is-new'), 2200);
        }
        spawnSlamBanner(T('newDisc', lang === 'ko' ? def.ko : def.en));
      }

      // Chain Combo detection (merges within 1.4s build a chain!)
      const nowSec = performance.now() / 1000;
      if (nowSec - state.lastMergeTime <= 1.4) state.chainCount++;
      else state.chainCount = 1;
      state.lastMergeTime = nowSec;

      // Fever charge
      if (!state.feverActive) {
        state.fever = Math.min(100, state.fever + 10 + newTier * 3 + (state.chainCount - 1) * 8);
        if (state.fever >= 100) {
          state.feverActive = true;
          state.feverTimeLeft = 10.0;
          $('bowl-frame').classList.add('fever-glow');
          sfx.setFever(true);
          sfx.playVipDeliver();
          triggerBowlShake(true);
          spawnSlamBanner(lang === 'ko' ? '🔥 오마카세 피버! (10초 ×2)' : '🔥 OMAKASE FEVER! (10s ×2)');
        }
      }

      const chainMult = 1 + (state.chainCount - 1) * 0.4;
      const feverMult = state.feverActive ? 2 : 1;
      const earnedPts = Math.round((def.pts * chainMult * feverMult) / 5) * 5;
      state.score += earnedPts;

      if (!state.newBestAnnounced && state.best > 0 && state.score > state.best) {
        state.newBestAnnounced = true;
        spawnSlamBanner(T('newBest'));
        spawnFlyingIcons(state.W / 2, state.H * 0.35, ['🏆', '✨', '🎉'], 8, 1.25);
      }

      sfx.playMerge(newTier, state.chainCount);
      spawnTierExplosion(newTier, mx, my);
      updateFeverUI();

      if (newTier === 9) {
        state.hitstop = 0.065;
        spawnSlamBanner(lang === 'ko' ? '👑 황금 오마카세 탄생!!' : '👑 GOLDEN OMAKASE!!');
      } else if (state.chainCount >= 3) {
        state.hitstop = 0.05;
        spawnSlamBanner(lang === 'ko' ? `🔥 ${state.chainCount}연쇄 머지!!` : `🔥 ${state.chainCount}x CHAIN MERGE!!`);
      } else if (newTier >= 6) {
        state.hitstop = 0.045;
      }

      // SIGNATURE TWIST: Did this merge fulfill the VIP Customer Order?!
      if (newTier === state.vipTier) {
        fulfillVipDelivery(newTier, mx, my, false);
      } else {
        const label = state.chainCount >= 2 ? `🔥${state.chainCount}x +${earnedPts}` : `+${earnedPts}`;
        spawnFloat(label, mx, my - 10, state.chainCount >= 2 ? 'vip' : '');
        state.balls.push({
          id: state.nextId++,
          tier: newTier,
          r: def.r,
          x: Math.max(def.r + 4, Math.min(W - def.r - 4, mx)),
          y: Math.min(H - 4 - def.r, my),
          vx: (a.vx + b.vx) * 0.25,
          vy: -115,
          angle: 0,
          angVel: (Math.random() - 0.5) * 2,
          age: 0.4,
          popScale: 1.38,
          squashX: 1,
          squashY: 1,
          merging: false,
        });
        if (newTier >= 7) notifyHappyTime();
      }
    }
    state.balls = state.balls.filter((b) => !removeIds.has(b.id));
  }

  // 4. Age balls, spring squash back to 1, & check Overflow Danger Line
  let overflowing = false;
  for (const b of state.balls) {
    b.age += dt;
    if (b.popScale > 1) b.popScale = Math.max(1, b.popScale - dt * 2.4);
    b.squashX += (1 - (b.squashX || 1)) * Math.min(1, dt * 14);
    b.squashY += (1 - (b.squashY || 1)) * Math.min(1, dt * 14);
    if (b.age > 1.3 && b.y - b.r < DANGER_Y) {
      overflowing = true;
    }
  }

  if (overflowing) {
    state.overflowTimer += dt;
    state.dangerBeepCd -= dt;
    $('bowl-frame').classList.add('danger-pulse');
    if (state.overflowTimer > 0.25 && state.dangerBeepCd <= 0) {
      sfx.playDangerBeep();
      state.dangerBeepCd = 0.55;
    }
    if (state.overflowTimer >= 2.2) {
      $('bowl-frame').classList.remove('danger-pulse');
      triggerGameOver();
    }
  } else {
    state.overflowTimer = Math.max(0, state.overflowTimer - dt * 2);
    state.dangerBeepCd = 0;
    if (state.overflowTimer <= 0.1) $('bowl-frame').classList.remove('danger-pulse');
  }
}

// ==================== SKILLS & REWARDED ADS ====================
function showRewarded(title, onGrant) {
  const wasRun = state.running;
  requestRewardedAd({
    name: 'omakase_reward',
    title,
    onBeforeAd: () => {
      if (wasRun) state.paused = true;
      sfx.stopBgm();
    },
    onAfterAd: () => {
      if (wasRun) {
        state.paused = false;
        sfx.startBgm();
        lastTs = performance.now();
      }
    },
    onReward: () => {
      sfx.playVipDeliver();
      onGrant();
    },
    onSimFallback: (simTitle, cb) => {
      if (wasRun) { state.paused = true; sfx.stopBgm(); }
      $('ad-sim-title').textContent = simTitle;
      $('ad-bar-fill').style.width = '0%';
      openModal('modal-ad-sim');
      const st = performance.now();
      const dur = 2200;
      const tick = (now) => {
        const pct = Math.min(100, ((now - st) / dur) * 100);
        $('ad-bar-fill').style.width = `${pct}%`;
        const left = Math.ceil((dur - (now - st)) / 1000);
        $('ad-timer-text').textContent = left > 0 ? `${left}s` : '🎉';
        if (now - st < dur) requestAnimationFrame(tick);
        else {
          setTimeout(() => {
            closeModal('modal-ad-sim');
            if (wasRun) { state.paused = false; sfx.startBgm(); lastTs = performance.now(); }
            sfx.playVipDeliver();
            cb();
          }, 180);
        }
      };
      requestAnimationFrame(tick);
    },
  });
}

function useChopsticks() {
  if (!state.running || state.paused) return;
  if (state.skillChop <= 0) {
    showRewarded('🥢 Refilling Chopsticks...', () => { state.skillChop = 1; updateHud(); });
    return;
  }
  state.chopstickMode = !state.chopstickMode;
  $('chopstick-banner').classList.toggle('hidden', !state.chopstickMode);
  $('skill-chopstick').classList.toggle('active-tool', state.chopstickMode);
}

function useShakeBowl() {
  if (!state.running || state.paused) return;
  if (state.skillShake <= 0) {
    showRewarded('🌀 Refilling Shake Bowl...', () => { state.skillShake = 1; updateHud(); });
    return;
  }
  state.skillShake--;
  const frame = $('bowl-frame');
  frame.classList.remove('shake');
  void frame.offsetWidth;
  frame.classList.add('shake');
  for (const b of state.balls) {
    b.vx += (Math.random() - 0.5) * 620;
    b.vy -= 180 + Math.random() * 240;
  }
  sfx.playMerge(4);
  spawnFloat(T('shakeToast'), state.W / 2, state.H * 0.35);
  updateHud();
}

function useWasabiPop() {
  if (!state.running || state.paused) return;
  if (state.skillWasabi <= 0) {
    showRewarded('💚 Refilling Wasabi Pop...', () => { state.skillWasabi = 1; updateHud(); });
    return;
  }
  state.skillWasabi--;
  // Remove up to 4 smallest-tier clutter balls
  const sorted = [...state.balls].sort((a, b) => a.tier - b.tier);
  const victims = new Set(sorted.slice(0, 4).map((b) => b.id));
  for (const b of state.balls) {
    if (victims.has(b.id)) spawnBurst(b.x, b.y, '#4ade80', 14, 65);
  }
  state.balls = state.balls.filter((b) => !victims.has(b.id));
  sfx.playVipDeliver();
  spawnFloat(T('wasabiToast'), state.W / 2, state.H * 0.4, 'vip');
  updateHud();
}

function reviveViaAd() {
  state.reviveUsed = true;
  closeModal('modal-gameover');
  showRewarded('🔄 Clearing top sushi & reviving...', () => {
    // Clear top 35% of balls
    const sortedByY = [...state.balls].sort((a, b) => a.y - b.y);
    const removeCount = Math.max(3, Math.ceil(state.balls.length * 0.35));
    const victims = new Set(sortedByY.slice(0, removeCount).map((b) => b.id));
    for (const b of state.balls) {
      if (victims.has(b.id)) spawnBurst(b.x, b.y, '#fde047', 12, 60);
    }
    state.balls = state.balls.filter((b) => !victims.has(b.id));
    state.overflowTimer = 0;
    state.hitstop = 0;
    state.running = true;
    state.paused = false;
    $('bowl-frame').classList.remove('danger-pulse');
    sfx.startBgm();
    notifyGameplayStart();
    lastTs = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  });
}

// ==================== MAIN LOOP & RENDER ====================
function loop(ts) {
  if (!state.running) return;
  try {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (!state.paused) {
      if (state.dropCooldown > 0) state.dropCooldown -= dt;
      if (state.displayScore < state.score) {
        state.displayScore = Math.min(state.score, state.displayScore + Math.max(12, (state.score - state.displayScore) * dt * 10));
        $('hud-score').textContent = Math.round(state.displayScore).toLocaleString();
        if (state.score > state.best) $('hud-best').textContent = state.score.toLocaleString();
      }

      if (state.hitstop > 0) {
        state.hitstop -= dt;
      } else {
        stepPhysics(dt);
      }

      // Check if an existing sushi in the bowl already matches the new VIP order -> Instant Delivery!
      if (state.vipInstantTimer > 0) {
        state.vipInstantTimer -= dt;
        if (state.vipInstantTimer <= 0) {
          const idx = state.balls.findIndex((b) => b.tier === state.vipTier && !b.merging);
          if (idx !== -1) {
            const hit = state.balls[idx];
            state.balls.splice(idx, 1);
            spawnTierExplosion(hit.tier, hit.x, hit.y);
            fulfillVipDelivery(hit.tier, hit.x, hit.y, true);
          }
        }
      }

      if (state.feverActive) {
        state.feverTimeLeft -= dt;
        if (state.feverTimeLeft <= 0) {
          state.feverActive = false;
          state.fever = 0;
          sfx.setFever(false);
          $('bowl-frame').classList.remove('fever-glow');
        }
        updateFeverUI();
      }
      if (state.boardFlash > 0) state.boardFlash = Math.max(0, state.boardFlash - dt * 3.5);

      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.px = p.x;
        p.py = p.y;
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 360 * dt;
        p.vx *= 0.985;
        p.rot += p.vrot * dt;
        if (p.life <= 0) state.particles.splice(i, 1);
      }
      for (let i = state.flares.length - 1; i >= 0; i--) {
        const fl = state.flares[i];
        fl.alpha -= dt * 3.8;
        fl.size += dt * 110;
        fl.rot += dt * 2.4;
        if (fl.alpha <= 0) state.flares.splice(i, 1);
      }
      for (let i = state.flyingIcons.length - 1; i >= 0; i--) {
        const fi = state.flyingIcons[i];
        fi.life -= dt;
        fi.x += fi.vx * dt;
        fi.y += fi.vy * dt;
        fi.vy += 420 * dt;
        fi.rot += fi.vrot * dt;
        if (fi.life <= 0) state.flyingIcons.splice(i, 1);
      }
      for (let i = state.shockwaves.length - 1; i >= 0; i--) {
        const sw = state.shockwaves[i];
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 11);
        sw.alpha -= dt * 2.4;
        if (sw.alpha <= 0) state.shockwaves.splice(i, 1);
      }
      for (let i = state.rays.length - 1; i >= 0; i--) {
        const ray = state.rays[i];
        ray.alpha -= dt * 3.2;
        ray.rot += dt * 1.6;
        ray.len += dt * 80;
        if (ray.alpha <= 0) state.rays.splice(i, 1);
      }
      for (let i = state.flyingDeliveries.length - 1; i >= 0; i--) {
        const fd = state.flyingDeliveries[i];
        fd.t += dt * 2.2;
        if (fd.t >= 1) state.flyingDeliveries.splice(i, 1);
      }
    }

    draw();
  } catch (err) {
    console.error('Omakase loop error recovered:', err);
  }
  if (state.running) rafId = requestAnimationFrame(loop);
}

function draw() {
  const W = state.W;
  const H = state.H;
  ctx.clearRect(0, 0, W, H);

  // Danger overflow line + live countdown pill when overflowing
  ctx.save();
  ctx.strokeStyle = state.overflowTimer > 0.2 ? 'rgba(239, 68, 68, 0.95)' : 'rgba(255, 195, 140, 0.28)';
  ctx.lineWidth = state.overflowTimer > 0.2 ? 3.5 : 1.5;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(6, DANGER_Y);
  ctx.lineTo(W - 6, DANGER_Y);
  ctx.stroke();

  if (state.overflowTimer > 0.25) {
    const left = Math.max(0, 2.2 - state.overflowTimer).toFixed(1);
    const label = `⚠️ ${left}s`;
    const bx = W / 2 - 42;
    const by = DANGER_Y - 26;
    const bw = 84;
    const bh = 22;
    const br = 11;
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
    // Universal rounded pill path (100% safe on all iOS Safari / mobile WebViews!)
    ctx.beginPath();
    ctx.moveTo(bx + br, by);
    ctx.lineTo(bx + bw - br, by);
    ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + br);
    ctx.lineTo(bx + bw, by + bh - br);
    ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - br, by + bh);
    ctx.lineTo(bx + br, by + bh);
    ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - br);
    ctx.lineTo(bx, by + br);
    ctx.quadraticCurveTo(bx, by, bx + br, by);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, W / 2, DANGER_Y - 15);
  }
  ctx.restore();

  // Aim guide line + Animated Bamboo Chopsticks holding next sushi!
  if (!state.chopstickMode) {
    const def = SUSHI_TIERS[state.currentTier];
    const ax = Math.max(def.r + 4, Math.min(state.W - def.r - 4, state.aimX));
    const spread = state.dropCooldown > 0 ? 14 : 0;

    if (state.dropCooldown <= 0) {
      // Precision landing raycast against floor & existing sushi balls
      let landY = H - 4 - def.r;
      for (const b of state.balls) {
        const dx = Math.abs(b.x - ax);
        const sumR = b.r + def.r;
        if (dx < sumR) {
          const hitY = b.y - Math.sqrt(sumR * sumR - dx * dx);
          if (hitY > DROP_Y && hitY < landY) landY = hitY;
        }
      }

      ctx.save();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.52)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(ax, DROP_Y + def.r);
      ctx.lineTo(ax, landY);
      ctx.stroke();

      // Translucent landing preview ring + target dot
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ax, landY, def.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(ax, landY, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const spr = getSushiSprite(state.currentTier);
      ctx.drawImage(spr, ax - def.r - 4, DROP_Y - def.r - 4, (def.r + 4) * 2, (def.r + 4) * 2);
    }

    // Sleek Bamboo Chopsticks descending from top to grip the sushi
    ctx.save();
    ctx.strokeStyle = '#e6c297';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 4;
    // Left chopstick
    ctx.beginPath();
    ctx.moveTo(ax - 18 - spread * 0.5, -4);
    ctx.lineTo(ax - def.r * 0.65 - spread, DROP_Y - 2);
    ctx.stroke();
    // Right chopstick
    ctx.beginPath();
    ctx.moveTo(ax + 18 + spread * 0.5, -4);
    ctx.lineTo(ax + def.r * 0.65 + spread, DROP_Y - 2);
    ctx.stroke();
    ctx.restore();
  }

  // Rolling physics sushi balls
  const pulse = 0.55 + 0.45 * Math.sin(performance.now() * 0.008);
  for (const b of state.balls) {
    const spr = getSushiSprite(b.tier);
    const drawR = (b.r + 3) * b.popScale;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(b.squashX || 1, b.squashY || 1);

    // Pre-VIP glowing green hint aura (merge these two to fulfill VIP!)
    if (b.tier === state.vipTier - 1) {
      ctx.save();
      ctx.strokeStyle = `rgba(74, 222, 128, ${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 3;
      ctx.shadowColor = '#4ade80';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, drawR + 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(b.angle);
    if (state.chopstickMode) {
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 10;
    }
    ctx.drawImage(spr, -drawR, -drawR, drawR * 2, drawR * 2);
    ctx.restore();
  }

  // Flying VIP Deliveries zipping up to customer!
  for (const fd of state.flyingDeliveries) {
    const e = fd.t * fd.t;
    const x = fd.x + (fd.tx - fd.x) * e;
    const y = fd.y + (fd.ty - fd.y) * e;
    const spr = getSushiSprite(fd.tier);
    const r = SUSHI_TIERS[fd.tier].r * (1.2 - fd.t * 0.4);
    ctx.save();
    ctx.shadowColor = '#4ade80';
    ctx.shadowBlur = 16;
    ctx.drawImage(spr, x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  // Additive Neon Bloom Layer (Lens Flares + Starburst Rays + Comet Fireworks!)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Brilliant 4-point Anime Lens Flares
  for (const fl of state.flares) {
    ctx.save();
    ctx.translate(fl.x, fl.y);
    ctx.rotate(fl.rot);
    ctx.globalAlpha = Math.max(0, fl.alpha);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, fl.size);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, fl.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, fl.size * 0.75, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 2; k++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, fl.size * 1.15, fl.size * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Starburst light rays
  for (const ray of state.rays) {
    ctx.save();
    ctx.translate(ray.x, ray.y);
    ctx.rotate(ray.rot);
    ctx.globalAlpha = Math.max(0, ray.alpha);
    ctx.strokeStyle = ray.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < ray.count; i++) {
      const a = (i / ray.count) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      ctx.lineTo(Math.cos(a) * ray.len, Math.sin(a) * ray.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Shockwaves
  for (const sw of state.shockwaves) {
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.shadowColor = sw.color;
    ctx.shadowBlur = 16;
    ctx.lineWidth = sw.lw || 4;
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Tier-Specific Rich Particles + Neon Comet Tails!
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a;

    if (p.shape === 'comet' && p.px !== undefined) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(2, p.size * 0.85 * a);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.px - p.vx * 0.025, p.py - p.vy * 0.025);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.5, p.size * 0.45 * a), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }

    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;

    if (p.shape === 'confetti') {
      ctx.fillRect(-p.size * 1.1, -p.size * 0.55, p.size * 2.2, p.size * 1.1);
    } else if (p.shape === 'oval' || p.shape === 'petal') {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.35, p.size * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 1.4);
      ctx.lineTo(p.size * 0.95, 0);
      ctx.lineTo(0, p.size * 1.4);
      ctx.lineTo(-p.size * 0.95, 0);
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'pearl') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(-p.size * 0.3, -p.size * 0.3, p.size * 0.38, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(ang) * p.size * 1.6, Math.sin(ang) * p.size * 1.6);
        ctx.lineTo(Math.cos(ang + Math.PI / 4) * p.size * 0.48, Math.sin(ang + Math.PI / 4) * p.size * 0.48);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore(); // End additive bloom

  // Flying Themed Icons & Golden Coin Shower arcing across the bowl!
  for (const fi of state.flyingIcons) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, fi.life / fi.maxLife);
    ctx.translate(fi.x, fi.y);
    ctx.rotate(fi.rot);
    ctx.font = `${Math.round(fi.size)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fi.icon, 0, 0);
    ctx.restore();
  }

  // Impact flash overlay
  if (state.boardFlash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 248, 215, ${state.boardFlash})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// ==================== INPUTS ====================
function handleBoardPointer(clientX, clientY, isRelease) {
  if (!state.running || state.paused) return;
  const rect = canvas.getBoundingClientRect();
  const lx = clientX - rect.left;
  const ly = clientY - rect.top;

  if (state.chopstickMode) {
    if (!isRelease) return;
    // Find tapped sushi
    for (let i = state.balls.length - 1; i >= 0; i--) {
      const b = state.balls[i];
      if (Math.hypot(b.x - lx, b.y - ly) <= b.r + 10) {
        state.balls.splice(i, 1);
        state.skillChop--;
        state.chopstickMode = false;
        $('chopstick-banner').classList.add('hidden');
        $('skill-chopstick').classList.remove('active-tool');
        spawnBurst(b.x, b.y, '#fde047', 16, 65);
        sfx.playMerge(5);
        spawnFloat(T('chopToast'), b.x, b.y);
        updateHud();
        return;
      }
    }
    return;
  }

  const r = SUSHI_TIERS[state.currentTier].r;
  state.aimX = Math.max(r + 4, Math.min(state.W - r - 4, lx));
  if (isRelease) dropCurrentSushi(clientX);
}

function bindEvents() {
  const toggleLang = () => {
    lang = lang === 'ko' ? 'en' : 'ko';
    try { localStorage.setItem(LANG_KEY, lang); } catch {}
    applyLang();
    if (state.running) updateHud();
  };
  $('btn-lang').addEventListener('click', toggleLang);
  $('btn-lang-pause').addEventListener('click', toggleLang);

  $('btn-play').addEventListener('click', startGame);
  $('btn-retry').addEventListener('click', () => {
    maybeShowInterstitial({ reason: 'retry', onBeforeAd: () => sfx.stopBgm(), onAfterAd: startGame });
  });
  $('btn-restart-pause').addEventListener('click', startGame);

  $('btn-bgm').addEventListener('click', () => {
    const on = sfx.toggleBgm();
    $('btn-bgm').classList.toggle('off', !on);
  });
  $('btn-sfx').addEventListener('click', () => {
    const on = sfx.toggleSfx();
    $('btn-sfx').textContent = on ? '🔊' : '🔇';
    if (on && state.running && !state.paused) sfx.startBgm();
  });
  $('btn-pause').addEventListener('click', () => {
    if (!state.running) return;
    state.paused = true;
    sfx.stopBgm();
    notifyGameplayStop();
    openModal('modal-pause');
  });
  $('btn-resume').addEventListener('click', () => {
    state.paused = false;
    closeModal('modal-pause');
    sfx.startBgm();
    notifyGameplayStart();
    lastTs = performance.now();
  });
  $('btn-home-pause').addEventListener('click', () => {
    state.running = false;
    sfx.stopBgm();
    notifyGameplayStop();
    closeModal('modal-pause');
    updateTitleStats();
    showScreen('title');
  });
  $('btn-home-over').addEventListener('click', () => {
    closeModal('modal-gameover');
    updateTitleStats();
    showScreen('title');
  });

  $('skill-chopstick').addEventListener('click', useChopsticks);
  $('btn-cancel-chopstick').addEventListener('click', () => {
    state.chopstickMode = false;
    $('chopstick-banner').classList.add('hidden');
    $('skill-chopstick').classList.remove('active-tool');
  });
  $('skill-shake').addEventListener('click', useShakeBowl);
  $('skill-wasabi').addEventListener('click', useWasabiPop);
  $('btn-ad-revive').addEventListener('click', reviveViaAd);
  $('btn-share-score').addEventListener('click', () => {
    const maxDef = SUSHI_TIERS[state.maxTierReached];
    const sushiName = lang === 'ko' ? maxDef.ko : maxDef.en;
    const shareText = lang === 'ko'
      ? `🍣 오마카세 드롭 — ${state.score.toLocaleString()}점 | 🍽️ VIP ${state.runDelivered}회 배달 | 최고 초밥: ${sushiName}`
      : `🍣 Omakase Drop — ${state.score.toLocaleString()} pts | 🍽️ VIP x${state.runDelivered} | Best Sushi: ${sushiName}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    const btn = $('btn-share-score');
    btn.textContent = T('shareCopied');
    setTimeout(() => { btn.textContent = T('shareBtn'); }, 2000);
  });

  // Smooth mouse & touch aiming + release-to-drop
  let dragging = false;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    handleBoardPointer(e.clientX, e.clientY, false);
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging && e.pointerType !== 'mouse') return;
    if (state.running && !state.paused) handleBoardPointer(e.clientX, e.clientY, false);
  });
  window.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    handleBoardPointer(e.clientX, e.clientY, true);
  });
  window.addEventListener('pointercancel', () => { dragging = false; });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.running) {
      if (state.paused) {
        state.paused = false; closeModal('modal-pause'); sfx.startBgm(); lastTs = performance.now();
      } else {
        state.paused = true; sfx.stopBgm(); openModal('modal-pause');
      }
      return;
    }
    if (!state.running || state.paused) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') state.aimX = Math.max(24, state.aimX - 24);
    else if (e.key === 'ArrowRight' || e.key === 'd') state.aimX = Math.min(state.W - 24, state.aimX + 24);
    else if (e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); dropCurrentSushi(); }
  });

  window.addEventListener('resize', () => {
    if (state.running) resizeCanvas();
  });
}

// ==================== BOOT ====================
initAds();
buildEvoStrips();
bindEvents();
applyLang();
preloadSushiPhotos(() => {
  buildEvoStrips();
  if (state.running) updateHud();
});
