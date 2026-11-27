(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const TAU = Math.PI * 2;
  const TX = 26;
  const TY = 13;
  const LIMIT = 46;
  const { chapters } = window.VaultMap;
  const art = window.VaultArt;
  const touchPointer = matchMedia('(any-pointer: coarse)');
  const portrait = matchMedia('(orientation: portrait)');
  const touchLike = () => touchPointer.matches || navigator.maxTouchPoints > 0 || W <= 760;

  const ui = {
    app: $('app'), rotate: $('rotateScreen'),
    menu: $('menu'), hud: $('hud'), upgrade: $('upgradeScreen'), floor: $('floorScreen'),
    pause: $('pauseScreen'), over: $('gameOverScreen'), guide: $('mobileGuide'), choices: $('upgradeChoices'),
    healthFill: $('healthFill'), healthText: $('healthText'), xpFill: $('xpFill'), levelText: $('levelText'),
    floorText: $('floorText'), biomeText: $('biomeText'), waveText: $('waveText'), waveDots: [...$('waveDots').children],
    shardText: $('shardText'), killText: $('killText'), dashSkill: $('dashSkill'), autoFireBtn: $('autoFireBtn'),
    mapButton: $('mapButton'), mapPanel: $('mapPanel'), minimap: $('minimap'),
    toast: $('toast'), regionBanner: $('regionBanner'), damageFlash: $('damageFlash'), mobileControls: $('mobileControls'),
    joystick: $('joystick'), joystickKnob: $('joystickKnob'), fireBtn: $('fireBtn'), dashBtn: $('dashBtn')
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const segmentDist2 = (ax, ay, bx, by, cx, cy) => {
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : clamp(((cx - ax) * dx + (cy - ay) * dy) / l2, 0, 1);
    return (cx - (ax + dx * t)) ** 2 + (cy - (ay + dy * t)) ** 2;
  };
  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };
  const project = (x, y) => ({ x: (x - y) * TX, y: (x + y) * TY });

  const BOSSES = [
    { kind: 'warden', name: '回廊守卫', en: 'THE WARDEN', hp: 900, color: '#c34f67' },
    { kind: 'broodmother', name: '孢嗣母巢', en: 'THE BROODMOTHER', hp: 1150, color: '#70d89a' },
    { kind: 'colossus', name: '霜骸巨像', en: 'FROST COLOSSUS', hp: 1450, color: '#78cfff' },
    { kind: 'herald', name: '虚空先驱', en: 'VOID HERALD', hp: 1650, color: '#b47aff' },
    { kind: 'forge', name: '熔炉主教', en: 'THE FORGE BISHOP', hp: 1850, color: '#ff7a3d' },
    { kind: 'eye', name: '虚空之眼', en: 'THE VOID EYE', hp: 2100, color: '#d18cff' }
  ];

  const currentBiome = () => chapters[(floor - 1) % chapters.length];
  const currentBoss = () => BOSSES[(floor - 1) % BOSSES.length];

  class Sound {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }
    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }
    tone(freq, duration, type = 'square', volume = 0.035, slide = 0) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + duration);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + duration);
    }
    play(name) {
      if (!this.enabled) return;
      if (name === 'shoot') this.tone(240, 0.055, 'square', 0.018, -120);
      if (name === 'hit') this.tone(110, 0.06, 'sawtooth', 0.025, -50);
      if (name === 'hurt') this.tone(90, 0.18, 'sawtooth', 0.05, -45);
      if (name === 'dash') this.tone(180, 0.13, 'triangle', 0.04, 420);
      if (name === 'xp') this.tone(620, 0.045, 'sine', 0.018, 180);
      if (name === 'level') {
        this.tone(440, 0.16, 'triangle', 0.04, 220);
        setTimeout(() => this.tone(660, 0.2, 'triangle', 0.04, 220), 90);
      }
      if (name === 'clear') {
        this.tone(330, 0.18, 'triangle', 0.04, 165);
        setTimeout(() => this.tone(495, 0.18, 'triangle', 0.04, 165), 120);
        setTimeout(() => this.tone(660, 0.3, 'triangle', 0.04, 220), 240);
      }
      if (name === 'death') this.tone(160, 0.6, 'sawtooth', 0.05, -110);
      if (name === 'select') this.tone(520, 0.08, 'square', 0.025, 160);
    }
  }
  const sound = new Sound();

  let W = 960;
  let H = 600;
  let zoom = 1;
  let state = 'menu';
  let floor = 1;
  let wave = 0;
  const TOTAL_WAVES = 2;
  let runTime = 0;
  let worldTime = 0;
  let lastTime = performance.now();
  let accumulator = 0;
  const SIM_STEP = 1 / 60;
  const MAX_FPS = 120;
  const FRAME_MS = 1000 / MAX_FPS;
  let lastFrameTime = 0;
  let spawnQueue = [];
  let waveDelay = 0;
  let pendingLevels = 0;
  let currentChoices = [];
  let choosingUpgrade = false;
  let toastTimer = 0;
  let shake = 0;
  let autoFire = true;
  let camX = 0;
  let camY = 0;
  let dashRequested = false;
  let mobileGuideSeen = false;
  let rotationBlocked = false;

  const keys = new Set();
  const mouse = { x: W / 2, y: H / 2, down: false, active: false };
  const touch = { x: 0, y: 0, fire: false };
  let joystickPointer = null;
  let firePointer = null;

  let player = createPlayer();
  let enemies = [];
  let bullets = [];
  let enemyBullets = [];
  let orbs = [];
  let particles = [];
  let floatTexts = [];
  let spawns = [];
  let layout;
  let terrain;
  let currentRoom = null;
  let seals = 0;
  let nextMapFrame = 0;
  let lastLockedHint = -10;
  let hazards = [];
  let mapEffects = [];
  let exitPortal = null;
  let bossDefeated = false;
  let bossDeathTimer = 0;

  function createPlayer() {
    return {
      x: 0, y: 0, vx: 0, vy: 0, r: 0.34, hp: 100, maxHp: 100,
      speed: 4.6, damage: 18, fireRate: 0.25, bulletSpeed: 14,
      multishot: 1, pierce: 0, crit: 0.08, pickupRadius: 2.8,
      armor: 0, healOnKill: 0, frost: 0, explode: 0, orbitBlades: 0,
      maxShield: 0, shield: 0, shieldTimer: 0,
      level: 1, xp: 0, xpNext: 24, shards: 0, kills: 0,
      fireCd: 0, dashCd: 0, dashTime: 0, dashX: 1, dashY: 0,
      invuln: 0, hitFlash: 0, fireFlash: 0, moving: false, face: 1, inSpore: false,
      recoil: 0, ghostCd: 0, ghosts: [], stepPhase: 0, dustCd: 0,
      upgrades: {}
    };
  }

  function resize() {
    const bounds = ui.app.getBoundingClientRect();
    W = Math.max(1, Math.round(bounds.width));
    H = Math.max(1, Math.round(bounds.height));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
      ctx.imageSmoothingEnabled = false;
    }
    if (touchLike() && W > H) zoom = clamp(Math.min(W / 760, H / 390), 0.76, 1.35);
    else zoom = clamp(Math.min(W / 760, H / 430), 1.25, 1.9);
    syncOrientation();
  }

  function resetClock() {
    lastTime = performance.now();
    lastFrameTime = lastTime;
    accumulator = 0;
  }

  function resetInputs() {
    keys.clear();
    mouse.down = false;
    touch.x = 0;
    touch.y = 0;
    touch.fire = false;
    dashRequested = false;
    if (joystickPointer !== null && ui.joystick.hasPointerCapture(joystickPointer)) {
      ui.joystick.releasePointerCapture(joystickPointer);
    }
    if (firePointer !== null && ui.fireBtn.hasPointerCapture(firePointer)) {
      ui.fireBtn.releasePointerCapture(firePointer);
    }
    joystickPointer = null;
    firePointer = null;
    ui.joystickKnob.style.transform = '';
    ui.fireBtn.classList.remove('pressed');
    ui.dashBtn.classList.remove('pressed');
  }

  function syncOrientation() {
    const blocked = touchLike() && portrait.matches;
    if (rotationBlocked === blocked) return;
    rotationBlocked = blocked;
    ui.rotate.hidden = !blocked;
    ui.app.inert = blocked;
    resetInputs();
    mouse.active = false;
    resetClock();
  }

  function showScreen(name) {
    [ui.menu, ui.upgrade, ui.floor, ui.pause, ui.over, ui.guide].forEach((el) => el.classList.add('hidden'));
    ui.hud.classList.toggle('hidden', name === 'menu' || name === 'over');
    const screens = { upgradeScreen: ui.upgrade, floorScreen: ui.floor, pauseScreen: ui.pause, gameOverScreen: ui.over, mobileGuide: ui.guide };
    if (screens[name]) screens[name].classList.remove('hidden');
  }

  function toast(text) {
    ui.toast.textContent = text;
    ui.toast.classList.add('show');
    toastTimer = 2;
  }

  function updateHUD() {
    ui.healthFill.style.width = `${clamp(player.hp / player.maxHp * 100, 0, 100)}%`;
    ui.healthText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    ui.xpFill.style.width = `${clamp(player.xp / player.xpNext * 100, 0, 100)}%`;
    ui.levelText.textContent = `LV. ${player.level}`;
    ui.floorText.textContent = floor;
    ui.biomeText.textContent = currentBiome().name;
    ui.biomeText.style.color = currentBiome().accent;
    ui.shardText.textContent = player.shards;
    ui.killText.textContent = player.kills;
    ui.waveText.textContent = exitPortal ? '前往下层入口' : bossDefeated ? '下层入口正在开启' : currentRoom
      ? currentRoom.type === 'boss' ? currentRoom.name : `${currentRoom.name} · 第 ${Math.max(1, wave)}/${TOTAL_WAVES} 波`
      : seals === 2 ? `前往${layout.rooms[2].name}` : `点亮战斗封印 · ${seals}/2`;
    ui.waveDots.forEach((dot, i) => {
      const fightingSeals = currentRoom?.type === 'seal';
      dot.classList.toggle('active', fightingSeals && i === Math.max(0, wave - 1));
      dot.classList.toggle('done', fightingSeals ? i < wave - 1 : i < seals);
    });
    const cd = clamp(player.dashCd / Math.max(0.1, 2.2 * (1 - (player.upgrades.dash || 0) * 0.16)), 0, 1);
    ui.dashSkill.querySelector('i').style.transform = `scaleX(${1 - cd})`;
  }

  function startGame() {
    if (rotationBlocked) return;
    sound.init();
    resetClock();
    resetInputs();
    player = createPlayer();
    floor = 1;
    runTime = 0;
    pendingLevels = 0;
    autoFire = true;
    ui.autoFireBtn.classList.add('active');
    const showGuide = touchLike() && !mobileGuideSeen;
    state = showGuide ? 'guide' : 'playing';
    showScreen(showGuide ? 'mobileGuide' : 'playing');
    setupFloor();
    if (showGuide) return;
    toast('沿栈桥深入 · 点亮两座战斗封印');
  }

  function beginFromGuide() {
    mobileGuideSeen = true;
    state = 'playing';
    showScreen('playing');
    toast('左侧移动 · 右侧射击与冲刺');
  }

  function showRegionBanner() {
    const biome = currentBiome();
    ui.regionBanner.innerHTML = `<small>REGION 0${(floor - 1) % chapters.length + 1}</small><strong>${biome.name}</strong><span>${biome.en}</span>`;
    ui.regionBanner.style.setProperty('--region-accent', biome.accent);
    ui.regionBanner.classList.remove('show');
    void ui.regionBanner.offsetWidth;
    ui.regionBanner.classList.add('show');
  }

  function setupFloor() {
    wave = 0;
    currentRoom = null;
    seals = 0;
    bossDefeated = false;
    bossDeathTimer = 0;
    exitPortal = null;
    enemies = [];
    bullets = [];
    enemyBullets = [];
    orbs = [];
    particles = [];
    floatTexts = [];
    spawns = [];
    spawnQueue = [];
    hazards = [];
    mapEffects = [];
    player.vx = 0;
    player.vy = 0;
    player.dashTime = 0;
    player.ghosts = [];
    player.inSpore = false;
    player.invuln = 1;
    lastLockedHint = -10;
    loadMap();
    showRegionBanner();
    updateHUD();
  }

  function loadMap() {
    layout = window.VaultMap.create(floor);
    terrain = art.bake(layout);
    player.x = layout.spawn.x;
    player.y = layout.spawn.y;
    const p = project(player.x, player.y);
    camX = p.x;
    camY = p.y - 26;
    nextMapFrame = 0;
  }

  function roomAt(x, y) {
    return layout.rooms.find((room) => Math.abs(x - room.cx) < room.half - 0.53 && Math.abs(y - room.cy) < room.half - 0.53);
  }

  function clampToCurrentRoom(entity, pad = 0.45) {
    if (!currentRoom) return;
    entity.x = clamp(entity.x, currentRoom.cx - currentRoom.half + pad, currentRoom.cx + currentRoom.half - pad);
    entity.y = clamp(entity.y, currentRoom.cy - currentRoom.half + pad, currentRoom.cy + currentRoom.half - pad);
  }

  function enterRoom(room) {
    currentRoom = room;
    wave = 0;
    waveDelay = 0.65;
    bullets = [];
    enemyBullets = [];
    if (room.type === 'boss') {
      const door = layout.bossGate;
      const dx = Math.sign(room.cx - door.x);
      const dy = Math.sign(room.cy - door.y);
      spawns.push({ x: room.cx + dx * 2.1, y: room.cy + dy * 2.1, type: 'boss', t: 1.1, max: 1.1 });
      toast(`${currentBoss().name}苏醒了`);
    } else {
      toast(`${room.name} · 击败两波守卫`);
    }
  }

  function clearCurrentRoom() {
    const room = currentRoom;
    room.cleared = true;
    currentRoom = null;
    seals++;
    hazards = [];
    enemyBullets = [];
    player.shards += 12;
    player.hp = Math.min(player.maxHp, player.hp + 8);
    for (let i = 0; i < 5; i++) orbs.push({ x: room.cx + rand(-1.4, 1.4), y: room.cy + rand(-1.4, 1.4), xp: 4, life: 30, phase: rand(0, TAU) });
    burst(room.cx, room.cy, currentBiome().accent, 28, 130);
    toast(seals === 2 ? `两座封印已点亮 · ${layout.rooms[2].name}已开放` : '封印已点亮 · 寻找另一座');
    sound.play('clear');
  }

  function isDoorBlocked(door) {
    return (door.room.type === 'boss' && seals < 2) || (door.room === currentRoom && !door.room.cleared);
  }

  function doorEnds(door) {
    const x = door.axis === 'x' ? door.length / 2 : 0;
    const y = door.axis === 'y' ? door.length / 2 : 0;
    return [door.x - x, door.y - y, door.x + x, door.y + y];
  }

  function segmentCrosses(ax, ay, bx, by, cx, cy, dx, dy) {
    const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy;
    const det = rx * sy - ry * sx;
    if (Math.abs(det) < 0.00001) return false;
    const t = ((cx - ax) * sy - (cy - ay) * sx) / det;
    const u = ((cx - ax) * ry - (cy - ay) * rx) / det;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  }

  function bulletHitsWall(ax, ay, bx, by) {
    if (!layout.has(bx, by)) return true;
    return layout.doors.some((door) => isDoorBlocked(door) && segmentCrosses(ax, ay, bx, by, ...doorEnds(door)));
  }

  function canStandAt(x, y, radius) {
    for (let j = Math.floor(y - radius + 0.5); j <= Math.floor(y + radius + 0.5); j++) {
      for (let i = Math.floor(x - radius + 0.5); i <= Math.floor(x + radius + 0.5); i++) {
        if (layout.has(i, j)) continue;
        const dx = x - clamp(x, i - 0.5, i + 0.5);
        const dy = y - clamp(y, j - 0.5, j + 0.5);
        if (dx * dx + dy * dy < radius * radius) return false;
      }
    }
    return !layout.doors.some((door) => isDoorBlocked(door) && segmentDist2(...doorEnds(door), x, y) < radius * radius);
  }

  function beginWave() {
    wave++;
    const count = Math.min(14, 4 + floor + wave * 2);
    spawnQueue = [];
    for (let i = 0; i < count; i++) {
      const elite = floor >= 2 && (i === count - 1 || (wave === TOTAL_WAVES && floor >= 3 && i === count - 2));
      spawnQueue.push({ t: i * 0.3, type: chooseEnemyType(), elite });
    }
    updateHUD();
  }

  function chooseEnemyType() {
    const biomeIndex = (floor - 1) % chapters.length;
    const themed = ['sporeling', 'cinder', 'iceguard', 'riftling'][biomeIndex];
    const pool = ['slime', 'wraith', themed, themed];
    if (floor >= 2) pool.push('archer', 'brute', 'spider', 'sentry', 'wisp');
    if (floor >= 3) pool.push('bomber', 'summoner', 'stalker', 'shaman');
    if (floor >= 4) pool.push('charger', 'spider', 'stalker');
    return pick(pool);
  }

  function edgePosition() {
    const room = currentRoom;
    const side = (Math.random() * 4) | 0;
    const a = rand(room.cx - room.half + 1, room.cx + room.half - 1);
    if (side === 0) return { x: a, y: room.cy - room.half + 0.8 };
    if (side === 1) return { x: room.cx + room.half - 0.8, y: a };
    if (side === 2) return { x: a, y: room.cy + room.half - 0.8 };
    return { x: room.cx - room.half + 0.8, y: a };
  }

  function spawnEnemy(type, x, y, elite = false) {
    const scale = 1 + (floor - 1) * 0.15;
    const boss = currentBoss();
    const base = {
      slime: { hp: 34, speed: 1.25, damage: 10, r: 0.38, xp: 7 },
      wraith: { hp: 27, speed: 2.0, damage: 9, r: 0.34, xp: 9 },
      archer: { hp: 42, speed: 1.1, damage: 10, r: 0.36, xp: 13 },
      brute: { hp: 115, speed: 0.95, damage: 18, r: 0.55, xp: 20 },
      spider: { hp: 24, speed: 2.35, damage: 8, r: 0.32, xp: 10 },
      bomber: { hp: 46, speed: 1.45, damage: 24, r: 0.4, xp: 15 },
      summoner: { hp: 68, speed: 1.0, damage: 9, r: 0.42, xp: 18 },
      charger: { hp: 78, speed: 1.15, damage: 16, r: 0.44, xp: 17 },
      cinder: { hp: 52, speed: 1.55, damage: 13, r: 0.36, xp: 14 },
      sporeling: { hp: 40, speed: 1.35, damage: 18, r: 0.37, xp: 13 },
      iceguard: { hp: 96, speed: 0.9, damage: 15, r: 0.48, xp: 19 },
      riftling: { hp: 38, speed: 1.75, damage: 11, r: 0.35, xp: 15 },
      stalker: { hp: 58, speed: 1.65, damage: 15, r: 0.38, xp: 17 },
      sentry: { hp: 72, speed: 0.45, damage: 11, r: 0.44, xp: 18 },
      wisp: { hp: 30, speed: 1.9, damage: 13, r: 0.3, xp: 12 },
      shaman: { hp: 84, speed: 0.95, damage: 10, r: 0.43, xp: 21 },
      boss: { hp: boss.hp, speed: 1.05, damage: 26, r: 0.9, xp: 120 }
    }[type];
    const eliteKind = elite ? pick(['berserker', 'shielded', 'frost', 'swift']) : null;
    const eliteScale = elite ? 2.35 : 1;
    const hpScale = type === 'boss' ? 1 + Math.max(0, floor / 5 - 1) * 0.18 : scale;
    const hp = base.hp * hpScale * eliteScale;
    const baseShield = type === 'iceguard' ? 35 * scale : 0;
    const spawnPoint = { x, y };
    clampToCurrentRoom(spawnPoint, base.r + 0.28);
    x = spawnPoint.x;
    y = spawnPoint.y;
    enemies.push({
      type, x, y, hp, maxHp: hp, speed: base.speed * (1 + (floor - 1) * 0.012) * (eliteKind === 'swift' ? 1.12 : 1),
      damage: base.damage * (1 + (floor - 1) * 0.08) * (elite ? 1.35 : 1), r: base.r + (elite ? 0.08 : 0), xp: base.xp * (elite ? 3 : 1),
      phase: rand(0, TAU), hitFlash: 0, slow: 0, shootCd: rand(0.8, 1.8), bladeCd: 0,
      facing: 1, attackAnim: 0, teleportFlash: 0,
      vx: 0, vy: 0, spawn: type === 'boss' ? 0.8 : 0.35,
      elite: !!elite, eliteKind, shield: Math.max(baseShield, eliteKind === 'shielded' ? 55 * scale : 0), maxShield: Math.max(baseShield, eliteKind === 'shielded' ? 55 * scale : 0),
      bossKind: type === 'boss' ? boss.kind : null, attackCd: 1.4, specialCd: 4.5,
      windup: 0, dashTime: 0, dashX: 0, dashY: 0, summonCd: 2.5, explodeTimer: 0,
      phase2: false, combo: 0, action: null, actionTime: 0
    });
  }

  function update(dt) {
    worldTime += dt;
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) ui.toast.classList.remove('show');
    }
    updateParticles(dt);
    if (state !== 'playing') return;

    runTime += dt;
    if (bossDefeated && !exitPortal) {
      bossDeathTimer -= dt;
      if (bossDeathTimer <= 0) {
        const room = layout.rooms[2];
        const door = layout.bossGate;
        exitPortal = {
          x: room.cx + Math.sign(room.cx - door.x) * 4.1,
          y: room.cy + Math.sign(room.cy - door.y) * 4.1
        };
        toast('首领已击败 · 前往下层入口');
        sound.play('clear');
      }
    }
    updatePlayer(dt);
    if (!currentRoom && !bossDefeated) {
      const room = roomAt(player.x, player.y);
      if (room && !room.cleared && (room.type !== 'boss' || seals === 2)) enterRoom(room);
    }
    if (exitPortal && dist2(player, exitPortal) < 0.7 ** 2) {
      clearFloor();
      return;
    }
    updateSpawns(dt);
    updateEnemies(dt);
    updateInteractables(dt);
    updateBullets(dt);
    updateOrbs(dt);
    updateMapEffects(dt);
    updateWave(dt);
    updateHUD();
  }

  function updatePlayer(dt) {
    let screenX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    let screenY = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
    screenX += touch.x;
    screenY += touch.y;
    const screenLen = Math.hypot(screenX, screenY);
    if (screenLen > 1) { screenX /= screenLen; screenY /= screenLen; }
    let mx = screenX / (2 * TX) + screenY / (2 * TY);
    let my = screenY / (2 * TY) - screenX / (2 * TX);
    const len = Math.hypot(mx, my);
    if (len > 0.001) { mx /= len; my /= len; }
    player.moving = Math.hypot(screenX, screenY) > 0.08;
    if (player.moving && Math.abs(screenX) > 0.1) player.face = Math.sign(screenX);

    player.dashCd = Math.max(0, player.dashCd - dt);
    player.invuln = Math.max(0, player.invuln - dt);
    player.hitFlash = Math.max(0, player.hitFlash - dt);
    player.fireFlash = Math.max(0, player.fireFlash - dt);
    player.recoil = Math.max(0, player.recoil - dt * 7);
    player.ghostCd = Math.max(0, player.ghostCd - dt);
    player.stepPhase = (player.stepPhase + (player.moving ? dt * 14 : 0)) % TAU;
    player.dustCd = Math.max(0, player.dustCd - dt);
    if (player.moving && player.dashTime <= 0 && player.dustCd <= 0) {
      particles.push({ x: player.x + rand(-0.18, 0.18), y: player.y + rand(-0.12, 0.12), z: 2, vx: rand(-0.25, 0.25), vy: rand(-0.25, 0.25), vz: 8, life: 0.28, max: 0.28, color: '#778397', size: 2 });
      player.dustCd = 0.14;
    }
    for (let i = player.ghosts.length - 1; i >= 0; i--) {
      player.ghosts[i].life -= dt;
      if (player.ghosts[i].life <= 0) player.ghosts.splice(i, 1);
    }

    if (dashRequested) {
      dashRequested = false;
      const dashMax = 2.2 * (1 - (player.upgrades.dash || 0) * 0.16);
      if (player.dashCd <= 0) {
        let dx = mx, dy = my;
        if (Math.hypot(dx, dy) < 0.1) {
          const a = getAimAngle();
          dx = Math.cos(a);
          dy = Math.sin(a);
        }
        const l = Math.hypot(dx, dy) || 1;
        player.dashX = dx / l;
        player.dashY = dy / l;
        player.dashTime = 0.17;
        player.dashCd = dashMax;
        player.invuln = Math.max(player.invuln, 0.28);
        burst(player.x, player.y, '#ffc46b', 12, 110);
        sound.play('dash');
      }
    }

    if (player.dashTime > 0) {
      player.dashTime -= dt;
      player.vx = player.dashX * player.speed * 4.2;
      player.vy = player.dashY * player.speed * 4.2;
      if (player.ghostCd <= 0) {
        player.ghosts.push({ x: player.x, y: player.y, life: 0.24, max: 0.24, face: player.face });
        player.ghostCd = 0.035;
      }
      if (Math.random() < 0.8) particles.push({ x: player.x, y: player.y, z: 12, vx: 0, vy: 0, vz: 0, life: 0.25, max: 0.25, color: '#ff8a3d', size: 5, screen: true });
    } else {
      const moveSpeed = player.speed * (player.inSpore ? 0.82 : 1);
      player.vx = mx * moveSpeed;
      player.vy = my * moveSpeed;
    }
    movePlayer(player.vx * dt, player.vy * dt);

    if (player.maxShield > 0 && player.shield < player.maxShield) {
      player.shieldTimer -= dt;
      if (player.shieldTimer <= 0) {
        player.shield = player.maxShield;
        player.shieldTimer = 14;
        burst(player.x, player.y, '#78d9ff', 10, 70);
      }
    }

    player.fireCd -= dt;
    const wantsFire = mouse.down || touch.fire || (autoFire && enemies.length > 0);
    if (wantsFire && player.fireCd <= 0) shoot();

    if (player.orbitBlades > 0) {
      for (const e of enemies) {
        e.bladeCd = Math.max(0, (e.bladeCd || 0) - dt);
        for (let i = 0; i < player.orbitBlades; i++) {
          const a = worldTime * 2.7 + i * TAU / player.orbitBlades;
          const bx = player.x + Math.cos(a) * 1.25;
          const by = player.y + Math.sin(a) * 1.25;
          if (e.bladeCd <= 0 && dist2({ x: bx, y: by }, e) < (e.r + 0.25) ** 2) {
            damageEnemy(e, player.damage * 0.65, false);
            e.bladeCd = 0.35;
          }
        }
      }
    }
  }

  function movePlayer(dx, dy) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.22));
    for (let i = 0; i < steps; i++) {
      const x = player.x + dx / steps;
      const y = player.y + dy / steps;
      if (canStandAt(x, player.y, player.r)) player.x = x;
      if (canStandAt(player.x, y, player.r)) player.y = y;
      if (currentRoom && !currentRoom.cleared) clampToCurrentRoom(player, player.r + 0.16);
    }
    const lock = layout.bossGate;
    if (seals < 2 && worldTime - lastLockedHint > 3 && dist2(player, lock) < 1.55 ** 2) {
      lastLockedHint = worldTime;
      toast(`入口封印 · 还需点亮 ${2 - seals} 座`);
    }
  }

  function angleDiff(a, b) {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b));
  }

  function resolveAim() {
    const mobile = touchLike();
    let base = 0;
    let nearest = null;
    let nearestDist = Infinity;
    for (const e of enemies) {
      const d = dist2(player, e);
      if (d < nearestDist) { nearestDist = d; nearest = e; }
    }

    if (mobile && !mouse.active) {
      base = nearest ? Math.atan2(nearest.y - player.y, nearest.x - player.x) : 0;
    } else if (mouse.active) {
      const sx = (mouse.x - W / 2) / zoom + camX;
      const sy = (mouse.y - H / 2) / zoom + camY;
      const wx = (sx / TX + sy / TY) / 2;
      const wy = (sy / TY - sx / TX) / 2;
      base = Math.atan2(wy - player.y, wx - player.x);
    } else {
      base = nearest ? Math.atan2(nearest.y - player.y, nearest.x - player.x) : 0;
    }

    let target = mobile && !mouse.active ? nearest : null;
    if (!target && nearest) {
      let bestScore = Infinity;
      const cone = mobile ? 0.72 : 0.15;
      const range = mobile ? 13 : 7.5;
      for (const e of enemies) {
        const d = Math.sqrt(dist2(player, e));
        if (d > range) continue;
        const desired = Math.atan2(e.y - player.y, e.x - player.x);
        const diff = Math.abs(angleDiff(desired, base));
        if (diff > cone) continue;
        const score = d + diff * (mobile ? 2 : 18);
        if (score < bestScore) { bestScore = score; target = e; }
      }
    }

    let angle = base;
    if (target) {
      const travel = Math.sqrt(dist2(player, target)) / player.bulletSpeed;
      const lead = mobile ? 0.9 : 0.3;
      const tx = target.x + (target.vx || 0) * travel * lead;
      const ty = target.y + (target.vy || 0) * travel * lead;
      const desired = Math.atan2(ty - player.y, tx - player.x);
      angle = base + angleDiff(desired, base) * (mobile ? 1 : 0.62);
    }
    return { angle, target, mobile };
  }

  function getAimAngle() {
    return resolveAim().angle;
  }

  function shoot() {
    const aim = resolveAim();
    const base = aim.angle;
    const count = player.multishot;
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * 0.13;
      const crit = Math.random() < player.crit;
      bullets.push({
        x: player.x + Math.cos(a) * 0.45, y: player.y + Math.sin(a) * 0.45,
        px: player.x, py: player.y,
        vx: Math.cos(a) * player.bulletSpeed, vy: Math.sin(a) * player.bulletSpeed,
        life: 1.5, damage: player.damage * (crit ? 1.8 : 1), crit,
        pierce: player.pierce, hit: new Set(), r: crit ? 0.13 : 0.09,
        target: aim.target, seek: aim.mobile ? 5.5 : 0.85
      });
    }
    player.fireCd = player.fireRate;
    player.fireFlash = 0.07;
    player.recoil = 1;
    const shellAngle = base + Math.PI / 2;
    particles.push({ x: player.x, y: player.y, z: 20, vx: Math.cos(shellAngle) * 1.2, vy: Math.sin(shellAngle) * 1.2, vz: 35, life: 0.45, max: 0.45, color: '#d8b16a', size: 2 });
    sound.play('shoot');
  }

  function updateInteractables(dt) {
    player.inSpore = false;
    for (const h of hazards) {
      if (h.type === 'vent' || h.type === 'iceSpike') {
        const cycle = (worldTime + h.phase) % 4.4;
        h.warning = cycle > 2.9 && cycle <= 3.55;
        h.active = cycle > 3.55 && cycle <= 4.05;
        if (h.active && dist2(player, h) < h.r ** 2 && player.invuln <= 0) {
          hurtPlayer(h.type === 'vent' ? 14 : 11, player.x - h.x, player.y - h.y);
        }
      } else if (h.type === 'spore') {
        if (dist2(player, h) < h.r ** 2) player.inSpore = true;
        for (const e of enemies) if (dist2(e, h) < h.r ** 2) e.slow = Math.max(e.slow, 0.35);
      } else if (h.type === 'void') {
        const dx = h.x - player.x;
        const dy = h.y - player.y;
        const d = Math.hypot(dx, dy);
        if (d < h.r + 0.8 && d > 0.05) {
          movePlayer(dx / d * dt * 0.55, dy / d * dt * 0.55);
        }
        for (const e of enemies) {
          const ex = h.x - e.x;
          const ey = h.y - e.y;
          const ed = Math.hypot(ex, ey);
          if (ed < h.r + 0.5 && ed > 0.05) {
            e.x += ex / ed * dt * 0.35;
            e.y += ey / ed * dt * 0.35;
            clampToCurrentRoom(e, e.r + 0.18);
          }
        }
      }
    }

    const chest = layout.cache;
    if (!chest.open && dist2(player, chest) < 0.9 ** 2) {
      chest.open = true;
      player.shards += 15;
      player.hp = Math.min(player.maxHp, player.hp + 18);
      for (let i = 0; i < 6; i++) orbs.push({ x: chest.x + rand(-0.6, 0.6), y: chest.y + rand(-0.6, 0.6), xp: 5, life: 30, phase: rand(0, TAU) });
      burst(chest.x, chest.y, '#ffd27a', 24, 130);
      toast('储藏间补给 · 生命 +18 · 余烬 +15');
      sound.play('xp');
    }
  }

  function updateMapEffects(dt) {
    for (let i = mapEffects.length - 1; i >= 0; i--) {
      mapEffects[i].life -= dt;
      if (mapEffects[i].life <= 0) mapEffects.splice(i, 1);
    }
  }

  function addMapEffect(type, x, y, life, max, radius, color) {
    mapEffects.push({ type, x, y, life, max, radius, color });
  }

  function updateSpawns(dt) {
    for (let i = spawnQueue.length - 1; i >= 0; i--) {
      spawnQueue[i].t -= dt;
      if (spawnQueue[i].t <= 0) {
        const s = spawnQueue[i];
        const p = edgePosition();
        spawns.push({ x: p.x, y: p.y, type: s.type, t: 0.7, max: 0.7 });
        spawnQueue.splice(i, 1);
      }
    }
    for (let i = spawns.length - 1; i >= 0; i--) {
      const s = spawns[i];
      s.t -= dt;
      if (s.t <= 0) {
        spawnEnemy(s.type, s.x, s.y, s.elite);
        burst(s.x, s.y, '#7f5aa6', 8, 65);
        spawns.splice(i, 1);
      }
    }
  }

  function updateEnemies(dt) {
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      e.spawn = Math.max(0, e.spawn - dt);
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.slow = Math.max(0, e.slow - dt);
      e.attackAnim = Math.max(0, (e.attackAnim || 0) - dt);
      e.teleportFlash = Math.max(0, (e.teleportFlash || 0) - dt);
      e.facing = lerp(e.facing || 1, player.x >= e.x ? 1 : -1, clamp(dt * 11, 0, 1));
      e.attackCd = (e.attackCd ?? 1) - dt;
      e.specialCd = (e.specialCd ?? 4) - dt;
      e.shootCd = (e.shootCd ?? 1) - dt;
      e.summonCd = (e.summonCd ?? 3) - dt;
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const nx = dx / d;
      const ny = dy / d;
      let speed = e.speed * (e.slow > 0 ? 0.52 : 1);
      if (e.eliteKind === 'berserker' && e.hp < e.maxHp * 0.5) speed *= 1.25;
      let vx = 0, vy = 0;

      if (e.type === 'bomber' || e.type === 'sporeling') {
        if (e.explodeTimer > 0) {
          e.explodeTimer -= dt;
          if (e.explodeTimer <= 0) {
            const color = e.type === 'sporeling' ? '#8ce59d' : '#ff9b52';
            burst(e.x, e.y, color, 32, 180);
            addMapEffect('ring', e.x, e.y, 0.45, 0.45, 2.2, color);
            shake = Math.max(shake, 8);
            if (dist2(e, player) < 2.25 ** 2) hurtPlayer(e.damage, nx, ny);
            damageEnemy(e, e.hp, false);
            continue;
          }
        } else {
          vx = nx * speed;
          vy = ny * speed;
          if (d < 1.45) e.explodeTimer = 0.72;
        }
      } else if (e.type === 'charger' || e.type === 'cinder') {
        if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            e.dashTime = 0.42;
            e.dashX = nx;
            e.dashY = ny;
          }
        } else if (e.dashTime > 0) {
          e.dashTime -= dt;
          vx = e.dashX * speed * 4.5;
          vy = e.dashY * speed * 4.5;
          if (e.type === 'cinder' && Math.random() < 0.55) particles.push({ x: e.x, y: e.y, z: 4, vx: 0, vy: 0, vz: 12, life: 0.35, max: 0.35, color: '#ff8a3d', size: 4 });
        } else {
          vx = nx * speed;
          vy = ny * speed;
          if (d < 4.6 && d > 1.2 && e.specialCd <= 0) {
            e.windup = 0.68;
            e.specialCd = 3.4;
          }
        }
      } else if (e.type === 'boss') {
        updateBoss(e, dt, nx, ny, d, speed);
        vx = e.vx;
        vy = e.vy;
      } else if (e.type === 'slime') {
        if (e.dashTime > 0) {
          e.dashTime -= dt;
          vx = e.dashX * speed * 2.4;
          vy = e.dashY * speed * 2.4;
        } else {
          const hop = 0.72 + Math.sin(worldTime * 7 + e.phase) * 0.28;
          vx = nx * speed * hop;
          vy = ny * speed * hop;
          if (d < 1.7 && e.attackCd <= 0) {
            e.dashTime = 0.16;
            e.dashX = nx;
            e.dashY = ny;
            e.attackAnim = 0.3;
            e.attackCd = 1.5;
          }
        }
      } else if (e.type === 'wraith' || e.type === 'riftling') {
        const sway = Math.sin(worldTime * 4 + e.phase) * 0.65;
        vx = (nx - ny * sway) * speed;
        vy = (ny + nx * sway) * speed;
        if (e.type === 'riftling' && e.specialCd <= 0 && d > 2) {
          burst(e.x, e.y, '#bd8cff', 14, 110);
          const a = rand(0, TAU);
          e.x = player.x + Math.cos(a) * rand(2.5, 4);
          e.y = player.y + Math.sin(a) * rand(2.5, 4);
          clampToCurrentRoom(e, e.r + 0.3);
          burst(e.x, e.y, '#bd8cff', 14, 110);
          e.specialCd = rand(3.5, 5);
        }
      } else if (e.type === 'spider') {
        if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            e.dashTime = 0.24;
            e.dashX = nx;
            e.dashY = ny;
            e.attackAnim = 0.3;
          }
        } else if (e.dashTime > 0) {
          e.dashTime -= dt;
          vx = e.dashX * speed * 3.2;
          vy = e.dashY * speed * 3.2;
          if (Math.random() < 0.35) particles.push({ x: e.x, y: e.y, z: 3, vx: 0, vy: 0, vz: 8, life: 0.22, max: 0.22, color: '#9a62b5', size: 3 });
        } else {
          const pulse = 0.75 + Math.max(0, Math.sin(worldTime * 8 + e.phase)) * 0.65;
          const sway = Math.sin(worldTime * 10 + e.phase) * 0.35;
          vx = (nx - ny * sway) * speed * pulse;
          vy = (ny + nx * sway) * speed * pulse;
          if (d < 3.2 && e.specialCd <= 0) {
            e.windup = 0.28;
            e.specialCd = 2.6;
          }
        }
      } else if (e.type === 'archer') {
        const desired = 4.2;
        const dir = d > desired + 0.5 ? 1 : d < desired - 0.5 ? -1 : 0;
        vx = (nx * dir - ny * 0.35) * speed;
        vy = (ny * dir + nx * 0.35) * speed;
        if (e.shootCd <= 0 && d < 9) {
          const a = Math.atan2(dy, dx);
          if (e.eliteKind === 'frost') {
            enemyShot(e, a - 0.16, 205, e.damage * 0.7, '#83d9ff');
            enemyShot(e, a, 205, e.damage * 0.7, '#83d9ff');
            enemyShot(e, a + 0.16, 205, e.damage * 0.7, '#83d9ff');
          } else enemyShot(e, a, 190, e.damage, '#d65a94');
          e.attackAnim = 0.28;
          e.shootCd = rand(1.5, 2.2);
        }
      } else if (e.type === 'brute' || e.type === 'iceguard') {
        if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            burst(e.x, e.y, e.type === 'iceguard' ? '#9be7ff' : '#d66b58', 16, 120);
            addMapEffect('ring', e.x, e.y, 0.35, 0.35, 1.5, e.type === 'iceguard' ? '#9be7ff' : '#d66b58');
            if (d < 1.9) hurtPlayer(e.damage, nx, ny);
            e.attackAnim = 0.35;
            shake = Math.max(shake, 3);
          }
        } else {
          vx = nx * speed;
          vy = ny * speed;
          if (e.type === 'iceguard' && e.attackCd <= 0 && d < 6) {
            radialShot(e, 6, 95, e.damage * 0.55, '#9be7ff', worldTime * 0.2);
            e.attackCd = 2.8;
            e.attackAnim = 0.3;
          }
          if (d < 1.8 && e.specialCd <= 0) {
            e.windup = 0.48;
            e.specialCd = 2.6;
          }
        }
      } else if (e.type === 'sentry') {
        vx = vy = 0;
        if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            const a = Math.atan2(dy, dx);
            for (let i = -1; i <= 1; i++) enemyShot(e, a + i * 0.12, 225, e.damage, '#ffb15c', 0.17);
            burst(e.x, e.y, '#ffb15c', 8, 70);
            e.attackAnim = 0.35;
            e.shootCd = 2.1;
          }
        } else if (e.shootCd <= 0 && d < 9) {
          e.windup = 0.38;
        }
      } else if (e.type === 'wisp') {
        if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            e.dashTime = 0.34;
            e.dashX = nx;
            e.dashY = ny;
            e.attackAnim = 0.35;
          }
        } else if (e.dashTime > 0) {
          e.dashTime -= dt;
          vx = e.dashX * speed * 4;
          vy = e.dashY * speed * 4;
          if (Math.random() < 0.7) particles.push({ x: e.x, y: e.y, z: 16, vx: 0, vy: 0, vz: 5, life: 0.3, max: 0.3, color: '#9be7ff', size: 4 });
        } else {
          const desired = 2.6;
          const radial = clamp((d - desired) * 0.9, -1, 1);
          vx = (nx * radial - ny * 0.9) * speed;
          vy = (ny * radial + nx * 0.9) * speed;
          if (d < 3.5 && e.specialCd <= 0) {
            e.windup = 0.42;
            e.specialCd = 2.8;
          }
        }
      } else if (e.type === 'stalker') {
        if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            e.dashTime = 0.32;
            e.attackAnim = 0.35;
          }
        } else if (e.dashTime > 0) {
          e.dashTime -= dt;
          vx = e.dashX * speed * 4.2;
          vy = e.dashY * speed * 4.2;
          if (Math.random() < 0.6) particles.push({ x: e.x, y: e.y, z: 10, vx: 0, vy: 0, vz: 0, life: 0.22, max: 0.22, color: '#b47aff', size: 5 });
        } else {
          const radial = d > 3.4 ? 1 : d < 2.2 ? -0.8 : 0;
          vx = (nx * radial - ny * 0.62) * speed;
          vy = (ny * radial + nx * 0.62) * speed;
          if (e.specialCd <= 0 && d > 1.5) {
            burst(e.x, e.y, '#b47aff', 16, 120);
            const a = Math.atan2(dy, dx) + Math.PI;
            e.x = player.x + Math.cos(a) * 2.3;
            e.y = player.y + Math.sin(a) * 2.3;
            clampToCurrentRoom(e, e.r + 0.3);
            e.dashX = nx;
            e.dashY = ny;
            e.windup = 0.3;
            e.teleportFlash = 0.35;
            e.specialCd = 4.2;
            burst(e.x, e.y, '#b47aff', 16, 120);
          }
        }
      } else if (e.type === 'shaman') {
        const desired = 4.5;
        const dir = d > desired + 0.5 ? 1 : d < desired - 0.5 ? -1 : 0;
        vx = (nx * dir - ny * 0.55) * speed;
        vy = (ny * dir + nx * 0.55) * speed;
        if (e.shootCd <= 0 && d < 8) {
          const a = Math.atan2(dy, dx);
          enemyShot(e, a - 0.1, 175, e.damage, '#8ce59d');
          enemyShot(e, a + 0.1, 175, e.damage, '#8ce59d');
          e.shootCd = 2.2;
          e.attackAnim = 0.35;
        }
        if (e.summonCd <= 0) {
          const wounded = enemies.filter((other) => other !== e && other.hp < other.maxHp && dist2(e, other) < 16).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
          if (wounded) {
            const heal = 10 + floor * 1.5;
            wounded.hp = Math.min(wounded.maxHp, wounded.hp + heal);
            burst(wounded.x, wounded.y, '#8ce59d', 10, 70);
            floatTexts.push({ x: wounded.x, y: wounded.y, z: 42, text: `+${Math.round(heal)}`, life: 0.7, max: 0.7, color: '#8ce59d', size: 12 });
          }
          e.summonCd = 3.4;
          e.attackAnim = 0.4;
        }
        if (e.specialCd <= 0 && enemies.length < 36) {
          spawnEnemy('wisp', clamp(e.x + rand(-1, 1), -LIMIT + 0.5, LIMIT - 0.5), clamp(e.y + rand(-1, 1), -LIMIT + 0.5, LIMIT - 0.5));
          burst(e.x, e.y, '#8ce59d', 14, 90);
          e.specialCd = 6;
        }
      } else if (e.type === 'summoner') {
        const desired = 4.8;
        const dir = d > desired + 0.5 ? 1 : d < desired - 0.5 ? -1 : 0;
        vx = (nx * dir - ny * 0.45) * speed;
        vy = (ny * dir + nx * 0.45) * speed;
        if (e.shootCd <= 0 && d < 8) {
          enemyShot(e, Math.atan2(dy, dx), 165, e.damage, '#a979e8');
          e.shootCd = 2;
          e.attackAnim = 0.32;
        }
        if (e.summonCd <= 0 && enemies.length < 42) {
          const minion = pick(['spider', 'wraith']);
          spawnEnemy(minion, clamp(e.x + rand(-1, 1), -LIMIT + 0.5, LIMIT - 0.5), clamp(e.y + rand(-1, 1), -LIMIT + 0.5, LIMIT - 0.5));
          burst(e.x, e.y, '#a979e8', 12, 90);
          e.summonCd = e.elite ? 3.2 : 4.5;
        }
      }

      for (const other of enemies) {
        if (other === e) continue;
        const ox = e.x - other.x;
        const oy = e.y - other.y;
        const od = Math.hypot(ox, oy);
        const min = e.r + other.r;
        if (od < min && od > 0.001) {
          vx += ox / od * (min - od) * 2.4;
          vy += oy / od * (min - od) * 2.4;
        }
      }
      e.vx = vx;
      e.vy = vy;
      e.x = clamp(e.x + vx * dt, -LIMIT, LIMIT);
      e.y = clamp(e.y + vy * dt, -LIMIT, LIMIT);
      if (currentRoom) clampToCurrentRoom(e, e.r + 0.18);

      if (e.type !== 'bomber' && e.type !== 'sporeling' && e.spawn <= 0 && d < e.r + player.r + 0.08 && player.invuln <= 0) {
        hurtPlayer(e.damage, nx, ny);
      }
    }
  }

  function updateBoss(e, dt, nx, ny, d, speed) {
    if (!e.phase2 && e.hp < e.maxHp * 0.5) {
      e.phase2 = true;
      e.action = 'enrage';
      e.actionTime = 1.1;
      e.attackCd = 0.4;
      e.specialCd = 1.2;
      burst(e.x, e.y, currentBoss().color, 42, 220);
      addMapEffect('ring', e.x, e.y, 0.8, 0.8, 3.4, currentBoss().color);
      shake = Math.max(shake, 9);
      toast(`${currentBoss().name}进入狂暴`);
    }
    e.actionTime = Math.max(0, (e.actionTime || 0) - dt);
    const rage = e.phase2 ? 1.28 : 1;
    let vx = nx * speed * 0.62;
    let vy = ny * speed * 0.62;
    const bossColor = currentBoss().color;

    if (e.bossKind === 'warden') {
      if (e.attackCd <= 0 && e.windup <= 0) {
        radialShot(e, e.phase2 ? 16 : 12, 138, e.damage * 0.62, bossColor, worldTime * 0.25);
        e.attackCd = 2.05 / rage;
        shake = Math.max(shake, 3);
      }
      if (e.specialCd <= 0 && e.windup <= 0 && e.dashTime <= 0) {
        e.combo = (e.combo + 1) % 3;
        e.windup = e.combo === 0 ? 0.9 : 0.62;
        e.dashX = nx;
        e.dashY = ny;
        e.action = e.combo === 0 ? 'chargeWindup' : 'castWindup';
        e.specialCd = 5.2 / rage;
      }
      if (e.windup > 0) {
        e.windup -= dt;
        vx = vy = 0;
        if (e.windup <= 0) {
          if (e.combo === 0) {
            e.dashTime = 0.62;
            e.action = 'charge';
          } else if (e.combo === 1) {
            const a = Math.atan2(ny, nx);
            for (let i = -2; i <= 2; i++) enemyShot(e, a + i * 0.13, 240, e.damage * 0.7, bossColor);
            e.action = 'cast';
            e.actionTime = 0.35;
          } else {
            radialShot(e, e.phase2 ? 22 : 18, 175, e.damage * 0.7, bossColor, worldTime * 0.15);
            addMapEffect('ring', e.x, e.y, 0.55, 0.55, 2.8, bossColor);
            e.action = 'slam';
            e.actionTime = 0.45;
            shake = Math.max(shake, 7);
          }
        }
      } else if (e.dashTime > 0) {
        e.dashTime -= dt;
        vx = e.dashX * speed * 4.8;
        vy = e.dashY * speed * 4.8;
        if (Math.random() < 0.65) particles.push({ x: e.x, y: e.y, z: 18, vx: 0, vy: 0, vz: 0, life: 0.28, max: 0.28, color: bossColor, size: 7 });
      } else if (e.actionTime <= 0) e.action = null;
    } else if (e.bossKind === 'broodmother') {
      if (e.attackCd <= 0 && e.windup <= 0) {
        radialShot(e, e.phase2 ? 16 : 13, 125, e.damage * 0.55, bossColor, worldTime * 0.55);
        e.attackCd = 1.55 / rage;
      }
      if (e.specialCd <= 0 && e.windup <= 0 && enemies.length < 40) {
        e.windup = 0.72;
        e.action = 'leapWindup';
        e.specialCd = 5.2 / rage;
      }
      if (e.windup > 0) {
        e.windup -= dt;
        vx = vy = 0;
        if (e.windup <= 0) {
          burst(e.x, e.y, bossColor, 22, 150);
          e.x = player.x - nx * 2.2;
          e.y = player.y - ny * 2.2;
          clampToCurrentRoom(e, e.r + 0.35);
          burst(e.x, e.y, bossColor, 30, 180);
          radialShot(e, 14, 155, e.damage * 0.62, bossColor, worldTime * 0.3);
          hazards.push({ type: 'spore', x: e.x, y: e.y, r: 1.25, phase: rand(0, TAU) });
          for (let i = 0; i < (e.phase2 ? 4 : 2); i++) spawnEnemy('spider', clamp(e.x + rand(-1.3, 1.3), -LIMIT + 0.5, LIMIT - 0.5), clamp(e.y + rand(-1.3, 1.3), -LIMIT + 0.5, LIMIT - 0.5));
          e.action = 'leap';
          e.actionTime = 0.5;
          shake = Math.max(shake, 8);
        }
      } else if (e.actionTime <= 0) e.action = null;
    } else if (e.bossKind === 'colossus') {
      if (e.attackCd <= 0 && e.windup <= 0) {
        radialShot(e, e.phase2 ? 18 : 15, 112, e.damage * 0.58, bossColor, worldTime * 0.18);
        e.attackCd = 2.25 / rage;
      }
      if (e.specialCd <= 0 && e.windup <= 0) {
        e.windup = 0.95;
        e.action = 'slamWindup';
        e.specialCd = 5.6 / rage;
      }
      if (e.windup > 0) {
        e.windup -= dt;
        vx = vy = 0;
        if (e.windup <= 0) {
          radialShot(e, e.phase2 ? 28 : 22, 165, e.damage * 0.7, bossColor, worldTime * 0.1);
          burst(e.x, e.y, bossColor, 42, 220);
          addMapEffect('ring', e.x, e.y, 0.7, 0.7, 3.6, bossColor);
          if (e.phase2) addMapEffect('ring', e.x, e.y, 0.95, 0.95, 4.6, '#d9f6ff');
          e.action = 'slam';
          e.actionTime = 0.65;
          shake = Math.max(shake, 11);
        }
      } else if (e.actionTime <= 0) e.action = null;
    } else if (e.bossKind === 'herald') {
      if (e.attackCd <= 0 && e.windup <= 0) {
        radialShot(e, e.phase2 ? 20 : 16, 148, e.damage * 0.5, bossColor, worldTime * 0.75);
        e.attackCd = 1.25 / rage;
      }
      if (e.specialCd <= 0 && e.windup <= 0) {
        e.windup = 0.48;
        e.action = 'blinkWindup';
        e.specialCd = 4.4 / rage;
      }
      if (e.windup > 0) {
        e.windup -= dt;
        vx = vy = 0;
        if (e.windup <= 0) {
          burst(e.x, e.y, bossColor, 28, 170);
          const a = Math.atan2(player.y - e.y, player.x - e.x) + Math.PI;
          e.x = player.x + Math.cos(a) * 4.2;
          e.y = player.y + Math.sin(a) * 4.2;
          clampToCurrentRoom(e, e.r + 0.35);
          burst(e.x, e.y, bossColor, 28, 170);
          radialShot(e, e.phase2 ? 24 : 18, 180, e.damage * 0.58, bossColor, worldTime * 0.2);
          e.action = 'blink';
          e.actionTime = 0.55;
          shake = Math.max(shake, 6);
        }
      } else {
        vx += -ny * Math.sin(worldTime * 2) * speed * 0.5;
        vy += nx * Math.sin(worldTime * 2) * speed * 0.5;
        if (e.actionTime <= 0) e.action = null;
      }
    } else if (e.bossKind === 'forge') {
      if (e.attackCd <= 0 && e.windup <= 0) {
        radialShot(e, e.phase2 ? 18 : 14, 150, e.damage * 0.6, bossColor, worldTime * 0.35);
        const a = Math.atan2(ny, nx);
        for (let i = -1; i <= 1; i++) enemyShot(e, a + i * 0.18, 230, e.damage * 0.7, '#ffd27a');
        e.attackCd = 1.8 / rage;
      }
      if (e.specialCd <= 0 && e.windup <= 0) {
        e.windup = 0.82;
        e.action = 'forgeWindup';
        e.specialCd = 5.4 / rage;
      }
      if (e.windup > 0) {
        e.windup -= dt;
        vx = vy = 0;
        if (e.windup <= 0) {
          for (let i = 0; i < (e.phase2 ? 8 : 6); i++) {
            const a = i * TAU / (e.phase2 ? 8 : 6) + worldTime * 0.2;
            const radius = 2.2 + (i % 2) * 1.3;
            hazards.push({ type: 'vent', x: clamp(player.x + Math.cos(a) * radius, -LIMIT + 1, LIMIT - 1), y: clamp(player.y + Math.sin(a) * radius, -LIMIT + 1, LIMIT - 1), phase: 3.1 + i * 0.03, r: 0.85 });
          }
          radialShot(e, 20, 185, e.damage * 0.7, bossColor, worldTime * 0.15);
          addMapEffect('ring', e.x, e.y, 0.7, 0.7, 3.8, bossColor);
          e.action = 'forge';
          e.actionTime = 0.6;
          shake = Math.max(shake, 10);
        }
      } else if (e.actionTime <= 0) e.action = null;
    } else if (e.bossKind === 'eye') {
      if (e.attackCd <= 0 && e.windup <= 0) {
        radialShot(e, e.phase2 ? 24 : 18, 160, e.damage * 0.52, bossColor, worldTime * 0.9);
        e.attackCd = 1.15 / rage;
      }
      if (e.specialCd <= 0 && e.windup <= 0) {
        e.windup = 0.62;
        e.action = 'gazeWindup';
        e.specialCd = 4.8 / rage;
      }
      if (e.windup > 0) {
        e.windup -= dt;
        vx = vy = 0;
        if (e.windup <= 0) {
          const base = Math.atan2(ny, nx);
          for (let volley = 0; volley < 3; volley++) {
            const offset = (volley - 1) * 0.22;
            for (let i = -2; i <= 2; i++) enemyShot(e, base + offset + i * 0.09, 245 - volley * 18, e.damage * 0.62, bossColor);
          }
          hazards.push({ type: 'void', x: player.x + rand(-2, 2), y: player.y + rand(-2, 2), r: 1.4, phase: rand(0, TAU) });
          e.action = 'gaze';
          e.actionTime = 0.55;
          shake = Math.max(shake, 7);
        }
      } else {
        vx += -ny * Math.cos(worldTime * 1.6) * speed * 0.65;
        vy += nx * Math.cos(worldTime * 1.6) * speed * 0.65;
        if (e.actionTime <= 0) e.action = null;
      }
    }
    e.vx = vx;
    e.vy = vy;
  }

  function radialShot(e, count, speed, damage, color, offset = 0) {
    for (let i = 0; i < count; i++) enemyShot(e, offset + i * TAU / count, speed, damage, color);
  }

  function enemyShot(e, angle, speed, damage, color = '#d65a94', r = 0.14) {
    const tileSpeed = speed / 30;
    enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(angle) * tileSpeed, vy: Math.sin(angle) * tileSpeed, life: 4, damage, r, color });
  }

  function updateBullets(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      const px = b.px ?? b.x;
      const py = b.py ?? b.y;
      if (b.target && b.target.hp > 0 && b.seek > 0) {
        const desired = Math.atan2(b.target.y - b.y, b.target.x - b.x);
        const current = Math.atan2(b.vy, b.vx);
        const turn = clamp(angleDiff(desired, current), -b.seek * dt, b.seek * dt);
        const speed = Math.hypot(b.vx, b.vy);
        const next = current + turn;
        b.vx = Math.cos(next) * speed;
        b.vy = Math.sin(next) * speed;
      } else b.target = null;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      let remove = b.life <= 0 || Math.abs(b.x) > LIMIT + 2 || Math.abs(b.y) > LIMIT + 2;
      if (!remove && bulletHitsWall(px, py, b.x, b.y)) remove = true;
      if (!remove) {
        for (const e of enemies) {
          if (e.spawn > 0 || b.hit.has(e)) continue;
          if (segmentDist2(px, py, b.x, b.y, e.x, e.y) < (b.r + e.r) ** 2) {
            b.hit.add(e);
            damageEnemy(e, b.damage, b.crit);
            if (player.frost > 0) e.slow = Math.max(e.slow, 1.1 + player.frost * 0.35);
            burst(e.x, e.y, b.crit ? '#ffd27a' : '#ff9b52', b.crit ? 8 : 4, 75);
            if (b.pierce > 0) b.pierce--;
            else { remove = true; break; }
          }
        }
      }
      b.px = b.x;
      b.py = b.y;
      if (remove) bullets.splice(i, 1);
    }

    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      let remove = b.life <= 0 || Math.abs(b.x) > LIMIT + 2 || Math.abs(b.y) > LIMIT + 2;
      if (!remove && bulletHitsWall(b.x - b.vx * dt, b.y - b.vy * dt, b.x, b.y)) remove = true;
      if (!remove && dist2(b, player) < (b.r + player.r) ** 2 && player.invuln <= 0) {
        hurtPlayer(b.damage, b.vx, b.vy);
        remove = true;
      }
      if (remove) enemyBullets.splice(i, 1);
    }
  }

  function damageEnemy(e, amount, crit) {
    if (e.hp <= 0) return;
    if (e.shield > 0) {
      const absorbed = Math.min(e.shield, amount);
      e.shield -= absorbed;
      amount -= absorbed;
      e.hitFlash = 0.08;
      floatTexts.push({ x: e.x, y: e.y, z: 38, text: '护盾', life: 0.55, max: 0.55, color: '#83d9ff', size: 11 });
      if (e.shield <= 0) burst(e.x, e.y, '#83d9ff', 16, 120);
      if (amount <= 0) return;
    }
    e.hp -= amount;
    e.hitFlash = 0.1;
    floatTexts.push({ x: e.x, y: e.y, z: 35, text: Math.round(amount), life: 0.65, max: 0.65, color: crit ? '#ffd27a' : '#f4eee0', size: crit ? 16 : 12 });
    sound.play('hit');
    if (e.hp <= 0) killEnemy(e);
  }

  function killEnemy(e) {
    const index = enemies.indexOf(e);
    if (index === -1) return;
    enemies.splice(index, 1);
    player.kills++;
    const shards = e.type === 'boss' ? 60 : e.elite ? 18 : e.type === 'brute' ? 4 : e.type === 'archer' ? 3 : 1;
    player.shards += shards;
    orbs.push({ x: e.x, y: e.y, xp: e.xp, life: 30, phase: rand(0, TAU) });
    if (e.type === 'boss') {
      for (let i = 0; i < 14; i++) orbs.push({ x: e.x + rand(-1.2, 1.2), y: e.y + rand(-1.2, 1.2), xp: 14, life: 45, phase: rand(0, TAU) });
      player.shards += 80;
      bossDefeated = true;
      currentRoom.cleared = true;
      currentRoom = null;
      hazards = [];
      enemyBullets = [];
      bossDeathTimer = 1.5;
      spawnQueue = [];
      spawns = [];
      for (const other of [...enemies]) {
        player.kills++;
        player.shards += 2;
        orbs.push({ x: other.x, y: other.y, xp: other.xp, life: 45, phase: rand(0, TAU) });
        burst(other.x, other.y, currentBoss().color, 10, 90);
      }
      enemies = [];
      shake = 14;
      toast(`${currentBoss().name}已陨落 · 尽情拾取经验`);
    } else if (e.elite) {
      toast('精英已击败 · 余烬 +18');
    }
    burst(e.x, e.y, e.type === 'boss' ? currentBoss().color : e.type === 'wraith' ? '#9d7cff' : e.type === 'slime' ? '#76c96b' : '#d66b58', e.type === 'boss' ? 45 : e.elite ? 24 : 14, e.type === 'boss' ? 190 : 100);
    if (player.healOnKill > 0) player.hp = Math.min(player.maxHp, player.hp + player.healOnKill);
    if (player.explode > 0 && Math.random() < player.explode) {
      burst(e.x, e.y, '#ff8a3d', 18, 140);
      for (const other of [...enemies]) {
        if (dist2(e, other) < 2.2 ** 2) damageEnemy(other, player.damage * 0.55, false);
      }
      shake = Math.max(shake, 3);
    }
  }

  function hurtPlayer(amount, nx, ny) {
    let dmg = Math.max(1, amount - player.armor);
    if (player.shield > 0) {
      player.shield--;
      dmg = 0;
      burst(player.x, player.y, '#78d9ff', 14, 110);
    } else {
      player.hp -= dmg;
      player.invuln = 0.72;
      player.hitFlash = 0.18;
      const knockLen = Math.hypot(nx, ny) || 1;
      movePlayer(nx / knockLen * 0.28, ny / knockLen * 0.28);
      burst(player.x, player.y, '#e45757', 12, 100);
      shake = Math.max(shake, 7);
      sound.play('hurt');
      ui.damageFlash.classList.add('show');
      setTimeout(() => ui.damageFlash.classList.remove('show'), 120);
    }
    floatTexts.push({ x: player.x, y: player.y, z: 48, text: dmg ? `-${Math.round(dmg)}` : 'BLOCK', life: 0.8, max: 0.8, color: dmg ? '#ff7b6e' : '#78d9ff', size: 15 });
    if (player.hp <= 0) gameOver();
  }

  function updateOrbs(dt) {
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      o.life -= dt;
      const dx = player.x - o.x;
      const dy = player.y - o.y;
      const d = Math.hypot(dx, dy);
      if (d < player.pickupRadius) {
        const speed = 4.8 + Math.max(0, player.pickupRadius - d) * 0.12;
        o.x += dx / (d || 1) * speed * dt;
        o.y += dy / (d || 1) * speed * dt;
      }
      if (d < 0.48) {
        player.xp += o.xp;
        player.shards += 1;
        sound.play('xp');
        burst(o.x, o.y, '#55d6c2', 4, 45);
        orbs.splice(i, 1);
        checkLevel();
        if (state !== 'playing') return;
      } else if (o.life <= 0) orbs.splice(i, 1);
    }
  }

  function checkLevel() {
    while (player.xp >= player.xpNext) {
      player.xp -= player.xpNext;
      player.level++;
      player.xpNext = Math.floor(player.xpNext * 1.24 + 7);
      pendingLevels++;
    }
    if (pendingLevels > 0 && state === 'playing') openUpgrade();
  }

  const UPGRADES = [
    { id: 'might', name: '炽热弹芯', desc: '子弹伤害提高 22%。让每一次命中都更致命。', icon: '✦', rarity: 'COMMON', max: 8, apply: () => player.damage *= 1.22 },
    { id: 'haste', name: '急速回响', desc: '射击速度提高 16%。火焰将连成直线。', icon: '»', rarity: 'COMMON', max: 7, apply: () => player.fireRate *= 0.84 },
    { id: 'swift', name: '风行步法', desc: '移动速度提高 12%，更轻松地穿过弹幕。', icon: '↟', rarity: 'COMMON', max: 5, apply: () => player.speed *= 1.12 },
    { id: 'vitality', name: '不灭之心', desc: '最大生命提高 25，并立即恢复 25 点生命。', icon: '♥', rarity: 'COMMON', max: 6, apply: () => { player.maxHp += 25; player.hp = Math.min(player.maxHp, player.hp + 25); } },
    { id: 'multishot', name: '分裂火种', desc: '每次射击额外发射一枚子弹。', icon: '⋔', rarity: 'RARE', max: 4, apply: () => player.multishot++ },
    { id: 'pierce', name: '贯穿之刃', desc: '子弹可以额外穿透一个敌人。', icon: '→', rarity: 'RARE', max: 3, apply: () => player.pierce++ },
    { id: 'crit', name: '弱点洞察', desc: '暴击率提高 10%，暴击造成 180% 伤害。', icon: '⌖', rarity: 'RARE', max: 5, apply: () => player.crit = Math.min(0.65, player.crit + 0.1) },
    { id: 'magnet', name: '余烬牵引', desc: '经验拾取范围扩大 1.3 格。', icon: '◎', rarity: 'COMMON', max: 4, apply: () => player.pickupRadius += 1.3 },
    { id: 'leech', name: '生命汲取', desc: '每击败一个敌人，恢复 2 点生命。', icon: '✚', rarity: 'RARE', max: 3, apply: () => player.healOnKill += 2 },
    { id: 'frost', name: '霜火附魔', desc: '子弹使命中的敌人减速，并持续更久。', icon: '❄', rarity: 'RARE', max: 3, apply: () => player.frost++ },
    { id: 'orbit', name: '环绕余烬', desc: '获得一枚环绕自身的火焰刃，持续伤害敌人。', icon: '◌', rarity: 'EPIC', max: 3, apply: () => player.orbitBlades++ },
    { id: 'dash', name: '疾影烙印', desc: '冲刺冷却缩短 16%。', icon: '»', rarity: 'COMMON', max: 4, apply: () => {} },
    { id: 'guard', name: '守火之盾', desc: '获得一层护盾，脱战后自动充能。', icon: '◇', rarity: 'EPIC', max: 2, apply: () => { player.maxShield++; player.shield = player.maxShield; player.shieldTimer = 14; } },
    { id: 'explode', name: '爆燃余烬', desc: '敌人死亡时有机会爆炸，伤害附近敌人。', icon: '✹', rarity: 'EPIC', max: 3, apply: () => player.explode = Math.min(0.85, player.explode + 0.25) },
    { id: 'armor', name: '灰烬护甲', desc: '受到的伤害减少 2 点。', icon: '▣', rarity: 'RARE', max: 4, apply: () => player.armor += 2 }
  ];

  function openUpgrade() {
    state = 'upgrading';
    choosingUpgrade = false;
    mouse.down = false;
    touch.fire = false;
    const available = UPGRADES.filter((u) => (player.upgrades[u.id] || 0) < u.max);
    currentChoices = [];
    while (currentChoices.length < 3 && available.length) {
      const index = (Math.random() * available.length) | 0;
      currentChoices.push(available.splice(index, 1)[0]);
    }
    ui.choices.innerHTML = '';
    currentChoices.forEach((u, i) => {
      const btn = document.createElement('button');
      btn.className = `upgrade-choice rarity-${u.rarity.toLowerCase()}`;
      btn.style.setProperty('--delay', `${i * 90}ms`);
      btn.innerHTML = `
        <span class="card-glow"></span>
        <span class="card-top"><b>0${i + 1}</b><small>${u.rarity}</small></span>
        <span class="card-art"><i></i><strong>${u.icon}</strong><em></em></span>
        <span class="card-copy"><h3>${u.name}</h3><p>${u.desc}</p></span>
        <span class="card-bottom"><small>EMBER SIGIL</small><b>铭刻 ↗</b></span>`;
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        btn.style.setProperty('--rx', `${(0.5 - py) * 10}deg`);
        btn.style.setProperty('--ry', `${(px - 0.5) * 12}deg`);
        btn.style.setProperty('--mx', `${px * 100}%`);
        btn.style.setProperty('--my', `${py * 100}%`);
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.setProperty('--rx', '0deg');
        btn.style.setProperty('--ry', '0deg');
      });
      btn.addEventListener('click', () => chooseUpgrade(i));
      ui.choices.appendChild(btn);
    });
    showScreen('upgradeScreen');
    sound.play('level');
  }

  function chooseUpgrade(index) {
    if (state !== 'upgrading' || choosingUpgrade || !currentChoices[index]) return;
    choosingUpgrade = true;
    const cards = [...ui.choices.children];
    cards.forEach((card, i) => {
      card.classList.toggle('chosen', i === index);
      card.classList.toggle('dismissed', i !== index);
    });
    sound.play('select');
    setTimeout(() => commitUpgrade(index), 280);
  }

  function commitUpgrade(index) {
    const u = currentChoices[index];
    if (!u) return;
    u.apply();
    player.upgrades[u.id] = (player.upgrades[u.id] || 0) + 1;
    pendingLevels = Math.max(0, pendingLevels - 1);
    burst(player.x, player.y, '#ffc46b', 30, 170);
    ui.upgrade.classList.add('hidden');
    if (pendingLevels > 0) openUpgrade();
    else {
      state = 'playing';
      ui.hud.classList.remove('hidden');
      toast(`${u.name} · 已铭刻`);
    }
    updateHUD();
  }

  function updateWave(dt) {
    if (!currentRoom || currentRoom.type === 'boss') return;
    if (spawnQueue.length || spawns.length || enemies.length) {
      waveDelay = 0.8;
      return;
    }
    waveDelay -= dt;
    if (waveDelay > 0) return;
    if (wave < TOTAL_WAVES) {
      beginWave();
      toast(`第 ${wave} 波来袭`);
    } else {
      clearCurrentRoom();
    }
  }

  function clearFloor() {
    state = 'floorClear';
    player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.3);
    player.shards += 25;
    showScreen('floorScreen');
    sound.play('clear');
    updateHUD();
  }

  function nextFloor() {
    floor++;
    state = 'playing';
    showScreen('playing');
    setupFloor();
  }

  function pauseGame() {
    if (state !== 'playing') return;
    state = 'paused';
    resetInputs();
    showScreen('pauseScreen');
  }

  function resumeGame() {
    if (state !== 'paused') return;
    state = 'playing';
    showScreen('playing');
  }

  function gameOver() {
    if (state === 'gameover') return;
    state = 'gameover';
    player.hp = 0;
    mouse.down = false;
    touch.fire = false;
    $('finalFloor').textContent = floor;
    $('finalKills').textContent = player.kills;
    $('finalTime').textContent = formatTime(runTime);
    showScreen('gameOverScreen');
    sound.play('death');
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const s = rand(speed * 0.25, speed) / 30;
      const life = rand(0.25, 0.65);
      particles.push({ x, y, z: rand(5, 25), vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(20, 95), life, max: life, color, size: rand(2, 5) });
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz -= 180 * dt;
      if (p.z < 0) { p.z = 0; p.vz *= -0.25; }
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const t = floatTexts[i];
      t.life -= dt;
      t.z += dt * 32;
      if (t.life <= 0) floatTexts.splice(i, 1);
    }
  }

  function render() {
    const pp = project(player.x, player.y);
    const targetX = state === 'menu' ? pp.x - 95 : pp.x;
    const targetY = state === 'menu' ? pp.y - 92 : pp.y - 28;
    camX = lerp(camX, targetX, 0.09);
    camY = lerp(camY, targetY, 0.09);
    const sx = shake > 0 ? rand(-shake, shake) : 0;
    const sy = shake > 0 ? rand(-shake, shake) : 0;
    shake *= 0.88;
    if (shake < 0.1) shake = 0;

    ctx.save();
    ctx.translate(W / 2 + sx, H / 2 + sy);
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    const view = {
      left: camX - W / (2 * zoom) - 15,
      right: camX + W / (2 * zoom) + 15,
      top: camY - H / (2 * zoom) - 15,
      bottom: camY + H / (2 * zoom) + 15
    };
    art.water(ctx, layout, worldTime, view);
    ctx.drawImage(terrain.image, terrain.left, terrain.top);
    art.hazards(ctx, hazards);
    const drawables = [];
    const visible = ({ x, y }) => {
      const p = project(x, y);
      return p.x >= view.left - 65 && p.x <= view.right + 65 && p.y >= view.top - 35 && p.y <= view.bottom + 100;
    };
    for (const p of layout.props) {
      if (visible(p)) drawables.push({ depth: p.x + p.y, draw: () => art.prop(ctx, p, layout.chapter) });
    }
    for (const door of layout.doors) {
      if (visible(door)) drawables.push({ depth: door.x + door.y, draw: () => art.gate(ctx, door, layout.chapter, isDoorBlocked(door), seals, worldTime) });
    }
    for (const room of layout.rooms) {
      const center = { x: room.cx, y: room.cy };
      if (room.type === 'seal' && room.cleared && visible(center)) {
        drawables.push({ depth: room.cx + room.cy, draw: () => art.signal(ctx, room, layout.chapter, worldTime) });
      }
    }
    const chest = layout.cache;
    if (visible(chest)) drawables.push({ depth: chest.x + chest.y, draw: () => art.chest(ctx, chest, layout.chapter) });
    for (const s of spawns) drawables.push({ depth: s.x + s.y, draw: () => drawSpawn(s) });
    for (const o of orbs) drawables.push({ depth: o.x + o.y, draw: () => drawOrb(o) });
    for (const e of enemies) drawables.push({ depth: e.x + e.y, draw: () => drawEnemy(e) });
    drawables.push({ depth: player.x + player.y + 0.01, draw: drawPlayer });
    if (exitPortal) drawables.push({ depth: exitPortal.x + exitPortal.y + 0.02, draw: () => art.exit(ctx, exitPortal, layout.chapter, worldTime) });
    drawables.sort((a, b) => a.depth - b.depth);
    drawables.forEach((d) => d.draw());
    drawProjectiles();
    drawMapEffects();
    drawParticles();
    drawFloatTexts();
    ctx.restore();

    drawAmbient();
    drawScreenFog();
    if (state === 'playing' && !touchPointer.matches && mouse.active) drawCrosshair();
    if (enemies.some((e) => e.type === 'boss')) drawBossBar();
    if (!ui.mapPanel.hidden && worldTime >= nextMapFrame) {
      art.minimap(ui.minimap, layout, player, currentRoom, exitPortal);
      nextMapFrame = worldTime + 0.1;
    }
  }

  function poly(points, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function drawMapEffects() {
    for (const effect of mapEffects) {
      const p = project(effect.x, effect.y);
      const t = 1 - effect.life / effect.max;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.strokeStyle = effect.color;
      ctx.lineWidth = 3 * (1 - t) + 1;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, effect.radius * TX * t, effect.radius * TY * t, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }

  function drawSprite(name, x, y, scale = 2, flip = false, alpha = 1, scaleX = 1, scaleY = 1, rotation = 0) {
    window.VaultActors.draw(ctx, name, x, y, scale, flip, alpha, scaleX, scaleY, rotation);
  }

  function drawShadow(x, y, r, lift = 0) {
    const p = project(x, y);
    const scale = clamp(1 - lift * 0.055, 0.62, 1);
    const alpha = clamp(0.34 - lift * 0.018, 0.12, 0.34);
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y + 3));
    ctx.scale(scale, scale * 0.52);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * TX * 1.25);
    g.addColorStop(0, `rgba(0,0,0,${alpha})`);
    g.addColorStop(0.55, `rgba(0,0,0,${alpha * 0.65})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r * TX * 1.25, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawPlayerLegs(x, y, face, swing, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) ctx.scale(-1, 1);
    const leftLift = swing;
    const rightLift = -swing;
    ctx.fillStyle = '#30394a';
    ctx.fillRect(-6, -8 + leftLift, 4, 8 - leftLift);
    ctx.fillRect(3, -8 + rightLift, 4, 8 - rightLift);
    ctx.fillStyle = '#1b2230';
    ctx.fillRect(-7, -1 + leftLift, 6, 4);
    ctx.fillRect(2, -1 + rightLift, 6, 4);
    ctx.fillStyle = '#4a5668';
    ctx.fillRect(-7, -1 + leftLift, 6, 1);
    ctx.fillRect(2, -1 + rightLift, 6, 1);
    ctx.restore();
  }

  function drawPlayer() {
    const p = project(player.x, player.y);
    const aim = getAimAngle();
    const screenAngle = Math.atan2((Math.sin(aim) + Math.cos(aim)) * TY, (Math.cos(aim) - Math.sin(aim)) * TX);
    const bob = player.moving ? Math.sin(worldTime * 15) * 1.2 : Math.sin(worldTime * 3) * 0.4;
    const lean = player.moving ? Math.sin(worldTime * 15) * 0.04 : 0;
    drawShadow(player.x, player.y, 0.42, Math.max(0, -bob));

    for (const g of player.ghosts) {
      const gp = project(g.x, g.y);
      ctx.save();
      ctx.globalAlpha = g.life / g.max * 0.28;
      drawPlayerLegs(gp.x, gp.y + bob, g.face, 0, g.life / g.max * 0.28);
      drawSprite('player', gp.x, gp.y + bob, 2, g.face < 0, 1);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y - 22 + bob));
    ctx.rotate(screenAngle);
    const scarfWave = Math.sin(worldTime * 9) * 4;
    ctx.fillStyle = '#8f3f37';
    ctx.beginPath();
    ctx.moveTo(-4, -4); ctx.lineTo(-20 - (player.moving ? 8 : 0), -2 + scarfWave); ctx.lineTo(-26 - (player.moving ? 10 : 0), 5 + scarfWave); ctx.lineTo(-8, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d36a4d'; ctx.fillRect(-18 - (player.moving ? 6 : 0), -1 + scarfWave, 12, 3);
    ctx.restore();

    const bodyAlpha = player.invuln > 0 && Math.floor(worldTime * 18) % 2 === 0 ? 0.55 : player.hitFlash > 0 ? 0.75 : 1;
    const stepSwing = player.moving ? Math.sin(player.stepPhase) * 3 : 0;
    drawPlayerLegs(p.x, p.y + bob, player.face, stepSwing, bodyAlpha);
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y + bob));
    ctx.rotate(lean);
    drawSprite('player', 0, 0, 2, player.face < 0, bodyAlpha);
    ctx.restore();

    if (player.shield > 0) {
      const pulse = 28 + Math.sin(worldTime * 4) * 2;
      ctx.strokeStyle = 'rgba(120,217,255,.65)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 24, pulse, pulse * 0.78, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(190,240,255,.25)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 24, pulse + 5, (pulse + 5) * 0.78, worldTime, 0, TAU); ctx.stroke();
    }

    ctx.save();
    const shoulderOffsetX = Math.cos(screenAngle + Math.PI / 2) * 5;
    const shoulderOffsetY = Math.sin(screenAngle + Math.PI / 2) * 5;
    ctx.translate(Math.round(p.x + 2 + shoulderOffsetX), Math.round(p.y - 15 + bob + shoulderOffsetY));
    ctx.rotate(screenAngle);
    const recoil = -player.recoil * 5;
    ctx.fillStyle = '#d8b18a'; ctx.fillRect(1 + recoil, -3, 9, 6);
    ctx.fillStyle = '#2a2530'; ctx.fillRect(-5 + recoil, -6, 14, 12);
    ctx.fillStyle = '#6e4a38'; ctx.fillRect(-7 + recoil, -4, 12, 8);
    ctx.fillStyle = '#3b3440'; ctx.fillRect(5 + recoil, -5, 20, 10);
    ctx.fillStyle = '#786a78'; ctx.fillRect(8 + recoil, -4, 16, 3);
    ctx.fillStyle = '#d9b26c'; ctx.fillRect(20 + recoil, -3, 10, 6);
    ctx.fillStyle = '#2b2530'; ctx.fillRect(27 + recoil, -2, 5, 4);
    ctx.fillStyle = '#14121a'; ctx.fillRect(10 + recoil, -9, 8, 4);
    ctx.fillStyle = '#78d9ff'; ctx.fillRect(12 + recoil, -8, 4, 2);
    ctx.fillStyle = '#ff8a3d'; ctx.fillRect(2 + recoil, -2, 4, 4);
    if ((player.upgrades.might || 0) > 0) {
      ctx.fillStyle = '#ffc46b'; ctx.fillRect(0 + recoil, -3, 2, 6);
      ctx.fillStyle = 'rgba(255,138,61,.18)'; ctx.fillRect(-8 + recoil, -8, 12, 16);
    }
    if (player.multishot > 1) {
      ctx.fillStyle = '#3b3440'; ctx.fillRect(7 + recoil, 3, 18, 4);
      ctx.fillStyle = '#d9b26c'; ctx.fillRect(22 + recoil, 3, 7, 3);
    }
    if (player.fireFlash > 0) {
      const flare = 8 + Math.sin(worldTime * 40) * 3;
      ctx.fillStyle = '#ff8a3d'; ctx.fillRect(31 + recoil, -flare / 2, flare * 1.5, flare);
      ctx.fillStyle = '#ffd27a'; ctx.fillRect(31 + recoil, -flare / 3, flare, flare * 0.66);
      ctx.fillStyle = '#fff1b0'; ctx.fillRect(31 + recoil, -2, flare * 0.7, 4);
    }
    ctx.restore();

    if (player.orbitBlades > 0) {
      for (let i = 0; i < player.orbitBlades; i++) {
        const a = worldTime * 2.7 + i * TAU / player.orbitBlades;
        const bp = project(player.x + Math.cos(a) * 1.25, player.y + Math.sin(a) * 1.25);
        ctx.save();
        ctx.translate(Math.round(bp.x), Math.round(bp.y - 15));
        ctx.rotate(a + worldTime * 5);
        ctx.fillStyle = 'rgba(255,138,61,.25)'; ctx.fillRect(-9, -3, 18, 6);
        ctx.fillStyle = '#ffb15c'; ctx.fillRect(-6, -2, 12, 4);
        ctx.fillStyle = '#fff1b0'; ctx.fillRect(-2, -1, 4, 2);
        ctx.restore();
      }
    }
  }

  function drawEnemy(e) {
    const p = project(e.x, e.y);
    const spawnScale = e.spawn > 0 ? clamp(1 - e.spawn / (e.type === 'boss' ? 0.8 : 0.35), 0.1, 1) : 1;
    const sprite = e.type === 'boss' ? (e.bossKind === 'warden' ? 'boss' : e.bossKind) : e.type;
    const floating = ['wraith', 'riftling', 'stalker', 'wisp', 'shaman', 'herald'].includes(e.type);
    const bob = e.type === 'slime' ? Math.abs(Math.sin(worldTime * 7 + e.phase)) * -3 : floating ? Math.sin(worldTime * 5 + e.phase) * 3 : e.type === 'spider' ? Math.sin(worldTime * 18 + e.phase) * 0.8 : Math.sin(worldTime * 8 + e.phase) * 0.9;
    const scale = e.type === 'boss' ? (e.bossKind === 'broodmother' ? 2.5 : e.bossKind === 'colossus' ? 2.7 : 2.8) : e.type === 'brute' || e.type === 'charger' || e.type === 'iceguard' ? 2.4 : e.type === 'summoner' || e.type === 'shaman' ? 2.1 : e.type === 'sentry' ? 2.2 : 2;

    if (e.elite) {
      ctx.save();
      ctx.strokeStyle = `${currentBiome().accent}88`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 25 + Math.sin(worldTime * 4) * 2, 12, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    if (e.windup > 0 || e.explodeTimer > 0) {
      const radius = e.explodeTimer > 0 ? 2.2 : 1.1;
      ctx.save();
      ctx.strokeStyle = e.explodeTimer > 0 ? '#ff9b52' : '#ff6b6b';
      ctx.fillStyle = e.explodeTimer > 0 ? 'rgba(255,120,50,.1)' : 'rgba(255,80,80,.08)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, radius * TX, radius * TY, 0, 0, TAU); ctx.fill(); ctx.stroke();
      if (e.windup > 0) {
        const target = project(player.x, player.y);
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(p.x, p.y - 12); ctx.lineTo(target.x, target.y - 12); ctx.stroke();
      }
      ctx.restore();
    }

    let stretchX = 1;
    let stretchY = 1;
    let tilt = 0;
    if (e.type === 'slime') {
      const squash = Math.sin(worldTime * 7 + e.phase) * 0.12;
      stretchY += squash;
      stretchX -= squash * 0.7;
      if (e.attackAnim > 0) { stretchX *= 1.18; stretchY *= 0.82; }
    } else if (e.type === 'spider') {
      tilt = Math.sin(worldTime * 18 + e.phase) * 0.07;
      if (e.windup > 0) { stretchX = 1.12; stretchY = 0.86; }
      if (e.dashTime > 0) { stretchX = 1.32; stretchY = 0.84; }
    } else if (['charger', 'cinder', 'stalker', 'wisp'].includes(e.type)) {
      tilt = e.type === 'stalker' ? -0.08 : e.type === 'wisp' ? Math.sin(worldTime * 6 + e.phase) * 0.08 : 0;
      if (e.windup > 0) { stretchX = 1.12; stretchY = 0.86; tilt *= 2; }
      if (e.dashTime > 0) { stretchX = 1.34; stretchY = 0.82; tilt *= 1.8; }
    } else if (e.type === 'brute' || e.type === 'iceguard') {
      if (e.windup > 0) { stretchX = 1.1; stretchY = 0.88; }
      if (e.attackAnim > 0) { stretchX *= 1.08; stretchY *= 0.92; }
    } else if (e.type === 'bomber' || e.type === 'sporeling') {
      const pulse = e.explodeTimer > 0 ? 1 + Math.sin(worldTime * 24) * 0.12 : 1;
      stretchX *= pulse; stretchY *= pulse;
    } else if (e.type === 'sentry') {
      if (e.windup > 0) { stretchX = 0.94; stretchY = 1.06; }
      if (e.attackAnim > 0) { stretchX = 1.08; stretchY = 0.94; }
    } else if (e.type === 'shaman') {
      if (e.attackAnim > 0) { stretchY = 1.08; stretchX = 0.94; }
    } else if (floating) {
      stretchY += Math.sin(worldTime * 5 + e.phase) * 0.04;
      tilt = Math.sin(worldTime * 3 + e.phase) * 0.035;
    }
    if (e.type === 'boss') {
      const bossColor = currentBoss().color;
      const aura = ctx.createRadialGradient(p.x, p.y - 20, 4, p.x, p.y - 20, e.phase2 ? 78 : 58);
      aura.addColorStop(0, `${bossColor}33`);
      aura.addColorStop(1, `${bossColor}00`);
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 12, e.phase2 ? 62 : 48, e.phase2 ? 42 : 32, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = `${bossColor}66`;
      ctx.lineWidth = e.phase2 ? 3 : 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 36 + Math.sin(worldTime * 4) * 3, 17, 0, 0, TAU); ctx.stroke();
      if (e.windup > 0) { stretchX = 1.1; stretchY = 0.88; }
      if (e.dashTime > 0) { stretchX = 1.32; stretchY = 0.82; }
      if (e.action === 'enrage') {
        const pulse = 1 + Math.sin(worldTime * 22) * 0.08;
        stretchX *= pulse; stretchY *= pulse;
      }
    }

    if (e.spawn > 0) { stretchX *= spawnScale; stretchY *= spawnScale; }
    ctx.save();
    ctx.globalAlpha = e.spawn > 0 ? 0.35 + spawnScale * 0.65 : 1;
    drawShadow(e.x, e.y, e.r * 1.1, Math.max(0, -bob));
    if (e.hitFlash > 0) ctx.globalAlpha *= 0.65;
    drawSprite(sprite, p.x, p.y + bob, scale, (e.facing || 1) < 0, e.teleportFlash > 0 ? 0.55 : e.hitFlash > 0 ? 0.65 : 1, stretchX, stretchY, tilt);
    ctx.restore();

    if (e.elite) {
      ctx.fillStyle = '#ffd27a';
      poly([[p.x - 7, p.y - 57], [p.x - 4, p.y - 65], [p.x, p.y - 59], [p.x + 4, p.y - 65], [p.x + 7, p.y - 57]], '#ffd27a');
      ctx.font = 'bold 8px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd27a';
      ctx.fillText('ELITE', p.x, p.y - 70);
    }
    if (e.hp < e.maxHp && e.type !== 'boss') {
      const width = ['brute', 'charger', 'iceguard', 'stalker', 'shaman'].includes(e.type) ? 40 : e.elite ? 38 : 28;
      const y = p.y - (e.type === 'boss' ? 62 : e.elite ? 76 : 48);
      ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(Math.round(p.x - width / 2), Math.round(y), width, 4);
      ctx.fillStyle = e.elite ? '#e0a34f' : '#d96655'; ctx.fillRect(Math.round(p.x - width / 2), Math.round(y), width * clamp(e.hp / e.maxHp, 0, 1), 4);
      if (e.maxShield > 0 && e.shield > 0) {
        ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(Math.round(p.x - width / 2), Math.round(y - 5), width, 2);
        ctx.fillStyle = '#83d9ff'; ctx.fillRect(Math.round(p.x - width / 2), Math.round(y - 5), width * clamp(e.shield / e.maxShield, 0, 1), 2);
      }
    }
    if (e.slow > 0) {
      ctx.fillStyle = 'rgba(120,217,255,.55)';
      ctx.fillRect(Math.round(p.x - 8), Math.round(p.y - 3), 3, 3);
      ctx.fillRect(Math.round(p.x + 6), Math.round(p.y - 5), 2, 2);
    }
  }

  function drawSpawn(s) {
    const p = project(s.x, s.y);
    const t = 1 - s.t / s.max;
    ctx.save();
    ctx.globalAlpha = 0.45 + t * 0.45;
    ctx.strokeStyle = currentBiome().accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 24 * (1 - t * 0.5), 12 * (1 - t * 0.5), 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = currentBiome().accent;
    ctx.globalAlpha = 0.08 + t * 0.18;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 20, 10, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawOrb(o) {
    const p = project(o.x, o.y);
    const bob = Math.sin(worldTime * 5 + o.phase) * 3;
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y - 7 + bob));
    ctx.fillStyle = 'rgba(85,214,194,.12)'; ctx.fillRect(-7, -7, 14, 14);
    ctx.fillStyle = '#55d6c2'; ctx.fillRect(-3, -4, 6, 8);
    ctx.fillStyle = '#c9fff5'; ctx.fillRect(-1, -3, 2, 4);
    ctx.restore();
  }

  function drawProjectiles() {
    for (const b of bullets) {
      const p = project(b.x, b.y);
      const a = Math.atan2((b.vy + b.vx) * TY, (b.vx - b.vy) * TX);
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y - 18));
      ctx.rotate(a);
      ctx.fillStyle = b.crit ? 'rgba(255,210,122,.25)' : 'rgba(255,138,61,.2)';
      ctx.fillRect(-15, -4, 25, 8);
      ctx.fillStyle = b.crit ? '#ffd27a' : '#ff9b52';
      ctx.fillRect(-5, -2, 11, 4);
      ctx.fillStyle = '#fff1b0'; ctx.fillRect(1, -1, 5, 2);
      ctx.restore();
    }
    for (const b of enemyBullets) {
      const p = project(b.x, b.y);
      ctx.fillStyle = `${b.color || '#d65a94'}22`; ctx.fillRect(Math.round(p.x - 7), Math.round(p.y - 25), 14, 14);
      ctx.fillStyle = b.color || '#d65a94'; ctx.fillRect(Math.round(p.x - 4), Math.round(p.y - 22), 8, 8);
      ctx.fillStyle = '#ffe7f3'; ctx.fillRect(Math.round(p.x - 2), Math.round(p.y - 20), 3, 3);
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const pp = project(p.x, p.y);
      const x = Math.round(pp.x);
      const y = Math.round(pp.y - p.z);
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawFloatTexts() {
    for (const t of floatTexts) {
      const p = project(t.x, t.y);
      ctx.globalAlpha = clamp(t.life / t.max, 0, 1);
      ctx.font = `bold ${t.size}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,.7)';
      ctx.fillText(t.text, Math.round(p.x + 1), Math.round(p.y - t.z + 1));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(p.x), Math.round(p.y - t.z));
    }
    ctx.globalAlpha = 1;
  }

  function drawAmbient() {
    const biome = currentBiome();
    const weather = ['spore', 'ember', 'snow', 'void'][(floor - 1) % chapters.length];
    ctx.save();
    const count = weather === 'snow' ? 34 : 26;
    for (let i = 0; i < count; i++) {
      const speed = 5 + hash(i, 8) * 12;
      const drift = weather === 'spore' ? Math.sin(worldTime + i) * 12 : weather === 'void' ? Math.cos(worldTime * 0.7 + i) * 18 : 0;
      const x = (hash(i, 3) * W + drift + worldTime * (weather === 'ember' ? 8 : 2) + W) % W;
      const y = (hash(i, 9) * H + (weather === 'ember' || weather === 'void' ? -1 : 1) * worldTime * speed + H * 3) % H;
      ctx.globalAlpha = 0.08 + hash(i, 4) * 0.18;
      ctx.fillStyle = i % 3 === 0 ? biome.accent : weather === 'snow' ? '#d9f2ff' : '#91a3ba';
      const size = weather === 'snow' ? 2 : weather === 'spore' ? 2 : 1;
      ctx.fillRect(Math.round(x), Math.round(y), size, size);
    }
    ctx.restore();
  }

  function drawScreenFog() {
    const biome = currentBiome();
    const radius = Math.max(W, H) * 0.72;
    const fog = ctx.createRadialGradient(W * 0.5, H * 0.48, radius * 0.28, W * 0.5, H * 0.48, radius);
    fog.addColorStop(0, 'rgba(0,0,0,0)');
    fog.addColorStop(0.72, `${biome.fog}55`);
    fog.addColorStop(1, 'rgba(3,10,13,.44)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, W, H);
  }

  function drawCrosshair() {
    const x = Math.round(mouse.x);
    const y = Math.round(mouse.y);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,196,107,.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 9, y); ctx.lineTo(x - 3, y);
    ctx.moveTo(x + 3, y); ctx.lineTo(x + 9, y);
    ctx.moveTo(x, y - 9); ctx.lineTo(x, y - 3);
    ctx.moveTo(x, y + 3); ctx.lineTo(x, y + 9);
    ctx.stroke();
    ctx.fillStyle = '#ffc46b'; ctx.fillRect(x - 1, y - 1, 2, 2);
    ctx.restore();
  }

  function drawBossBar() {
    const boss = enemies.find((e) => e.type === 'boss');
    if (!boss) return;
    const data = currentBoss();
    const width = Math.min(440, W - 50);
    const x = (W - width) / 2;
    const hudTop = ui.floorText.closest('.floor-status').offsetTop;
    const y = H < 500 ? Math.max(74, hudTop + 64) : 100;
    ctx.fillStyle = 'rgba(5,8,15,.88)'; ctx.fillRect(x - 3, y - 3, width + 6, 14);
    ctx.fillStyle = '#241b2b'; ctx.fillRect(x, y, width, 8);
    ctx.fillStyle = data.color; ctx.fillRect(x, y, width * clamp(boss.hp / boss.maxHp, 0, 1), 8);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, y, width * clamp(boss.hp / boss.maxHp, 0, 1), 2);
    ctx.fillStyle = '#f1dbe4'; ctx.font = 'bold 9px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${data.name} · ${data.en}${boss.phase2 ? ' · 狂暴' : ''}`, W / 2, y - 9);
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (rotationBlocked || now - lastFrameTime < FRAME_MS - 0.5) return;
    lastFrameTime = now;
    const frameDt = clamp((now - lastTime) / 1000, 0, 0.1);
    lastTime = now;
    accumulator += frameDt;
    let steps = 0;
    while (accumulator >= SIM_STEP && steps < 6) {
      update(SIM_STEP);
      accumulator -= SIM_STEP;
      steps++;
    }
    if (steps === 6) accumulator = 0;
    render();
  }

  function bindEvents() {
    window.addEventListener('resize', resize);
    portrait.addEventListener('change', resize);
    touchPointer.addEventListener('change', resize);
    document.addEventListener('visibilitychange', resetClock);
    window.addEventListener('keydown', (e) => {
      if (rotationBlocked) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Enter' && state === 'menu') startGame();
      else if (e.code === 'Enter' && state === 'gameover') startGame();
      else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (state === 'playing') pauseGame();
        else if (state === 'paused') resumeGame();
      } else if (state === 'upgrading' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
        chooseUpgrade(Number(e.code.slice(-1)) - 1);
      } else if (state === 'playing' && ['Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) dashRequested = true;
      else if (state === 'playing' && e.code === 'KeyJ') mouse.down = true;
      else if (state === 'playing' && e.code === 'KeyM') toggleMap();
      else if (state === 'playing' && e.code === 'KeyE' && exitPortal && dist2(player, exitPortal) <= 2.5 ** 2) clearFloor();
    });
    window.addEventListener('keyup', (e) => {
      keys.delete(e.code);
      if (e.code === 'KeyJ') mouse.down = false;
    });
    window.addEventListener('blur', () => {
      if (state === 'playing' && !rotationBlocked) pauseGame();
      else resetInputs();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * W / r.width;
      mouse.y = (e.clientY - r.top) * H / r.height;
      mouse.active = true;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      const clickX = (e.clientX - r.left) * W / r.width;
      const clickY = (e.clientY - r.top) * H / r.height;
      if (exitPortal && state === 'playing') {
        const pp = project(exitPortal.x, exitPortal.y);
        const portalScreenX = W / 2 + (pp.x - camX) * zoom;
        const portalScreenY = H / 2 + (pp.y - camY) * zoom;
        if (Math.abs(clickX - portalScreenX) < 32 * zoom && clickY >= portalScreenY - 67 * zoom && clickY <= portalScreenY + 14 * zoom) {
          if (dist2(player, exitPortal) <= 2.5 ** 2) clearFloor();
          else toast('走近下层入口');
          return;
        }
      }
      if (e.pointerType === 'touch') return;
      sound.init();
      mouse.down = true;
      mouse.active = true;
      mouse.x = clickX;
      mouse.y = clickY;
    });
    window.addEventListener('pointerup', () => { mouse.down = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    ui.mapButton.addEventListener('click', toggleMap);
    $('startBtn').addEventListener('click', startGame);
    $('guideStartBtn').addEventListener('click', beginFromGuide);
    $('retryBtn').addEventListener('click', startGame);
    $('restartBtn').addEventListener('click', startGame);
    $('pauseBtn').addEventListener('click', pauseGame);
    $('resumeBtn').addEventListener('click', resumeGame);
    $('nextFloorBtn').addEventListener('click', nextFloor);
    ui.autoFireBtn.addEventListener('click', () => {
      autoFire = !autoFire;
      ui.autoFireBtn.classList.toggle('active', autoFire);
      toast(autoFire ? '自动射击已开启' : '自动射击已关闭');
    });
    const toggleSound = () => {
      sound.enabled = !sound.enabled;
      $('soundBtnMenu').textContent = sound.enabled ? '♪' : '×';
      $('soundBtnMenu').style.color = sound.enabled ? '' : '#e45757';
    };
    $('soundBtnMenu').addEventListener('click', toggleSound);

    ui.joystick.addEventListener('pointerdown', (e) => {
      if (state !== 'playing' || rotationBlocked || joystickPointer !== null) return;
      e.preventDefault();
      joystickPointer = e.pointerId;
      ui.joystick.setPointerCapture(e.pointerId);
      updateJoystick(e);
    });
    ui.joystick.addEventListener('pointermove', (e) => {
      if (e.pointerId === joystickPointer) updateJoystick(e);
    });
    const endJoystick = (e) => {
      if (e.pointerId !== joystickPointer) return;
      joystickPointer = null;
      touch.x = 0;
      touch.y = 0;
      ui.joystickKnob.style.transform = 'translate(0,0)';
    };
    ui.joystick.addEventListener('pointerup', endJoystick);
    ui.joystick.addEventListener('pointercancel', endJoystick);
    ui.joystick.addEventListener('lostpointercapture', endJoystick);

    ui.fireBtn.addEventListener('pointerdown', (e) => {
      if (state !== 'playing' || rotationBlocked || firePointer !== null) return;
      e.preventDefault();
      firePointer = e.pointerId;
      ui.fireBtn.setPointerCapture(e.pointerId);
      touch.fire = true;
      ui.fireBtn.classList.add('pressed');
    });
    const endFire = (e) => {
      if (e.pointerId !== firePointer) return;
      firePointer = null;
      touch.fire = false;
      ui.fireBtn.classList.remove('pressed');
    };
    ui.fireBtn.addEventListener('pointerup', endFire);
    ui.fireBtn.addEventListener('pointercancel', endFire);
    ui.fireBtn.addEventListener('lostpointercapture', endFire);
    ui.dashBtn.addEventListener('pointerdown', (e) => {
      if (state !== 'playing' || rotationBlocked) return;
      e.preventDefault();
      dashRequested = true;
      ui.dashBtn.classList.add('pressed');
      setTimeout(() => ui.dashBtn.classList.remove('pressed'), 120);
    });
  }

  function updateJoystick(e) {
    const r = ui.joystick.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const max = r.width * 0.32;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    touch.x = dx / max;
    touch.y = dy / max;
    ui.joystickKnob.style.transform = `translate(${dx}px,${dy}px)`;
  }

  function toggleMap() {
    ui.mapPanel.hidden = !ui.mapPanel.hidden;
    ui.mapButton.setAttribute('aria-expanded', String(!ui.mapPanel.hidden));
    nextMapFrame = 0;
  }

  resize();
  bindEvents();
  loadMap();
  if (touchLike()) toggleMap();
  updateHUD();
  requestAnimationFrame(loop);
})();
