(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const TAU = Math.PI * 2;
  const TX = 26;
  const TY = 13;
  const LIMIT = 54;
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
  const currentBoss = () => BOSSES[(Math.ceil(floor / 3) - 1) % BOSSES.length];

  class Sound {
    constructor() {
      this.enabled = true;
      this.ctx = null;
      this.noiseBuffer = null;
      this.lastImpact = -1;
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
    texture(duration, center, volume) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      if (!this.noiseBuffer) {
        const frames = Math.ceil(this.ctx.sampleRate * 0.2);
        this.noiseBuffer = this.ctx.createBuffer(1, frames, this.ctx.sampleRate);
        const samples = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      const from = this.ctx.currentTime;
      const source = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter(), gain = this.ctx.createGain();
      source.buffer = this.noiseBuffer;
      filter.type = 'bandpass';
      filter.frequency.value = center;
      filter.Q.value = 0.72;
      gain.gain.setValueAtTime(volume, from);
      gain.gain.exponentialRampToValueAtTime(0.0001, from + duration);
      source.connect(filter).connect(gain).connect(this.ctx.destination);
      source.start(from);
      source.stop(from + duration);
    }

    weapon(id, blocked) {
      if (blocked) { this.tone(180, 0.038, 'triangle', 0.02, -40); return; }
      if (id === 1) {
        this.texture(0.11, 720, 0.14);
        this.tone(126, 0.09, 'triangle', 0.09, -72);
      } else if (id === 2) {
        this.texture(0.095, 1930, 0.11);
        this.tone(250, 0.12, 'triangle', 0.075, -150);
      } else {
        this.texture(0.058, 1320, 0.093);
        this.tone(177, 0.062, 'triangle', 0.073, -101);
      }
    }

    impact(kind) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx || this.ctx.currentTime - this.lastImpact < 0.038) return;
      this.lastImpact = this.ctx.currentTime;
      if (kind === 'shield') {
        this.tone(784, 0.095, 'triangle', 0.045, -250);
        this.texture(0.061, 2400, 0.06);
      } else if (kind === 'heavy') {
        this.tone(142, 0.11, 'triangle', 0.08, -67);
        this.texture(0.085, 970, 0.11);
      } else {
        this.tone(153, 0.048, 'triangle', 0.038, -55);
        this.texture(0.043, 1180, 0.05);
      }
    }

    play(name) {
      if (!this.enabled) return;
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
  let baseZoom = 1;
  let state = 'menu';
  let floor = 1;
  let wave = 0;
  let announcedLayout;
  let bannerTimer;
  const WEAPONS = [
    { name: '铜芯步枪', count: 1, rate: 1, damage: 1, speed: 1, spread: 0.12, length: 0.78, color: '#ffc269' },
    { name: '裂火霰铳', count: 4, rate: 1.95, damage: 0.52, speed: 0.82, spread: 0.18, length: 0.63, color: '#ff9973' },
    { name: '弧光长铳', count: 1, rate: 1.68, damage: 2.05, speed: 1.32, spread: 0.09, length: 0.97, color: '#8decff' }
  ];
  const equipped = () => WEAPONS[player.weapon];
  let runTime = 0;
  let worldTime = 0;
  let lastTime = performance.now();
  let accumulator = 0;
  const SIM_STEP = 1 / 60;
  const MAX_FPS = 120;
  const FRAME_MS = 1000 / MAX_FPS;
  let lastFrameTime = 0;
  let waveDelay = 0;
  let pendingLevels = 0;
  let currentChoices = [];
  let choosingUpgrade = false;
  let toastTimer = 0;
  let shake = 0;
  let cameraKickX = 0, cameraKickY = 0;
  let hitStop = 0, hitStopReset = 0;
  let impacts = [];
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
  let fadingActors = [];
  let bullets = [];
  let enemyBullets = [];
  let orbs = [];
  let particles = [];
  let floatTexts = [];
  let spawns = [];
  let layout;
  let recentRoute;
  let terrain;
  let currentRoom = null;
  let roomsCleared = 0;
  let lastRareFloor = -2;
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
      recoil: 0, ghostCd: 0, ghosts: [], stepPhase: 0, posePace: 0, dashBlend: 0, travelX: 0, travelY: 0,
      weapon: 0, arsenal: [0], aim: 0, aimPose: 0, blessing: null, ward: false, emberShots: 0, upgrades: {}
    };
  }

  function resize() {
    const bounds = ui.app.getBoundingClientRect();
    W = Math.max(1, Math.round(bounds.width));
    H = Math.max(1, Math.round(bounds.height));
    const pixelsWide = W;
    const pixelsHigh = H;
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
      ctx.imageSmoothingEnabled = false;
    }
    if (touchLike() && W > H) baseZoom = clamp(Math.min(W / 760, H / 390), 0.76, 1.35);
    else baseZoom = clamp(Math.min(W / 760, H / 430), 1.25, 1.9);
    zoom = baseZoom;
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
    if (name !== 'playing') hideRegionBanner();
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

  function dashCooldown() {
    return 2.2 * (1 - (player.upgrades.dash || 0) * 0.16) * (player.blessing?.id === 'wind' ? 0.75 : 1);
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
    const remaining = wavePending();
    ui.waveText.textContent = exitPortal ? '前往下层入口' : bossDefeated ? '下层入口正在开启' : currentRoom
      ? currentRoom.type === 'boss' ? currentRoom.name : currentRoom.timer
        ? `${currentRoom.name} · ${Math.ceil(currentRoom.timer.remaining)} 秒`
        : wave === 0 ? `${currentRoom.name} · 共 ${currentRoom.waveCount} 波`
          : remaining ? `第 ${wave}/${currentRoom.waveCount} 波 · 剩余 ${remaining}`
            : wave < currentRoom.waveCount ? `第 ${wave + 1}/${currentRoom.waveCount} 波准备中` : '战斗结束 · 开门中'
      : layout.guard.cleared ? `前往${layout.endGate.room.name}` : `探索下一间 · 已清理 ${roomsCleared} 间`;
    ui.waveDots.forEach((dot, i) => {
      const fighting = currentRoom && currentRoom.type !== 'boss' && !currentRoom.timer;
      dot.hidden = !fighting || i >= currentRoom.waveCount;
      dot.classList.toggle('active', Boolean(fighting && i === wave - 1 && remaining));
      dot.classList.toggle('done', Boolean(fighting && (i < wave - 1 || (i === wave - 1 && !remaining))));
    });
    const weaponButton = $('weaponBtn');
    weaponButton.textContent = equipped().name;
    weaponButton.disabled = player.arsenal.length < 2;

    const blessing = $('blessingStatus');
    const blessingName = player.blessing ? player.blessing.name + (player.blessing.id === 'ward' && player.ward ? ' ◈' : '') : '';
    if (blessing.textContent !== blessingName) blessing.textContent = blessingName;
    blessing.hidden = !blessingName;
    const cd = clamp(player.dashCd / dashCooldown(), 0, 1);
    ui.dashSkill.querySelector('i').style.transform = `scaleX(${1 - cd})`;
  }

  function startGame() {
    if (rotationBlocked) return;
    sound.init();
    resetClock();
    resetInputs();
    player = createPlayer();
    floor = 1;
    lastRareFloor = -2;
    runTime = 0;
    pendingLevels = 0;
    autoFire = true;
    ui.autoFireBtn.classList.add('active');
    const showGuide = touchLike() && !mobileGuideSeen;
    state = showGuide ? 'guide' : 'playing';
    showScreen(showGuide ? 'mobileGuide' : 'playing');
    setupFloor();
    if (showGuide) return;
    toast('进入战斗房 · 清敌后打开出口');
  }

  function beginFromGuide() {
    mobileGuideSeen = true;
    state = 'playing';
    showScreen('playing');
    showRegionBanner();
    toast('左侧移动 · 右侧射击与冲刺');
  }

  function hideRegionBanner() {
    clearTimeout(bannerTimer);
    ui.regionBanner.classList.remove('show');
  }

  function showRegionBanner() {
    if (announcedLayout === layout || state !== 'playing') return;
    hideRegionBanner();
    announcedLayout = layout;
    const biome = currentBiome();
    ui.regionBanner.innerHTML = `<small>REGION 0${(floor - 1) % chapters.length + 1}</small><strong>${biome.name}</strong><span>${biome.en}</span><em>${layout.routeName}</em>`;
    ui.regionBanner.style.setProperty('--region-accent', biome.accent);
    ui.regionBanner.classList.add('show');
    bannerTimer = setTimeout(hideRegionBanner, 2800);
  }

  function setupFloor() {
    wave = 0;
    currentRoom = null;
    roomsCleared = 0;
    bossDefeated = false;
    bossDeathTimer = 0;
    exitPortal = null;
    enemies = [];
    fadingActors = [];
    bullets = [];
    enemyBullets = [];
    orbs = [];
    particles = [];
    floatTexts = [];
    spawns = [];
    hazards = [];
    mapEffects = [];
    impacts = [];
    hitStop = hitStopReset = 0;
    cameraKickX = cameraKickY = 0;
    toastTimer = 0;
    ui.toast.classList.remove('show');
    player.vx = 0;
    player.vy = 0;
    player.dashTime = 0;
    player.posePace = 0;
    player.dashBlend = 0;
    player.travelX = player.travelY = 0;
    player.ghosts = [];
    player.inSpore = false;
    player.invuln = 1;
    lastLockedHint = -10;
    loadMap();
    showRegionBanner();
    updateHUD();
  }

  function loadMap() {
    layout = window.VaultMap.create(floor, undefined, recentRoute, floor - lastRareFloor > 1);
    if (layout.rare && state !== 'menu') lastRareFloor = floor;
    recentRoute = layout.routeName;
    terrain = art.bake(layout);
    player.x = layout.spawn.x;
    player.y = layout.spawn.y;
    const p = project(player.x, player.y);
    camX = p.x;
    camY = p.y - 26;
    nextMapFrame = 0;
  }

  function roomAt(x, y) {
    return layout.rooms.find((room) => Math.abs(x - room.cx) < room.rx - 0.65 && Math.abs(y - room.cy) < room.ry - 0.65);
  }

  function clampToCurrentRoom(entity, pad = 0.45) {
    if (!currentRoom) return;
    entity.x = clamp(entity.x, currentRoom.cx - currentRoom.rx + pad, currentRoom.cx + currentRoom.rx - pad);
    entity.y = clamp(entity.y, currentRoom.cy - currentRoom.ry + pad, currentRoom.cy + currentRoom.ry - pad);
  }

  function enterRoom(room) {
    currentRoom = room;
    if (player.blessing?.id === 'ward') player.ward = true;
    wave = 0;
    waveDelay = 0.65;
    bullets = [];
    enemyBullets = [];
    if (room.type === 'boss') {
      const door = layout.endGate;
      const dx = Math.sign(room.cx - door.x);
      const dy = Math.sign(room.cy - door.y);
      spawns.push({ x: room.cx + dx * 2.1, y: room.cy + dy * 2.1, type: 'boss', t: 1.1, max: 1.1 });
      toast(`${currentBoss().name}苏醒了`);
    } else if (room.event?.type === 'survival') {
      room.timer = { remaining: 15, pulse: 0.65, pulses: 0, color: room.event.color };
      toast('熔钟已启动 · 躲开熔印，坚持 15 秒');
    } else if (room.mode?.id === 'duel') {
      toast(`精英室 · 第 ${room.waveCount} 波精英登场`);
    } else if (room.mode?.id === 'crossfire') {
      room.pulse = 1.45;
      room.pulses = 0;
      toast('炮位 · 消灭守卫并避开炮线');
    } else {
      toast(`${room.name} · 击败 ${room.waveCount} 波守卫`);
    }
  }

  function clearCurrentRoom() {
    const room = currentRoom;
    room.cleared = true;
    currentRoom = null;
    if (room.type === 'combat') roomsCleared++;
    else room.event.open = true;
    for (const door of layout.doors) {
      if (door.room !== room) continue;
      addMapEffect('ring', door.x, door.y, 0.43, 0.43, 0.75, currentBiome().accent);
    }
    hazards = [];
    enemyBullets = [];
    player.shards += room.type === 'combat' ? 9 : 30;
    player.hp = Math.min(player.maxHp, player.hp + 8);
    for (let i = 0; i < 5; i++) orbs.push({ x: room.cx + rand(-1.4, 1.4), y: room.cy + rand(-1.4, 1.4), xp: 4, life: 30, phase: rand(0, TAU) });
    burst(room.cx, room.cy, currentBiome().accent, 28, 130);
    toast(room.type === 'special' ? `${room.name}完成 · 余烬 +30` :
      room === layout.guard ? `${layout.endGate.room.name}已开放` : '战斗结束 · 门已打开');
    sound.play('clear');
  }

  function isDoorBlocked(door) {
    return (door === layout.endGate && !layout.guard.cleared) || (door.room === currentRoom && !door.room.cleared);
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
    return layout.covers.some(cover => segmentDist2(ax, ay, bx, by, cover.x, cover.y) < cover.r ** 2) ||
      layout.doors.some((door) => isDoorBlocked(door) && segmentCrosses(ax, ay, bx, by, ...doorEnds(door)));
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
    return !layout.covers.some(cover => (cover.x - x) ** 2 + (cover.y - y) ** 2 < (cover.r + radius) ** 2) &&
      !layout.doors.some((door) => isDoorBlocked(door) && segmentDist2(...doorEnds(door), x, y) < radius * radius);
  }

  function wavePending() {
    return spawns.length + enemies.length;
  }

  function beginWave() {
    const room = currentRoom;
    const rng = room.rng;
    wave++;
    const mode = room.mode?.id;
    const duel = mode === 'duel';
    const crossfire = mode === 'crossfire';
    const ambush = room.event?.type === 'ambush';
    const last = wave === room.waveCount;
    const wide = room.rx + room.ry >= 16;
    const count = duel ? (last ? 6 : 4 + wave) : ambush ? 6 + wave : crossfire ? 6 + Number(wide) + Number(last) :
      Math.min(13, 5 + Math.min(3, Math.floor((floor - 1) / 3)) + Math.min(3, wave - 1) + Number(wide) + Math.floor(rng() * 2));
    const themed = ['sporeling', 'cinder', 'iceguard', 'riftling'][(floor - 1) % chapters.length];
    const decks = [
      ['slime', 'spider', 'wraith', 'slime', 'archer', 'stalker'],
      ['archer', 'wisp', 'spider', 'sentry', 'charger', 'archer'],
      ['charger', 'brute', 'bomber', 'stalker', 'cinder', 'spider'],
      ['wraith', 'riftling', 'wisp', 'stalker', 'slime', 'archer'],
      ['iceguard', 'slime', 'archer', 'shaman', 'spider', 'summoner']
    ];
    const offset = (room.encounter + wave - 1) % decks.length;
    const deck = crossfire ? ['sentry', 'slime', 'archer', 'stalker', 'wisp', 'spider'] : decks[offset];
    const support = ['shaman', 'iceguard', 'summoner'];
    const firstSide = Math.floor(rng() * 4);
    const formation = offset % 3;
    const points = [];
    for (let i = 0; i < count; i++) {
      let type = deck[i % deck.length];
      if (i === 4) type = themed;
      else if (i === count - 2 && floor >= 3 && wave > 1) type = support[offset % support.length];
      else if (floor < 3 && (type === 'shaman' || type === 'summoner')) type = 'wraith';
      const elite = last && i === count - 1 && (duel || ambush || floor >= 3);
      if (elite && duel) type = 'brute';
      if (elite && ambush) type = 'charger';
      const rank = elite ? 'elite' : i === count - 2 || (wave > 1 && i === 1) ? 'empowered' : 'normal';
      const side = (firstSide + (formation === 0 ? i : formation === 1 ? (i % 2) * 2 : Math.floor(i / 2))) % 4;
      const point = wavePosition(room, side, points);
      points.push(point);
      const secondGroup = i >= Math.ceil(count * 0.67);
      spawns.push({ ...point, type, rank, t: 0.58 + (secondGroup ? 0.63 : 0) + i % 3 * 0.055, max: 0.58 });
    }
    if (mode === 'hold' && wave > 1) roomLane(wave, '#e9b780', 10 + floor, 1.05);
    if (crossfire) room.pulse = 1.2;
    updateHUD();
  }

  function wavePosition(room, side, reserved) {
    let best, score = -Infinity;
    for (let attempt = 0; attempt < 16; attempt++) {
      const point = edgePosition(room, (side + Math.floor(attempt / 5)) % 4);
      if (!canStandAt(point.x, point.y, 0.59)) continue;
      const safe = Math.min(3.6, Math.sqrt(dist2(point, player)));
      const spacing = reserved.reduce((distance, other) => Math.min(distance, Math.sqrt(dist2(point, other))), 3.6);
      const rating = Math.min(safe - 0.9, spacing);
      if (rating > score) { score = rating; best = point; }
    }
    return best ?? { x: room.cx, y: room.cy };
  }

  function edgePosition(room, side) {
    const dx = (room.rng() * 2 - 1) * (room.rx - 1.2);
    const dy = (room.rng() * 2 - 1) * (room.ry - 1.2);
    const x = side === 1 ? room.rx - 1 : side === 3 ? 1 - room.rx : dx;
    const y = side === 0 ? 1 - room.ry : side === 2 ? room.ry - 1 : dy;
    return { x: room.cx + x, y: room.cy + y };
  }

  function spawnEnemy(type, x, y, rank = 'normal', owner) {
    const elite = rank === 'elite';
    const empowered = rank === 'empowered';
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
    const eliteScale = elite ? 2.15 : empowered ? 1.48 : 1;
    const hpScale = type === 'boss' ? 1 + Math.max(0, floor / 5 - 1) * 0.18 : scale;
    const hp = base.hp * hpScale * eliteScale;
    const baseShield = type === 'iceguard' ? 35 * scale : 0;
    const spawnPoint = { x, y };
    clampToCurrentRoom(spawnPoint, base.r + 0.28);
    x = spawnPoint.x;
    y = spawnPoint.y;
    enemies.push({
      type, x, y, owner, hp, maxHp: hp, speed: base.speed * (1 + (floor - 1) * 0.012) * (eliteKind === 'swift' ? 1.2 : empowered ? 1.16 : 1),
      damage: base.damage * (1 + (floor - 1) * 0.08) * (elite ? 1.35 : empowered ? 1.2 : 1), r: base.r + (elite ? 0.1 : empowered ? 0.05 : 0), xp: Math.round(base.xp * (elite ? 3 : empowered ? 1.5 : 1)),
      phase: rand(0, TAU), hitFlash: 0, slow: 0, shootCd: rand(0.8, 1.8), bladeCd: 0,
      facing: 1, attackAnim: 0, teleportFlash: 0,
      vx: 0, vy: 0, spawn: type === 'boss' ? 0.8 : 0.35,
      elite, rank, eliteKind, eliteCd: 4.5,
      shield: Math.max(baseShield, eliteKind === 'shielded' ? 55 * scale : 0), maxShield: Math.max(baseShield, eliteKind === 'shielded' ? 55 * scale : 0),
      bossKind: type === 'boss' ? boss.kind : null, attackCd: 1.4, specialCd: 4.5, patternCd: rand(2.45, 4.1),
      windup: 0, dashTime: 0, dashX: 0, dashY: 0, summonCd: 2.5, explodeTimer: 0,
      phase2: false, combo: 0
    });
  }

  function update(dt) {
    worldTime += dt;
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) ui.toast.classList.remove('show');
    }
    updateParticles(dt);
    const damping = Math.exp(-dt * 17);
    shake *= damping;
    cameraKickX *= damping;
    cameraKickY *= damping;
    if (state !== 'playing') return;
    hitStopReset = Math.max(0, hitStopReset - dt);
    if (hitStop > 0) {
      hitStop = Math.max(0, hitStop - dt);
      return;
    }

    runTime += dt;
    if (bossDefeated && !exitPortal) {
      bossDeathTimer -= dt;
      if (bossDeathTimer <= 0) {
        const room = layout.endGate.room;
        const door = layout.endGate;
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
      if (room && !room.cleared) {
        if (room.type === 'exit' && layout.guard.cleared) {
          room.cleared = true;
          exitPortal = { x: room.cx, y: room.cy };
        } else if (room.type === 'combat' || (room.type === 'boss' && layout.guard.cleared) ||
          ['ambush', 'survival'].includes(room.event?.type)) enterRoom(room);
      }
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
    player.recoil *= Math.exp(-dt * 10.75);
    player.ghostCd = Math.max(0, player.ghostCd - dt);

    for (let i = player.ghosts.length - 1; i >= 0; i--) {
      player.ghosts[i].life -= dt;
      if (player.ghosts[i].life <= 0) player.ghosts.splice(i, 1);
    }

    if (dashRequested) {
      dashRequested = false;
      const dashMax = dashCooldown();
      if (player.dashCd <= 0) {
        let dx = mx, dy = my;
        if (Math.hypot(dx, dy) < 0.1) {
          const a = resolveAim(mouse.active).angle;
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
        player.ghosts.push({ x: player.x, y: player.y, life: 0.19, max: 0.19, face: player.face, phase: player.stepPhase, aimPose: player.aimPose, travelX: player.travelX, travelY: player.travelY });
        player.ghostCd = 0.035;
      }
      if (Math.random() < 0.8) particles.push({ x: player.x, y: player.y, z: 12, vx: 0, vy: 0, vz: 0, life: 0.25, max: 0.25, color: '#ff8a3d', size: 5, screen: true });
    } else {
      const moveSpeed = player.speed * (player.inSpore ? 0.82 : currentRoom ? 1 : 1.18);
      player.vx = mx * moveSpeed;
      player.vy = my * moveSpeed;
    }
    const oldX = player.x, oldY = player.y;
    movePlayer(player.vx * dt, player.vy * dt);
    const dx = player.x - oldX, dy = player.y - oldY;
    const distance = Math.hypot(dx, dy);
    const dashing = player.dashTime > 0;
    const gait = dashing ? 0 : clamp(distance / (dt * player.speed), 0, 1);
    player.posePace = lerp(player.posePace, gait, Math.min(1, dt * (gait ? 17 : 15)));
    player.dashBlend = lerp(player.dashBlend, dashing ? 1 : 0, Math.min(1, dt * (dashing ? 25 : 13)));
    const stepVector = project(dx, dy);
    const stepLength = Math.hypot(stepVector.x, stepVector.y);
    const smooth = Math.min(1, dt * 18);
    player.travelX = lerp(player.travelX, stepLength > 0.001 ? stepVector.x / stepLength : 0, smooth);
    player.travelY = lerp(player.travelY, stepLength > 0.001 ? stepVector.y / stepLength : 0, smooth);
    const phase = player.stepPhase + (dashing ? 0 : distance * 3.05);
    if (gait > 0.2 && Math.floor(phase / Math.PI) !== Math.floor(player.stepPhase / Math.PI)) {
      const foot = Math.floor(phase / Math.PI) % 2 ? -1 : 1;
      particles.push({ x: player.x - dx * 1.4 + foot * 0.11, y: player.y - dy * 1.4 - foot * 0.11,
        z: 1, vx: -dx * 4, vy: -dy * 4, vz: 16, life: 0.21, max: 0.21, color: currentBiome().stone[2], size: 2 });
    }
    player.stepPhase = phase % TAU;

    if (player.maxShield > 0 && player.shield < player.maxShield) {
      player.shieldTimer -= dt;
      if (player.shieldTimer <= 0) {
        player.shield = player.maxShield;
        player.shieldTimer = 14;
        burst(player.x, player.y, '#78d9ff', 10, 70);
      }
    }

    player.fireCd -= dt;
    const manual = mouse.down || touch.fire;
    const aim = resolveAim(manual && mouse.active);
    player.aim = aim.angle;
    const turn = Math.atan2(Math.sin(player.aim - player.aimPose), Math.cos(player.aim - player.aimPose));
    player.aimPose += turn * Math.min(1, dt * (manual ? 29 : 18));
    if (player.fireCd <= 0 && (manual || (autoFire && aim.target))) shoot(aim.angle);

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
    const lock = layout.endGate;
    if (!layout.guard.cleared && worldTime - lastLockedHint > 3 && dist2(player, lock) < 1.55 ** 2) {
      lastLockedHint = worldTime;
      toast('出口锁着 · 清理前一间战斗房');
    }
  }

  function resolveAim(pointerAim) {
    if (pointerAim) {
      const sx = (mouse.x - W / 2) / zoom + camX;
      const sy = (mouse.y - H / 2) / zoom + camY;
      const wx = (sx / TX + sy / TY) / 2;
      const wy = (sy / TY - sx / TX) / 2;
      return { angle: Math.atan2(wy - player.y, wx - player.x) };
    }
    let target;
    let nearest = 14 ** 2;
    for (const e of enemies) {
      const d = dist2(player, e);
      if (d >= nearest || e.spawn > 0 || bulletHitsWall(player.x, player.y, e.x, e.y)) continue;
      let clear = true;
      const steps = Math.ceil(Math.sqrt(d));
      for (let i = 1; i < steps; i++) {
        if (!layout.has(lerp(player.x, e.x, i / steps), lerp(player.y, e.y, i / steps))) {
          clear = false;
          break;
        }
      }
      if (clear) { nearest = d; target = e; }
    }
    if (!target) {
      const moving = Math.hypot(player.vx, player.vy) > 0.1;
      if (!moving && mouse.active) return resolveAim(true);
      return { angle: moving ? Math.atan2(player.vy, player.vx) : player.aim };
    }
    const travel = Math.sqrt(nearest) / (player.bulletSpeed * equipped().speed);
    const tx = target.x + target.vx * travel * 0.7;
    const ty = target.y + target.vy * travel * 0.7;
    return { target, angle: Math.atan2(ty - player.y, tx - player.x) };
  }

  function cycleWeapon() {
    if (state !== 'playing' || player.arsenal.length < 2) return;
    const index = player.arsenal.indexOf(player.weapon);
    player.weapon = player.arsenal[(index + 1) % player.arsenal.length];
    toast(`已装备 · ${equipped().name}`);
    updateHUD();
  }

  function shoot(base) {
    const weapon = equipped();
    const count = player.multishot + weapon.count - 1;
    const muzzleX = player.x + Math.cos(base) * weapon.length;
    const muzzleY = player.y + Math.sin(base) * weapon.length;
    const blocked = bulletHitsWall(player.x, player.y, muzzleX, muzzleY);
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * weapon.spread;
      const crit = Math.random() < player.crit;
      if (blocked) break;
      bullets.push({
        x: muzzleX, y: muzzleY, px: player.x, py: player.y,
        vx: Math.cos(a) * player.bulletSpeed * weapon.speed, vy: Math.sin(a) * player.bulletSpeed * weapon.speed,
        life: player.weapon === 1 ? 0.58 : 1.35, damage: player.damage * weapon.damage * (crit ? 1.8 : 1), crit,
        pierce: player.pierce + (player.weapon === 2 ? 1 : 0), hit: new Set(),
        r: crit ? 0.13 : 0.09, color: weapon.color
      });
    }
    if (!blocked && player.blessing?.id === 'ember' && ++player.emberShots % 4 === 0) {
      for (const spread of [-0.29, 0.29]) {
        const angle = base + spread;
        bullets.push({ x: muzzleX, y: muzzleY, px: player.x, py: player.y,
          vx: Math.cos(angle) * player.bulletSpeed, vy: Math.sin(angle) * player.bulletSpeed,
          life: 0.7, damage: player.damage * 0.55, crit: false, pierce: 0, hit: new Set(), r: 0.12, color: '#ffbf7c' });
      }
      addMapEffect('ring', player.x, player.y, 0.26, 0.26, 0.85, '#ffbf7c');
    }
    player.fireCd = player.fireRate * weapon.rate;
    player.fireFlash = blocked ? 0 : player.weapon === 1 ? 0.12 : 0.086;
    player.recoil = blocked ? 0.24 : player.weapon === 1 ? 1.33 : player.weapon === 2 ? 1.13 : 0.9;
    if (!blocked) {
      const heft = player.weapon === 1 ? 3.7 : player.weapon === 2 ? 2.8 : 1.55;
      cameraImpulse(Math.cos(base), Math.sin(base), heft);
      if (player.weapon !== 2) {
        const eject = base + Math.PI * 0.5;
        particles.push({ x: player.x - Math.cos(base) * 0.16, y: player.y - Math.sin(base) * 0.16,
          z: 24, vx: Math.cos(eject) * 1.8, vy: Math.sin(eject) * 1.8, vz: 34, life: 0.33, max: 0.33,
          color: '#debd7e', size: 3, casing: true });
      }
    }
    sound.weapon(player.weapon, blocked);
  }

  function updateInteractables(dt) {
    player.inSpore = false;
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      if (h.type === 'line' || h.type === 'beamAfter') {
        h.remaining -= dt;
        if (h.remaining <= 0) {
          hazards.splice(i, 1);
          if (h.type === 'line' && h.damage) {
            hazards.push({ ...h, type: 'beamAfter', remaining: 0.24, max: 0.24 });
            if (player.invuln <= 0 && segmentDist2(h.x, h.y, h.to.x, h.to.y, player.x, player.y) < (h.r + player.r * 0.4) ** 2) {
              hurtPlayer(h.damage, player.x - h.x, player.y - h.y);
            }
          }
        }
      } else if (h.type === 'strike') {
        h.remaining -= dt;
        if (h.remaining <= 0) {
          hazards.splice(i, 1);
          addMapEffect('ring', h.x, h.y, 0.4, 0.4, h.r, h.color);
          burst(h.x, h.y, h.color, 13, 100);
          if (h.damage && dist2(player, h) < h.r ** 2 && player.invuln <= 0) hurtPlayer(h.damage, player.x - h.x, player.y - h.y);
          if (h.patch) hazards.push({ type: 'patch', x: h.x, y: h.y, r: h.r, color: h.color, remaining: h.patch });
        }
      } else if (h.type === 'patch') {
        h.remaining -= dt;
        if (h.remaining <= 0) hazards.splice(i, 1);
        else if (dist2(player, h) < h.r ** 2) player.inSpore = true;
      } else if (h.type === 'vent' || h.type === 'iceSpike') {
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

    const event = roomAt(player.x, player.y)?.event;
    if (!event || event.open || ['ambush', 'survival'].includes(event.type)) return;
    if (event.choices) {
      const choice = event.choices.find(item => dist2(player, item) < 0.78 ** 2);
      if (!choice) return;
      event.choice = choice.id;
      player.blessing = { id: choice.id, name: choice.name };
      player.ward = false;
      player.emberShots = 0;
      if (choice.id === 'wind') player.dashCd = Math.min(player.dashCd, dashCooldown());
      event.open = true;
      event.room.cleared = true;
      burst(choice.x, choice.y, choice.color, 24, 130);
      toast(`${choice.name} · ${choice.hint}`);
      sound.play('clear');
      return;
    }
    if (event.wick && !event.wick.taken) {
      if (dist2(player, event.wick) < 0.75 ** 2) {
        event.wick.taken = true;
        burst(event.wick.x, event.wick.y, event.color, 14, 90);
        toast('拾起灯芯 · 返回灯塔');
        sound.play('xp');
      }
      return;
    }
    if (event.pads) {
      const i = event.pads.findIndex(pad => !pad.done && dist2(player, pad) < 0.7 ** 2);
      if (i < 0) return;
      if (event.type === 'relay' && i !== event.progress) {
        event.pads.forEach(pad => { pad.done = false; });
        event.progress = 0;
        if (event.lastReset === undefined || runTime - event.lastReset > 1.2) {
          event.lastReset = runTime;
          toast('石阵重置 · 按 1、2、3 顺序踩亮');
        }
        return;
      }
      event.pads[i].done = true;
      event.progress++;
      burst(event.pads[i].x, event.pads[i].y, event.color, 11, 85);
      if (event.progress < event.pads.length) {
        sound.play('xp');
        toast(`${event.name} · ${event.progress}/3`);
        return;
      }
    } else if (dist2(player, event) > 1.1 ** 2) return;

    const price = event.type === 'bargain' ? 12 : event.type === 'forge' ? 18 : 0;
    if (player.shards < price) {
      if (event.lastHint === undefined || runTime - event.lastHint > 3) {
        event.lastHint = runTime;
        toast(`需要 ${price} 余烬 · 可以稍后再来`);
      }
      return;
    }
    event.open = true;
    event.room.cleared = true;
    if (event.type === 'shrine') {
      player.maxHp += 5;
      player.hp = Math.min(player.maxHp, player.hp + 35);
      toast('回生祭坛 · 恢复 35 生命 · 生命上限 +5');
    } else if (event.type === 'bargain') {
      player.shards -= price;
      player.fireRate *= 0.91;
      toast('交易完成 · 射击间隔缩短 9%');
    } else if (event.type === 'forge') {
      player.shards -= price;
      player.damage *= 1.1;
      toast('锻造完成 · 射击伤害提高 10%');
    } else if (event.type === 'beacon') {
      player.shards += 20;
      player.hp = Math.min(player.maxHp, player.hp + 25);
      toast('灯塔重燃 · 恢复 25 生命 · 余烬 +20');
    } else if (event.type === 'armory' && player.arsenal.length < WEAPONS.length) {
      const available = [1, 2].filter(index => !player.arsenal.includes(index));
      player.weapon = available[Math.floor(event.room.rng() * available.length)];
      player.arsenal.push(player.weapon);
      toast(`拾取 ${equipped().name} · 点击武器名或按 Q 切换`);
    } else {
      const payout = event.type === 'relay' ? 28 : event.type === 'salvage' ? 22 : 15;
      player.shards += payout;
      player.hp = Math.min(player.maxHp, player.hp + 18);
      for (let i = 0; i < 6; i++) orbs.push({ x: event.x + rand(-0.6, 0.6), y: event.y + rand(-0.6, 0.6), xp: 5, life: 30, phase: rand(0, TAU) });
      toast(`${event.name} · 恢复 18 生命 · 余烬 +${payout}`);
    }
    burst(event.x, event.y, event.color, 24, 130);
    sound.play('xp');
  }

  function scheduleStrike(point, r, delay, color, damage, extras) {
    const position = { x: point.x, y: point.y };
    clampToCurrentRoom(position, 0.85);
    hazards.push({ ...position, type: 'strike', r, color, remaining: delay, max: delay, damage, ...extras });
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
    for (let i = spawns.length - 1; i >= 0; i--) {
      const s = spawns[i];
      s.t -= dt;
      if (s.t <= 0) {
        if (!s.owner || s.owner.hp > 0) {
          spawnEnemy(s.type, s.x, s.y, s.rank, s.owner);
          burst(s.x, s.y, '#7f5aa6', 8, 65);
        }
        spawns.splice(i, 1);
      }
    }
  }

  function summonMinion(owner, type) {
    if (enemies.length + spawns.length >= 16) return false;
    const count = enemies.filter(enemy => enemy.owner === owner).length + spawns.filter(spawn => spawn.owner === owner).length;
    if (count >= 2) return false;
    const point = inArena({ x: owner.x + rand(-1.35, 1.35), y: owner.y + rand(-1.35, 1.35) }, 0.72);
    if (!canStandAt(point.x, point.y, 0.45) || dist2(point, player) < 1.2 ** 2) return false;
    spawns.push({ ...point, owner, type, t: 0.55, max: 0.55 });
    return true;
  }

  function updateEnemies(dt) {
    for (const e of [...enemies]) {
      if (e.hp <= 0) continue;
      if (e.spawn > 0) {
        e.spawn = Math.max(0, e.spawn - dt);
        continue;
      }
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.slow = Math.max(0, e.slow - dt);
      e.attackAnim = Math.max(0, (e.attackAnim || 0) - dt);
      e.teleportFlash = Math.max(0, (e.teleportFlash || 0) - dt);
      const faceDelta = (player.x - e.x) - (player.y - e.y);
      if (Math.abs(faceDelta) > 0.25) e.facing = Math.sign(faceDelta);
      e.gait = ((e.gait ?? e.phase) + dt * (e.type === 'boss' ? 2.7 : 4.2) * Math.hypot(e.vx, e.vy)) % TAU;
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
      if (e.elite) e.eliteCd -= dt;
      if (e.elite && e.spawn <= 0 && e.eliteCd <= 0 && d < 7) {
        e.eliteCd = 4.3;
        hazards.push({ type: 'strike', x: player.x, y: player.y, r: 0.95,
          color: '#ffc471', remaining: 0.9, max: 0.9, damage: e.damage * 0.85 });
      }
      if (e.eliteKind === 'berserker' && e.hp < e.maxHp * 0.5) speed *= 1.25;
      if (updateEnemyPattern(e, dt, d)) continue;
      let vx = 0, vy = 0;

      if (e.type === 'bomber' || e.type === 'sporeling') {
        if (e.explodeTimer > 0) {
          e.explodeTimer -= dt;
          if (e.explodeTimer <= 0) {
            const color = e.type === 'sporeling' ? '#8ce59d' : '#ff9b52';
            burst(e.x, e.y, color, 32, 180);
            addMapEffect('ring', e.x, e.y, 0.45, 0.45, 2.2, color);
            shake = Math.max(shake, 8);
            if (dist2(e, player) < 2.25 ** 2 && player.invuln <= 0) hurtPlayer(e.damage, nx, ny);
            if (e.elite) {
              e.attackCd = 2.1;
              e.x -= nx * 1.2;
              e.y -= ny * 1.2;
              clampToCurrentRoom(e, e.r + 0.18);
            } else damageEnemy(e, e.hp, false);
            continue;
          }
        } else {
          vx = nx * speed;
          vy = ny * speed;
          if (d < 1.45 && e.attackCd <= 0) e.explodeTimer = 0.72;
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
          if (d >= 2 && d <= 3.9 && e.specialCd <= 0) {
            e.dashX = nx;
            e.dashY = ny;
            e.windup = 0.36;
            e.specialCd = 3.9;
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
        if (e.specialCd <= 0 && summonMinion(e, 'wisp')) {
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
        if (e.summonCd <= 0 && summonMinion(e, pick(['spider', 'wraith']))) {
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
      const cover = layout.covers.find(item => (item.x - e.x - vx * dt) ** 2 +
        (item.y - e.y - vy * dt) ** 2 < (item.r + e.r) ** 2);
      if (cover) {
        const bx = e.x - cover.x, by = e.y - cover.y;
        const d = Math.hypot(bx, by) || 1;
        const side = (bx * vy - by * vx) >= 0 ? 1 : -1;
        vx = (bx * 0.9 - by * side) / d * speed;
        vy = (by * 0.9 + bx * side) / d * speed;
      }
      e.vx = vx;
      e.vy = vy;
      e.x = clamp(e.x + vx * dt, -LIMIT, LIMIT);
      e.y = clamp(e.y + vy * dt, -LIMIT, LIMIT);
      if (currentRoom) clampToCurrentRoom(e, e.r + 0.18);

      if (e.type !== 'bomber' && e.type !== 'sporeling' && !(e.type === 'boss' && e.bossMove?.stage === 'attack') && e.spawn <= 0 && d < e.r + player.r + 0.08 && player.invuln <= 0) {
        hurtPlayer(e.damage, nx, ny);
      }
    }
  }

  const enemyPatterns = {
    slime: ['splash', 6.7, 0.78, '#acd58b'],
    spider: ['web', 6, 0.72, '#d9b8d8'],
    archer: ['fan', 8.3, 0.54, '#f2bb83'],
    sentry: ['sweep', 9.2, 0.68, '#ffab76'],
    stalker: ['flank', 6.8, 0.74, '#d8a5ee'],
    brute: ['quake', 5, 0.75, '#e9b27e'],
    iceguard: ['ice', 7, 0.81, '#a5deed'],
    cinder: ['flare', 6.8, 0.63, '#ffa776'],
    wisp: ['arc', 7, 0.6, '#aee5e9'],
    riftling: ['arc', 7.5, 0.62, '#c9a7ed']
  };

  function updateEnemyPattern(e, dt, distance) {
    const config = enemyPatterns[e.type];
    if (!config || !currentRoom) return false;
    const [kind, range, delay, color] = config;
    const move = e.pattern;
    e.patternCd -= dt;
    if (move) {
      e.vx = e.vy = 0;
      move.remaining -= dt;
      if (move.remaining > 0) return true;
      if (kind === 'sweep' && move.volley < 3) {
        const angle = move.angle + (move.volley - 1) * 0.23;
        for (const arc of [-0.076, 0.076]) enemyShot(e, angle + arc, 195, e.damage * 0.6, color);
        move.volley++;
        move.remaining = 0.14;
        e.attackAnim = 0.28;
        return true;
      }
      if (kind === 'fan' || kind === 'flare') {
        const angles = kind === 'fan' ? [-0.25, 0, 0.25] : [-0.4, -0.2, 0.2, 0.4];
        for (const offset of angles) enemyShot(e, move.angle + offset, kind === 'fan' ? 200 : 145, e.damage * 0.64, color);
      } else if (kind === 'flank' && canStandAt(move.target.x, move.target.y, e.r)) {
        burst(e.x, e.y, color, 8, 100);
        e.x = move.target.x;
        e.y = move.target.y;
        e.dashX = Math.cos(move.angle);
        e.dashY = Math.sin(move.angle);
        e.dashTime = 0.29;
        e.specialCd = 2.4;
        e.teleportFlash = 0.14;
      } else if (kind === 'arc') {
        for (const side of [-1, 1]) {
          const bullet = enemyShot(e, move.angle + side * 0.55, 118, e.damage * 0.67, color, 0.17);
          bullet.turn = -side * 0.72;
          bullet.life = 2.1;
        }
      }
      e.attackAnim = 0.34;
      e.pattern = null;
      return true;
    }

    if (e.patternCd > 0 || distance > range || distance < 1.3 || e.windup > 0 || e.dashTime > 0 ||
        enemies.filter(enemy => enemy.pattern).length >= 2) return false;
    const aim = inArena({ x: player.x + player.vx * 0.14, y: player.y + player.vy * 0.14 });
    if (['fan', 'sweep', 'flare'].includes(kind) && bulletHitsWall(e.x, e.y, aim.x, aim.y)) return false;
    const angle = Math.atan2(aim.y - e.y, aim.x - e.x);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    e.patternCd = rand(3.8, 5.8) + delay;
    e.pattern = { kind, angle, target: aim, remaining: delay, duration: delay, color, volley: 0 };
    e.vx = e.vy = 0;

    if (kind === 'splash' || kind === 'web') {
      scheduleStrike(aim, kind === 'web' ? 1.2 : 1.05, delay, color, kind === 'web' ? 0 : e.damage * 0.6,
        { patch: kind === 'web' ? 2.6 : 1.85, lob: { x: e.x, y: e.y } });
    } else if (kind === 'quake') {
      for (let i = 1; i <= 3; i++) {
        const point = { x: e.x + dx * i * 1.28, y: e.y + dy * i * 1.28 };
        scheduleStrike(point, 0.84, delay + i * 0.13, color, e.damage * 0.73);
      }
    } else if (kind === 'ice') {
      const end = inArena({ x: e.x + dx * 10, y: e.y + dy * 10 });
      lineWarning(e, end, 0.52, delay, color, e.damage * 0.6);
      scheduleStrike(aim, 0.9, delay + 0.28, color, 0, { patch: 1.7 });
    } else if (kind === 'flank') {
      const point = inArena({ x: aim.x + dy * 2.9, y: aim.y - dx * 2.9 }, e.r + 0.24);
      if (!canStandAt(point.x, point.y, e.r)) { e.pattern = null; return false; }
      e.pattern.target = point;
      e.pattern.angle = Math.atan2(aim.y - point.y, aim.x - point.x);
      scheduleStrike(point, 0.75, delay, color, 0);
      lineWarning(point, aim, 0.4, delay, color);
    } else {
      lineWarning(e, aim, kind === 'sweep' ? 0.39 : 0.23, delay, color);
    }
    return true;
  }

  const bossMoves = {
    warden: [
      ['charge', '破阵冲锋', 0.7], ['cross', '交叉斩', 0.76], ['fan', '扇刃三连', 0.52], ['double', '折返突袭', 0.6]
    ],
    broodmother: [
      ['leap', '扑落', 0.66], ['hatch', '孢囊孵化', 0.82], ['mines', '孢云蔓延', 0.72], ['doubleLeap', '连环捕猎', 0.61]
    ],
    colossus: [
      ['cross', '冰脊裂地', 0.98], ['ring', '霜环震荡', 0.9], ['wall', '冰墙横扫', 0.78], ['crossSweep', '碎冰交错', 0.76]
    ],
    herald: [
      ['blink', '折镜闪袭', 0.64], ['fan', '棱镜齐射', 0.58], ['crossSweep', '裂隙交错', 0.72], ['blinkTwice', '折光追影', 0.58]
    ],
    forge: [
      ['mines', '熔炉喷口', 0.86], ['wall', '熔铁幕墙', 0.76], ['charge', '锻锤推击', 0.82], ['eruption', '连续熔爆', 0.74]
    ],
    eye: [
      ['beam', '凝视光束', 0.95], ['ring', '裂隙脉冲', 0.72], ['fan', '裂光扫射', 0.58], ['sweep', '三向凝视', 0.72]
    ]
  };

  function lineWarning(from, to, width, delay, color, damage = 0) {
    hazards.push({ type: 'line', x: from.x, y: from.y, to, r: width, color,
      remaining: delay, max: delay, damage });
  }

  function inArena(point, margin = 0.6) {
    const result = { x: point.x, y: point.y };
    clampToCurrentRoom(result, margin);
    return result;
  }

  function startBossMove(e, kind, name, duration) {
    const from = { x: e.x, y: e.y };
    let target = inArena(player, e.r + 0.35);
    const angle = Math.atan2(target.y - from.y, target.x - from.x);
    const nx = Math.cos(angle), ny = Math.sin(angle);
    const color = currentBoss().color;
    const hit = e.damage * 0.72;
    const move = { kind, name, duration, remaining: duration, from, target, angle, stage: 'windup', count: 0 };
    e.bossMove = move;

    if (kind === 'charge' || kind === 'double') {
      const d = Math.hypot(target.x - from.x, target.y - from.y) + 1.9;
      move.target = inArena({ x: from.x + nx * d, y: from.y + ny * d }, e.r + 0.35);
      lineWarning(from, move.target, 0.85, duration, color);
    } else if (['leap', 'doubleLeap'].includes(kind)) {
      scheduleStrike(target, 1.8, duration + 0.42, color, hit);
    } else if (kind === 'blink' || kind === 'blinkTwice') {
      target = inArena({ x: target.x + ny * 3.1, y: target.y - nx * 3.1 }, e.r + 0.35);
      move.target = target;
      scheduleStrike(target, 1.4, duration, color, hit);
    } else if (kind === 'mines' || kind === 'hatch' || kind === 'eruption') {
      const count = kind === 'hatch' ? 3 : kind === 'eruption' ? 8 : 5;
      move.points = Array.from({ length: count }, (_, i) => {
        const a = angle + i * TAU / count;
        const r = kind === 'hatch' ? 3.7 : 1.25 + i % 3 * 1.25;
        return inArena({ x: target.x + Math.cos(a) * r, y: target.y + Math.sin(a) * r });
      });
      move.points.forEach((point, i) => scheduleStrike(point, kind === 'hatch' ? 0.95 : 1.15, duration + i * 0.17, color, hit));
    } else if (kind === 'cross' || kind === 'crossSweep' || kind === 'wall') {
      const axis = Math.abs(nx) > Math.abs(ny) ? 'y' : 'x';
      const axes = kind === 'wall' ? [axis] : kind === 'cross' ? ['x', 'y'] : ['x', 'y', 'x', 'y'];
      axes.forEach((along, i) => {
        const offset = kind === 'crossSweep' ? (i < 2 ? -1.45 : 1.45) : 0;
        const center = { ...target, [along === 'x' ? 'y' : 'x']: target[along === 'x' ? 'y' : 'x'] + offset };
        const a = inArena({ ...center, [along]: center[along] - 24 });
        const b = inArena({ ...center, [along]: center[along] + 24 });
        lineWarning(a, b, kind === 'wall' ? 0.87 : 0.62, duration + i * 0.25, color, hit);
      });
    } else if (kind === 'beam' || kind === 'sweep') {
      const angles = kind === 'beam' ? [angle] : [angle - 0.48, angle, angle + 0.48];
      angles.forEach((ray, i) => {
        const dx = Math.cos(ray), dy = Math.sin(ray);
        const room = currentRoom;
        const xEdge = room.cx + Math.sign(dx) * (room.rx - 0.6);
        const yEdge = room.cy + Math.sign(dy) * (room.ry - 0.6);
        const xDistance = Math.abs(dx) < 0.001 ? Infinity : (xEdge - from.x) / dx;
        const yDistance = Math.abs(dy) < 0.001 ? Infinity : (yEdge - from.y) / dy;
        const reach = Math.max(0, Math.min(xDistance, yDistance));
        lineWarning(from, { x: from.x + dx * reach, y: from.y + dy * reach }, 0.69, duration + i * 0.32, color, hit);
      });
    } else if (kind === 'ring') {
      scheduleStrike(from, 2.4, duration, color, hit);
    }
  }

  function updateBoss(e, dt, nx, ny, distance, speed) {
    const color = currentBoss().color;
    if (!e.phase2 && e.hp < e.maxHp * 0.5) {
      e.phase2 = true;
      e.bossMove = null;
      hazards = [];
      e.bossWait = 0.68;
      e.combo = 3;
      burst(e.x, e.y, color, 40, 225);
      addMapEffect('ring', e.x, e.y, 0.72, 0.72, 3.2, color);
      toast(`${currentBoss().name} · 第二阶段`);
    }
    e.vx = e.vy = 0;
    const move = e.bossMove;
    if (!move) {
      e.bossWait = (e.bossWait ?? 0.75) - dt;
      if (e.bossWait <= 0) {
        const deck = bossMoves[e.bossKind];
        const index = e.combo % (e.phase2 ? 4 : 3);
        e.combo++;
        startBossMove(e, ...deck[index]);
        return;
      }
      const ranged = ['eye', 'herald', 'forge'].includes(e.bossKind);
      const preferred = ranged ? 5 : 2.5;
      const forward = distance > preferred ? 0.9 : ranged ? -0.35 : 0;
      const side = Math.sin(worldTime * 2 + e.phase) * (ranged ? 1 : 0.4);
      e.vx = (nx * forward - ny * side) * speed;
      e.vy = (ny * forward + nx * side) * speed;
      return;
    }

    move.remaining -= dt;
    if (move.stage === 'recover') {
      if (move.remaining <= 0) {
        e.bossMove = null;
        e.bossWait = e.phase2 ? 0.38 : 0.72;
      }
      return;
    }
    if (move.stage === 'windup') {
      if (move.remaining > 0) return;
      move.stage = 'attack';
      move.duration = ['charge', 'double'].includes(move.kind) ? 0.39 : 0.43;
      move.remaining = move.duration;
      burst(e.x, e.y, color, 13, 135);
      shake = Math.max(shake, 4);
      if (move.kind === 'blink' || move.kind === 'blinkTwice') {
        e.x = move.target.x;
        e.y = move.target.y;
        e.teleportFlash = 0.18;
        addMapEffect('ring', e.x, e.y, 0.42, 0.42, 1.75, color);
      }
      if (move.kind === 'hatch' && enemies.length < 9) {
        move.points.forEach(({ x, y }, i) => spawns.push({ x, y, type: i === 0 ? 'sporeling' : 'spider', t: 0.62 + i * 0.21, max: 1.04 }));
      }
      if (move.kind === 'ring') {
        const gap = e.phase2 ? 0.56 : 0.7;
        for (let i = 1; i < 18; i++) {
          const offset = i * TAU / 18;
          if (offset < gap || offset > TAU - gap) continue;
          enemyShot(e, move.angle + offset, 150, e.damage * 0.54, color);
        }
      }
      return;
    }
    if (['charge', 'double', 'leap', 'doubleLeap'].includes(move.kind)) {
      const t = clamp(1 - move.remaining / move.duration, 0, 1);
      const progress = t * t * (3 - 2 * t);
      const oldX = e.x, oldY = e.y;
      e.x = lerp(move.from.x, move.target.x, progress);
      e.y = lerp(move.from.y, move.target.y, progress);
      if (move.kind === 'charge' || move.kind === 'double') {
        if (!move.hit && player.invuln <= 0 && segmentDist2(oldX, oldY, e.x, e.y, player.x, player.y) < (e.r + player.r) ** 2) {
          move.hit = true;
          hurtPlayer(e.damage * 0.9, player.x - e.x, player.y - e.y);
        }
        if (Math.random() < 0.35) burst(e.x, e.y, color, 2, 55);
      }
    }
    if (move.kind === 'fan' && move.count < 3 && move.remaining <= move.duration - move.count * 0.13) {
      const aim = move.angle + (move.count - 1) * 0.22;
      for (let i = -2; i <= 2; i++) enemyShot(e, aim + i * 0.17, i === 0 ? 228 : 182, e.damage * 0.58, color);
      move.count++;
    }
    if (move.remaining > 0) return;
    const followUp = { double: 'charge', doubleLeap: 'leap', blinkTwice: 'blink' }[move.kind];
    if (followUp) {
      startBossMove(e, followUp, move.name, 0.57);
      return;
    }
    move.stage = 'recover';
    move.duration = move.remaining = e.phase2 ? 0.53 : 0.78;
  }

  function radialShot(e, count, speed, damage, color, offset = 0) {
    for (let i = 0; i < count; i++) enemyShot(e, offset + i * TAU / count, speed, damage, color);
  }

  function enemyShot(e, angle, speed, damage, color = '#d65a94', r = 0.14) {
    const tileSpeed = speed / 30;
    const bullet = { x: e.x, y: e.y, vx: Math.cos(angle) * tileSpeed, vy: Math.sin(angle) * tileSpeed, life: 4, damage, r, color };
    enemyBullets.push(bullet);
    return bullet;
  }

  function updateBullets(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      const px = b.px ?? b.x;
      const py = b.py ?? b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      let remove = b.life <= 0 || Math.abs(b.x) > LIMIT + 2 || Math.abs(b.y) > LIMIT + 2;
      if (!remove && bulletHitsWall(px, py, b.x, b.y)) remove = true;
      if (!remove) {
        const hits = enemies.filter(e => e.spawn <= 0 && !b.hit.has(e) &&
          segmentDist2(px, py, b.x, b.y, e.x, e.y) < (b.r + e.r) ** 2);
        hits.sort((a, c) => (a.x - c.x) * b.vx + (a.y - c.y) * b.vy);
        for (const e of hits) {
          if (e.hp <= 0 || !enemies.includes(e)) continue;
          b.hit.add(e);
          const length = Math.hypot(b.vx, b.vy) || 1;
          const nx = b.vx / length, ny = b.vy / length;
          const distance = b.x === px && b.y === py ? 0 : (e.x - px) * nx + (e.y - py) * ny - e.r * 0.76;
          const at = clamp(distance, 0, Math.hypot(b.x - px, b.y - py));
          damageEnemy(e, b.damage, b.crit, { x: px + at * nx, y: py + at * ny, nx, ny, color: b.color });
          if (player.frost > 0) e.slow = Math.max(e.slow, 1.1 + player.frost * 0.35);
          if (b.pierce > 0) b.pierce--;
          else { remove = true; break; }
        }
      }
      b.px = b.x;
      b.py = b.y;
      if (remove) bullets.splice(i, 1);
    }

    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      if (b.turn) {
        const turn = b.turn * dt, c = Math.cos(turn), s = Math.sin(turn);
        const vx = b.vx * c - b.vy * s;
        b.vy = b.vx * s + b.vy * c;
        b.vx = vx;
      }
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

  function cameraImpulse(nx, ny, strength) {
    const direction = project(nx, ny);
    const length = Math.hypot(direction.x, direction.y) || 1;
    cameraKickX = clamp(cameraKickX - direction.x / length * strength, -7, 7);
    cameraKickY = clamp(cameraKickY - direction.y / length * strength * 0.7, -5, 5);
  }

  function registerImpact(e, contact, kind, heavy) {
    const color = kind === 'shield' ? '#a3e6f1' : heavy ? '#ffd78c' : contact.color;
    const strength = kind === 'shield' ? 0.5 : heavy ? 1 : 0.62;
    const life = heavy ? 0.19 : 0.135;
    impacts.push({ ...contact, color, life, max: life, kind, strength });
    if (impacts.length > 36) impacts.shift();
    const knock = (e.type === 'boss' ? 0.055 : e.elite ? 0.12 : 0.21) * strength;
    const point = { x: e.x + contact.nx * knock, y: e.y + contact.ny * knock };
    clampToCurrentRoom(point, e.r + 0.18);
    if (canStandAt(point.x, point.y, e.r)) {
      e.x = point.x;
      e.y = point.y;
    }
    e.hitDirection = project(contact.nx, contact.ny);
    cameraImpulse(contact.nx, contact.ny, heavy ? 2.55 : 0.72);
    if (heavy && hitStopReset <= 0) {
      hitStop = 0.032;
      hitStopReset = 0.115;
    }
  }

  function damageEnemy(e, amount, crit, contact) {
    if (e.hp <= 0 || e.spawn > 0) return;
    if (e.shield > 0) {
      const absorbed = Math.min(e.shield, amount);
      e.shield -= absorbed;
      amount -= absorbed;
      e.hitFlash = 0.1;
      if (contact) registerImpact(e, contact, 'shield', false);
      floatTexts.push({ x: e.x, y: e.y, z: 38, text: '护盾', life: 0.55, max: 0.55, color: '#83d9ff', size: 11 });
      if (e.shield <= 0) burst(e.x, e.y, '#83d9ff', 16, 120);
      if (amount <= 0) { sound.impact('shield'); return; }
    }
    e.hp -= amount;
    const heavy = Boolean(contact && (crit || e.hp <= 0 || player.weapon === 2));
    e.hitFlash = heavy ? 0.15 : 0.105;
    if (contact) registerImpact(e, contact, 'body', heavy);
    floatTexts.push({ x: e.x, y: e.y, z: 39, text: Math.round(amount), life: 0.52, max: 0.52, color: crit ? '#ffd27a' : '#f4eee0', size: crit ? 16 : 12 });
    sound.impact(heavy ? 'heavy' : 'body');
    if (e.hp <= 0) killEnemy(e);
  }

  function killEnemy(e) {
    const index = enemies.indexOf(e);
    if (index === -1) return;
    enemies.splice(index, 1);
    if (e.type === 'summoner' || e.type === 'shaman') {
      for (const minion of enemies) {
        if (minion.owner !== e) continue;
        minion.hp = 0;
        burst(minion.x, minion.y, '#a98dcc', 8, 75);
      }
      enemies = enemies.filter(minion => minion.owner !== e);
      spawns = spawns.filter(spawn => spawn.owner !== e);
    }
    fadingActors.push({ e, remaining: e.type === 'boss' ? 0.72 : 0.22, max: e.type === 'boss' ? 0.72 : 0.22 });
    player.kills++;
    const shards = e.type === 'boss' ? 60 : e.elite ? 18 : e.rank === 'empowered' ? 4 : e.type === 'brute' ? 4 : e.type === 'archer' ? 3 : 1;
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
    if (player.ward || player.shield > 0) {
      if (player.ward) player.ward = false;
      else player.shield--;
      player.invuln = Math.max(player.invuln, 0.24);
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

  function roomLane(index, color, damage, delay = 0.82) {
    const axis = index % 2 ? 'x' : 'y';
    const start = inArena({ ...player, [axis]: player[axis] - 18 });
    const end = inArena({ ...player, [axis]: player[axis] + 18 });
    lineWarning(start, end, 0.66, delay, color, damage);
  }

  function updateWave(dt) {
    if (!currentRoom || currentRoom.type === 'boss' || state !== 'playing') return;
    const room = currentRoom;
    const timer = room.timer;
    if (timer) {
      timer.remaining = Math.max(0, timer.remaining - dt);
      if (timer.remaining === 0) {
        for (const enemy of enemies) burst(enemy.x, enemy.y, timer.color, 10, 95);
        enemies = [];
        spawns = [];
        clearCurrentRoom();
        return;
      }
      timer.pulse -= dt;
      if (timer.pulse <= 0) {
        timer.pulse = timer.remaining > 6 ? 2.05 : 1.35;
        timer.pulses++;
        scheduleStrike(player, 1.1, 0.78, timer.color, 13 + floor);
        const point = edgePosition(room, timer.pulses % 4);
        if (timer.pulses % 2 === 0 && enemies.length < 7) {
          spawns.push({ ...point, type: timer.pulses % 4 === 0 ? 'cinder' : 'wraith', t: 0.6, max: 0.6 });
        }
      }
      return;
    }
    if (room.mode?.id === 'crossfire' && wave > 0) {
      room.pulse -= dt;
      if (room.pulse <= 0 && enemies.length) {
        room.pulse = 2.75;
        roomLane(++room.pulses, '#eeb385', 10 + floor);
      }
    }
    if (wavePending()) {
      waveDelay = 0.8;
      return;
    }
    waveDelay -= dt;
    if (waveDelay > 0) return;
    if (wave < currentRoom.waveCount) {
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
    for (let i = impacts.length - 1; i >= 0; i--) {
      impacts[i].life -= dt;
      if (impacts[i].life <= 0) impacts.splice(i, 1);
    }
    for (let i = fadingActors.length - 1; i >= 0; i--) {
      fadingActors[i].remaining -= dt;
      if (fadingActors[i].remaining <= 0) fadingActors.splice(i, 1);
    }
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
    const roomWidth = currentRoom ? currentRoom.rx + currentRoom.ry : 0;
    const framing = roomWidth > 15 ? Math.max(0.80, 1 - (roomWidth - 15) * 0.036) : 1;
    zoom = lerp(zoom, baseZoom * framing, 0.066);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    const pp = project(player.x, player.y);
    const targetX = state === 'menu' ? pp.x - 95 : pp.x;
    const targetY = state === 'menu' ? pp.y - 92 : pp.y - 28;
    camX = lerp(camX, targetX, 0.09);
    camY = lerp(camY, targetY, 0.09);
    const sx = cameraKickX + Math.sin(worldTime * 66) * shake;
    const sy = cameraKickY + Math.cos(worldTime * 73) * shake * 0.72;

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
    art.terrain(ctx, terrain, view);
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
      if (visible(door)) drawables.push({ depth: door.x + door.y, draw: () => art.gate(ctx, door, layout.chapter, isDoorBlocked(door), worldTime) });
    }
    for (const room of layout.rooms) {
      const center = { x: room.cx, y: room.cy };
      if (room.type === 'combat' && room.cleared && visible(center)) {
        drawables.push({ depth: room.cx + room.cy, draw: () => art.signal(ctx, room, layout.chapter, worldTime) });
      }
    }
    for (const event of layout.caches) {
      if (visible(event)) drawables.push({ depth: event.x + event.y, draw: () => art.special(ctx, event, layout.chapter, worldTime) });
    }
    for (const s of spawns) if (s.t <= s.max) drawables.push({ depth: s.x + s.y, draw: () => drawSpawn(s) });
    for (const o of orbs) drawables.push({ depth: o.x + o.y, draw: () => drawOrb(o) });
    for (const { e, remaining, max } of fadingActors) {
      if (visible(e)) drawables.push({ depth: e.x + e.y, draw: () => {
        const p = project(e.x, e.y);
        const fade = remaining / max;
        ctx.save();
        ctx.globalAlpha *= fade * fade;
        window.VaultActors.enemy(ctx, e, p.x, p.y, e.type === 'boss' ? 1.9 : 1.42,
          1 + (1 - fade) * 0.16, 0.2 + fade * 0.8, (1 - fade) * 0.16, worldTime, currentBoss().color);
        ctx.restore();
      } });
    }
    for (const e of enemies) if (visible(e)) drawables.push({ depth: e.x + e.y, draw: () => drawEnemy(e) });
    drawables.push({ depth: player.x + player.y + 0.01, draw: drawPlayer });
    if (exitPortal) drawables.push({ depth: exitPortal.x + exitPortal.y + 0.02, draw: () => art.exit(ctx, exitPortal, layout.chapter, worldTime) });
    drawables.sort((a, b) => a.depth - b.depth);
    drawables.forEach((d) => d.draw());
    drawProjectiles();
    drawImpacts();
    drawMapEffects();
    drawParticles();
    drawFloatTexts();
    ctx.restore();

    drawAmbient();
    drawScreenFog();
    if (state === 'playing' && !touchPointer.matches && mouse.active) drawCrosshair();
    if (enemies.some((e) => e.type === 'boss')) drawBossBar();
    if (!ui.mapPanel.hidden && worldTime >= nextMapFrame) {
      art.minimap(ui.minimap, layout, player, currentRoom, exitPortal, enemies);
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

  function drawImpacts() {
    for (const hit of impacts) {
      const p = project(hit.x, hit.y);
      const vector = project(hit.nx, hit.ny);
      const angle = Math.atan2(vector.y, vector.x);
      const t = 1 - hit.life / hit.max;
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y - 24));
      ctx.rotate(angle);
      ctx.globalAlpha = (1 - t) * 0.95;
      const reach = (9 + t * 17) * hit.strength;
      const edge = 4.5 + t * 10;
      poly([[-5, 0], [2, -2], [reach, 0], [2, 2]], hit.color);
      poly([[-2, 0], [3, -4], [12 + t * 3, 0], [3, 3]], '#fff7dc');
      for (const side of [-1, 1]) {
        const u = 9 + t * 13;
        poly([[u - 3, side * (edge - 1)], [u + 3, side * edge], [u + 5, side * (edge + 3)]], hit.color);
      }
      if (hit.kind === 'shield') {
        ctx.strokeStyle = '#c9f9ff';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(0, 0, 6 + t * 10, 5 + t * 8, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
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

  function drawPlayer() {
    const p = project(player.x, player.y);
    const direction = project(Math.cos(player.aimPose), Math.sin(player.aimPose));
    const weapon = equipped();
    const pace = player.posePace;
    const step = Math.sin(player.stepPhase) * pace;
    const bob = -Math.abs(step) * 0.75 + Math.sin(worldTime * 3) * 0.4 * (1 - pace);
    const pose = {
      angle: Math.atan2(direction.y, direction.x), time: worldTime,
      phase: player.stepPhase, pace, moveFace: player.face, travelX: player.travelX, travelY: player.travelY,
      dash: player.dashBlend,
      alpha: player.hitFlash > 0 ? 0.7 + Math.sin(worldTime * 32) * 0.25 : 1,
      recoil: player.recoil, flash: player.fireFlash > 0,
      weapon, weaponId: player.weapon, barrel: Math.hypot(direction.x, direction.y) * weapon.length
    };
    drawShadow(player.x, player.y, 0.42, -bob);
    for (const ghost of player.ghosts) {
      const g = project(ghost.x, ghost.y);
      const direction = project(Math.cos(ghost.aimPose), Math.sin(ghost.aimPose));
      window.VaultActors.player(ctx, g.x, g.y, { ...pose, angle: Math.atan2(direction.y, direction.x),
        phase: ghost.phase, moveFace: ghost.face, travelX: ghost.travelX, travelY: ghost.travelY, dash: 1, flash: false, alpha: ghost.life / ghost.max * 0.22 });
    }
    window.VaultActors.player(ctx, p.x, p.y + bob, pose);

    if (player.ward || player.shield > 0) {
      const pulse = 28 + Math.sin(worldTime * 4) * 2;
      ctx.strokeStyle = 'rgba(120,217,255,.65)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 24, pulse, pulse * 0.78, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(190,240,255,.25)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 24, pulse + 5, (pulse + 5) * 0.78, worldTime, 0, TAU); ctx.stroke();
    }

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
    const floating = ['wraith', 'riftling', 'stalker', 'wisp', 'shaman', 'herald'].includes(e.type);
    let bob = e.type === 'slime' ? Math.abs(Math.sin(worldTime * 7 + e.phase)) * -3 : floating ? Math.sin(worldTime * 5 + e.phase) * 3 : e.type === 'spider' ? Math.sin(worldTime * 18 + e.phase) * 0.8 : Math.sin(worldTime * 8 + e.phase) * 0.9;
    const move = e.bossMove;
    if (move?.stage === 'attack' && ['leap', 'doubleLeap'].includes(move.kind)) {
      bob -= Math.sin(Math.PI * clamp(1 - move.remaining / move.duration, 0, 1)) * 39;
    }
    const scale = e.type === 'boss' ? (e.bossKind === 'broodmother' ? 2.5 : e.bossKind === 'colossus' ? 2.7 : 2.8) : e.type === 'brute' || e.type === 'charger' || e.type === 'iceguard' ? 2.4 : e.type === 'summoner' || e.type === 'shaman' ? 2.1 : e.type === 'sentry' ? 2.2 : 2;

    if (e.rank !== 'normal') {
      ctx.save();
      ctx.strokeStyle = e.elite ? '#ffd583aa' : '#8ce3d477';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 25 + Math.sin(worldTime * 4) * 2, 12, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    if (e.type !== 'boss' && !e.pattern && (e.windup > 0 || e.explodeTimer > 0)) {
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
      if (move) {
        const progress = clamp(1 - move.remaining / move.duration, 0, 1);
        const weight = move.stage === 'windup' ? progress : Math.sin(progress * Math.PI);
        stretchX *= 1 + 0.11 * weight;
        stretchY *= move.stage === 'windup' ? 1 - 0.12 * weight : 1 + 0.09 * weight;
        tilt += move.stage === 'recover' ? -0.1 * (1 - progress) : 0.07 * weight;
      }
    }

    if (e.pattern) {
      const charge = clamp(1 - e.pattern.remaining / e.pattern.duration, 0, 1);
      stretchX *= 1 + charge * 0.14;
      stretchY *= 1 - charge * 0.12;
      tilt -= charge * 0.06;
    }
    if (e.spawn > 0) { stretchX *= spawnScale; stretchY *= spawnScale; }
    ctx.save();
    ctx.globalAlpha = e.spawn > 0 ? 0.35 + spawnScale * 0.65 : 1;
    drawShadow(e.x, e.y, e.r * 1.1, Math.max(0, -bob));
    if (e.hitFlash > 0.065) ctx.filter = e.hitFlash > 0.105 ? 'brightness(1.68)' : 'brightness(1.27)';
    if (e.teleportFlash > 0) ctx.globalAlpha *= 0.55;
    const shove = e.hitDirection && e.hitFlash > 0 ? e.hitFlash * 2.3 : 0;
    window.VaultActors.enemy(ctx, e, p.x + (e.hitDirection?.x || 0) * shove,
      p.y + bob + (e.hitDirection?.y || 0) * shove, scale * 0.71, stretchX, stretchY, tilt, worldTime, currentBoss().color);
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
    const progress = clamp(1 - s.t / s.max, 0, 1);
    const pulse = Math.sin(progress * Math.PI) * 0.62;
    const color = s.rank === 'elite' ? '#ffca85' : s.rank === 'empowered' ? '#9decdc' : currentBiome().accent;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.52);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5 + progress;
    ctx.globalAlpha = 0.46 + pulse * 0.7;
    ctx.beginPath(); ctx.arc(0, 0, 22 - progress * 8, 0, TAU); ctx.stroke();
    ctx.rotate(worldTime * 2.6);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.beginPath(); ctx.arc(0, 0, 25, 0.11, 0.66 + progress * 0.45); ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 4; i++) {
      const angle = worldTime * 3.2 + i * TAU / 4;
      const x = p.x + Math.cos(angle) * (20 - progress * 11);
      const y = p.y + Math.sin(angle) * 9 - (i + 2) * progress * 5;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  function drawOrb(o) {
    const p = project(o.x, o.y);
    const bob = Math.sin(worldTime * 5 + o.phase) * 3;
    ctx.save();
    ctx.translate(p.x, p.y - 7 + bob);
    ctx.scale(0.4 + Math.abs(Math.cos(worldTime * 4 + o.phase)) * 0.6, 1);
    poly([[0, -9], [8, 0], [0, 9], [-8, 0]], '#55d6c224');
    poly([[0, -6], [4, -1], [0, 6], [-4, -1]], '#55d6c2');
    poly([[0, -5], [1.5, -2], [0, 3], [-2, -1]], '#ccfff0');
    ctx.restore();
  }

  function drawProjectiles() {
    for (const b of bullets) {
      const p = project(b.x, b.y);
      const a = Math.atan2((b.vy + b.vx) * TY, (b.vx - b.vy) * TX);
      const color = b.crit ? '#ffd27a' : b.color;
      ctx.save();
      ctx.translate(p.x, p.y - 25);
      ctx.rotate(a);
      poly([[-26, 0], [-4, -3.7], [6, 0], [-4, 3.7]], color + '67');
      poly([[-9, 0], [1, -2.4], [6, 0], [1, 2.4]], color);
      poly([[-2, 0], [3.8, -1], [6, 0], [3.8, 1]], '#ffffd7');
      ctx.restore();
    }
    for (const b of enemyBullets) {
      const p = project(b.x, b.y);
      const tail = project(b.x - b.vx * 0.05, b.y - b.vy * 0.05);
      ctx.beginPath(); ctx.moveTo(tail.x, tail.y - 16); ctx.lineTo(p.x, p.y - 16);
      ctx.strokeStyle = b.color + '88'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(p.x, p.y - 16, 3.8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffe8c9';
      ctx.beginPath(); ctx.arc(p.x + 0.5, p.y - 17, 1.6, 0, TAU); ctx.fill();
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const pp = project(p.x, p.y);
      const x = Math.round(pp.x);
      const y = Math.round(pp.y - p.z);
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      if (p.casing) {
        const spin = (p.life * 34) % 2 > 1;
        ctx.fillRect(x, y, spin ? 2 : 4, spin ? 4 : 2);
        ctx.fillStyle = '#fff3c4';
        ctx.fillRect(x, y, 1, 1);
      } else ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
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
    ctx.fillText(boss.bossMove ? `${data.name} · ${boss.bossMove.name}` : `${data.name}${boss.phase2 ? ' · 第二阶段' : ''}`, W / 2, y - 9);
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
    if (window.VaultAndroid) {
      $('apkDownload').hidden = true;
      const updateButton = $('updateBtn');
      updateButton.hidden = false;
      updateButton.addEventListener('click', () => window.VaultAndroid.checkForUpdate());
    }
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
      else if (state === 'playing' && e.code === 'KeyQ') cycleWeapon();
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
    $('weaponBtn').addEventListener('click', cycleWeapon);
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
