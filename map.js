(() => {
  'use strict';

  const key = (x, y) => `${x},${y}`;
  const noise = (x, y, salt = 0) => {
    const n = Math.sin(x * 97.3 + y * 57.1 + salt * 39.2) * 43758.5453;
    return n - Math.floor(n);
  };

  const chapters = [
    {
      name: '苔潮水闸', en: 'MOSSWATER LOCKS', accent: '#a5e9ae', fog: '#153b37',
      water: ['#102729', '#20413f', '#2b6460', '#77b0a5'],
      stone: ['#64756a', '#7f8b78', '#afb099', '#475951', '#314641'],
      ground: ['#486448', '#5d7953', '#72905f', '#29473b'],
      plant: ['#386448', '#699349', '#9bb65c'], metal: ['#b98752', '#e7c783'], wood: ['#493a2e', '#8a694a', '#ac8d62'],
      seals: ['风蚀钟台', '回水泵房'], boss: '沉钟庭'
    },
    {
      name: '赤砂输炉', en: 'COPPERFALL FOUNDRY', accent: '#ffd092', fog: '#482c2b',
      water: ['#281c26', '#4c292d', '#8d453a', '#e49959'],
      stone: ['#806054', '#a4765d', '#d2a47b', '#65413c', '#3f2930'],
      ground: ['#684144', '#92594a', '#b87b51', '#4a3035'],
      plant: ['#75494b', '#b26950', '#e9a25d'], metal: ['#a95f46', '#f2b672'], wood: ['#563735', '#92604c', '#bd8864'],
      seals: ['冷却间', '铸模工坊'], boss: '铜日炉心'
    },
    {
      name: '雪脊观测站', en: 'RIMEGLASS OBSERVATORY', accent: '#b2f2f6', fog: '#253b54',
      water: ['#152536', '#263f55', '#48728a', '#9ac6dc'],
      stone: ['#718997', '#94aeb4', '#d8e1d9', '#586e7d', '#354759'],
      ground: ['#708488', '#9babaf', '#c2d0cc', '#546e7a'],
      plant: ['#416575', '#63919e', '#a5d1d6'], metal: ['#62a6b2', '#d4f0ed'], wood: ['#474a53', '#627884', '#a0b9be'],
      seals: ['冰镜庭', '测风台'], boss: '极星穹台'
    },
    {
      name: '暮辉棱井', en: 'DUSKGLASS VAULT', accent: '#f1c7ff', fog: '#342a4a',
      water: ['#20192c', '#362845', '#65456f', '#b887c9'],
      stone: ['#756081', '#9a7d9e', '#ccb0c3', '#51425f', '#372d49'],
      ground: ['#5a496a', '#765e86', '#9276a0', '#4a3a5a'],
      plant: ['#675082', '#9b70ab', '#d6a0dc'], metal: ['#a0778c', '#fae0a9'], wood: ['#423348', '#695375', '#a384ab'],
      seals: ['月影井', '折光坛'], boss: '暮轮中庭'
    }
  ];

  function random(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let n = Math.imul(state ^ (state >>> 15), state | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }

  const specials = {
    chest: { name: '密藏库', color: '#9cd6ee', hint: '靠近开启' },
    shrine: { name: '回生祭坛', color: '#a5e9ae', hint: '靠近恢复' },
    armory: { name: '遗落武库', color: '#efb4fc', hint: '靠近拾取' },
    ambush: { name: '余烬试炼', color: '#ff9b73', hint: '挑战精英' },
    survival: { name: '熔钟密室', color: '#ffcd75', hint: '存活 15 秒' },
    relay: { name: '回声石阵', color: '#b0abff', hint: '依次踩亮 1、2、3' },
    bargain: { name: '行商灯庭', color: '#f7d689', hint: '靠近交换 · 12 余烬' },
    salvage: { name: '散落的补给', color: '#8fe8cf', hint: '找齐三份补给' }
  };
  const sealModes = [
    { id: 'waves', label: '连战' }, { id: 'duel', label: '决斗' },
    { id: 'crossfire', label: '火线' }, { id: 'hold', label: '坚守' }
  ];
  const routes = [
    { name: '回折长廊', start: 6, boss: 2, edges: [[6,7],[7,8],[8,5],[5,4],[4,3],[3,0],[0,1],[1,2]] },
    { name: '双路汇流', start: 7, boss: 0, edges: [[7,6],[6,3],[3,4],[4,5],[5,8],[8,7],[5,2],[4,1],[1,0]] },
    { name: '环岛回廊', start: 6, boss: 4, edges: [[6,7],[7,8],[8,5],[5,2],[2,1],[1,0],[0,3],[3,6],[1,4]] },
    { name: '三岔栈道', start: 4, boss: 2, edges: [[4,1],[1,2],[1,0],[4,3],[3,6],[4,7],[7,8]] },
    { name: '断桥内环', start: 8, boss: 0, edges: [[8,7],[7,4],[4,5],[5,8],[5,2],[2,1],[1,0],[4,3],[3,6]] }
  ];

  function create(floor, seed = Math.floor(Math.random() * 4294967296), previousRoute) {
    const chapterIndex = (floor - 1) % chapters.length;
    const chapter = chapters[chapterIndex];
    const rng = random(seed ^ Math.imul(floor, 0x9E3779B9));
    const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
    const shuffle = values => {
      const result = [...values];
      for (let i = result.length - 1; i > 0; i--) {
        const j = int(0, i);
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    };
    const available = routes.filter(route => route.name !== previousRoute);
    const route = available[int(0, available.length - 1)];
    const tiles = new Map(), props = [], doors = [], rooms = [];
    const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const rotation = int(0, 3);
    const mirror = rng() < 0.5 ? -1 : 1;
    const pitch = int(22, 24);
    const positions = Array.from({ length: 9 }, (_, index) => {
      let x = (index % 3 - 1) * mirror;
      let y = Math.floor(index / 3) - 1;
      for (let step = 0; step < rotation; step++) [x, y] = [-y, x];
      return { x: x * pitch + int(-1, 1), y: y * pitch + int(-1, 1) };
    });
    const spawn = positions[route.start];
    const ids = [...new Set(route.edges.flat())];
    const remaining = shuffle(ids.filter(id => id !== route.start && id !== route.boss));
    const sealIds = remaining.splice(0, 2);
    const modes = shuffle(sealModes).slice(0, sealIds.length);
    const events = shuffle([
      ...shuffle(['chest', 'shrine', 'armory', 'bargain']).slice(0, 2),
      ...shuffle(['ambush', 'survival', 'relay', 'salvage']).slice(0, 3)
    ]);
    const byId = new Map();
    const caches = [];

    function pad(cx, cy, rx, ry, kind, room) {
      for (let y = cy - ry; y <= cy + ry; y++) {
        for (let x = cx - rx; x <= cx + rx; x++) tiles.set(key(x, y), { x, y, kind, room });
      }
    }

    function segment(a, b, bridge = false) {
      const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
      const length = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      if (!length) return;
      for (let i = 0; i <= length; i++) {
        const kind = bridge && i > 0 && i < length ? dx ? 'bridgeX' : 'bridgeY' : 'trail';
        pad(a.x + dx * i, a.y + dy * i, Math.abs(dy), Math.abs(dx), kind);
      }
    }

    for (const id of ids) {
      if (id === route.start) continue;
      const { x, y } = positions[id];
      const seal = sealIds.indexOf(id);
      const boss = id === route.boss;
      const mode = modes[seal];
      const special = seal < 0 && !boss ? events[remaining.indexOf(id)] : null;
      const room = {
        id, cx: x, cy: y,
        rx: (boss ? int(6, 7) : int(3, 6)) + 0.5,
        ry: (boss ? int(6, 7) : int(3, 6)) + 0.5,
        type: seal >= 0 ? 'seal' : boss ? 'boss' : 'special',
        name: seal >= 0 ? chapter.seals[seal] : boss ? chapter.boss : special ? specials[special].name : '观景平台',
        mode,
        waveCount: mode?.id === 'waves' ? int(2, 3) : mode?.id === 'crossfire' ? 2 : 1,
        rng: random(int(0, 2147483647)), encounter: int(0, 4),
        style: int(0, 3), cleared: false
      };
      if (special) {
        const item = { type: special, ...specials[special], x, y, room, open: false };
        if (special === 'relay' || special === 'salvage') {
          item.pads = shuffle([[-2,-2],[-2,2],[2,-2],[2,2]]).slice(0, 3)
            .map(([dx, dy]) => ({ x: x + dx, y: y + dy, done: false }));
          item.progress = 0;
        }
        room.event = item;
        caches.push(item);
      }
      rooms.push(room);
      byId.set(id, room);
    }

    let bossGate;
    for (const [from, to] of route.edges) {
      const a = positions[from], b = positions[to];
      const horizontal = Math.abs(a.x - b.x) > Math.abs(a.y - b.y);
      const mid = horizontal ? Math.round((a.x + b.x) / 2) : Math.round((a.y + b.y) / 2);
      const bendA = horizontal ? { x: mid, y: a.y } : { x: a.x, y: mid };
      const bendB = horizontal ? { x: mid, y: b.y } : { x: b.x, y: mid };
      const bridge = rng() < 0.63;
      segment(a, bendA, bridge);
      segment(bendA, bendB);
      segment(bendB, b, bridge);
      for (const [id, point, other] of [[from, a, b], [to, b, a]]) {
        const room = byId.get(id);
        if (!room || (room.type === 'special' && !['ambush', 'survival'].includes(room.event?.type))) continue;
        const dx = horizontal ? Math.sign(other.x - point.x) : 0;
        const dy = horizontal ? 0 : Math.sign(other.y - point.y);
        const gate = { x: point.x + dx * room.rx, y: point.y + dy * room.ry, axis: dx ? 'y' : 'x', length: 3, room };
        doors.push(gate);
        if (room.type === 'boss') bossGate = gate;
        for (const side of [-1, 1]) {
          props.push({ x: gate.x + dy * side * 1.85, y: gate.y + dx * side * 1.85, kind: 'beacon' });
        }
      }
    }

    pad(spawn.x, spawn.y, 3, 3, 'start');
    for (const room of rooms) {
      pad(room.cx, room.cy, Math.floor(room.rx), Math.floor(room.ry), 'arena', room);
      for (const [dx, dy] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
        props.push({ x: room.cx + dx * room.rx, y: room.cy + dy * room.ry, kind: room.type === 'boss' ? 'tower' : 'pillar' });
      }
    }

    const banks = new Map();
    for (const { x, y, kind } of tiles.values()) {
      if (kind.startsWith('bridge')) {
        const alongX = kind === 'bridgeX';
        for (const side of [-1, 1]) {
          if (!tiles.has(key(x + (alongX ? 0 : side), y + (alongX ? side : 0)))) {
            props.push({ x, y, kind: 'rail', axis: alongX ? 'x' : 'y', side });
          }
        }
        continue;
      }
      for (const [dx, dy] of directions) {
        const bx = x + dx, by = y + dy;
        const id = key(bx, by);
        if (tiles.has(id) || banks.has(id) || rng() < 0.28) continue;
        banks.set(id, { x: bx, y: by, kind: 'bank', z: -5 * int(1, 3) });
      }
    }

    for (const bank of banks.values()) {
      const roll = rng();
      if (roll > 0.24) continue;
      const plant = chapterIndex % 2 === 0 ? 'tree' : 'crystal';
      const kind = roll < 0.045 && !tiles.has(key(bank.x + 1, bank.y + 1)) &&
        !props.some((p) => Math.hypot(p.x - bank.x, p.y - bank.y) < 2.4) ? plant : 'grass';
      props.push({ x: bank.x, y: bank.y, kind, z: bank.z });
    }

    const cells = [...tiles.values()];
    const bridgeCells = cells.filter(({ x, y, kind }) => kind.startsWith('bridge') &&
      (kind === 'bridgeX' ? tiles.has(key(x, y - 1)) && tiles.has(key(x, y + 1))
        : tiles.has(key(x - 1, y)) && tiles.has(key(x + 1, y))));
    const eventsOnRoute = [];
    for (const tile of shuffle(bridgeCells)) {
      if (eventsOnRoute.length >= 2) break;
      if (eventsOnRoute.some(event => Math.hypot(event.x - tile.x, event.y - tile.y) < 9)) continue;
      eventsOnRoute.push({ x: tile.x, y: tile.y, type: rng() < 0.55 ? 'spark' : 'trap', used: false });
    }
    return {
      seed, chapter, routeName: route.name, edges: route.edges, tiles, props, doors, rooms, bossGate, spawn, caches, eventsOnRoute,
      banks: [...banks.values()],
      bounds: [Math.min(...cells.map(t => t.x)), Math.min(...cells.map(t => t.y)), Math.max(...cells.map(t => t.x)), Math.max(...cells.map(t => t.y))],
      has: (x, y) => tiles.has(key(Math.floor(x + 0.5), Math.floor(y + 0.5)))
    };
  }

  window.VaultMap = { chapters, create, noise };
})();

