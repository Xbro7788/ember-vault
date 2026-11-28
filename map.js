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

  const specials = [
    { type: 'chest', name: '密藏库', color: '#9cd6ee' },
    { type: 'shrine', name: '回生祭坛', color: '#a5e9ae' },
    { type: 'armory', name: '遗落武库', color: '#efb4fc' },
    { type: 'ambush', name: '余烬试炼', color: '#ff9b73' }
  ];

  function create(floor, seed = Math.floor(Math.random() * 4294967296)) {
    const chapterIndex = (floor - 1) % chapters.length;
    const chapter = chapters[chapterIndex];
    const rng = random(seed ^ Math.imul(floor, 0x9E3779B9));
    const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
    const tiles = new Map();
    const props = [];
    const doors = [];
    const rooms = [];
    const spawn = { x: int(-3, 3), y: int(-3, 3) };
    const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (let i = directions.length - 1; i > 0; i--) {
      const j = int(0, i);
      [directions[i], directions[j]] = [directions[j], directions[i]];
    }

    function pad(cx, cy, rx, ry, kind, room) {
      for (let y = cy - ry; y <= cy + ry; y++) {
        for (let x = cx - rx; x <= cx + rx; x++) tiles.set(key(x, y), { x, y, kind, room });
      }
    }

    function trail(a, b, bridgeStart = Infinity) {
      const dx = Math.sign(b.x - a.x);
      const dy = Math.sign(b.y - a.y);
      const length = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      if (!length) return;
      for (let i = 0; i <= length; i++) {
        const bridge = i >= bridgeStart && i < bridgeStart + 3;
        pad(a.x + dx * i, a.y + dy * i, Math.abs(dy), Math.abs(dx), bridge ? (dx ? 'bridgeX' : 'bridgeY') : 'trail');
      }
    }

    const special = specials[int(0, specials.length - 1)];
    const branchFromSeal = rng() < 0.55;
    const junctions = [];
    let cache;
    directions.forEach(([dx, dy], id) => {
      const from = id === 3 && branchFromSeal
        ? junctions.find(junction => junction.dx * dx + junction.dy * dy === 0)
        : spawn;
      const bend = int(7, 9);
      const offset = int(-3, 3);
      const distance = int(22, 26);
      const corner = { x: from.x + dx * bend, y: from.y + dy * bend };
      const other = { x: corner.x - dy * offset, y: corner.y + dx * offset };
      const center = { x: other.x + dx * (distance - bend), y: other.y + dy * (distance - bend) };
      const boss = id === 2;
      const size = boss ? int(6, 7) : int(4, 6);
      const room = {
        id, cx: center.x, cy: center.y,
        rx: size + 0.5, ry: size + int(0, 2) + 0.5,
        name: id < 2 ? chapter.seals[id] : boss ? chapter.boss : special.name,
        type: id < 2 ? 'seal' : boss ? 'boss' : 'special',
        waveCount: id < 2 ? int(2, 3) : 1,
        rng: random(int(0, 2147483647)),
        encounter: int(0, 3), cleared: false
      };
      if (id < 2) junctions.push({ ...corner, dx, dy });
      trail(from, corner, 4);
      trail(corner, other);
      trail(other, center);
      rooms.push(room);
      if (id === 3) cache = { ...center, ...special, room, open: false };
      if (id === 3 && special.type !== 'ambush') return;
      const gate = { x: center.x - dx * room.rx, y: center.y - dy * room.ry, axis: dx ? 'y' : 'x', length: 3, room };
      doors.push(gate);
      for (const side of [-1, 1]) {
        props.push({ x: gate.x + dy * side * 1.85, y: gate.y + dx * side * 1.85, kind: 'beacon' });
      }
    });

    pad(spawn.x, spawn.y, 3, 3, 'start');
    for (const room of rooms) {
      pad(room.cx, room.cy, Math.floor(room.rx), Math.floor(room.ry), 'arena', room);
      for (const [dx, dy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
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
    const routes = cells.filter(({ x, y, kind }) => kind.startsWith('bridge') &&
      (kind === 'bridgeX' ? tiles.has(key(x, y - 1)) && tiles.has(key(x, y + 1))
        : tiles.has(key(x - 1, y)) && tiles.has(key(x + 1, y))));
    const eventTile = routes.length && rng() < 0.7 ? routes[int(0, routes.length - 1)] : null;
    const event = eventTile ? {
      x: eventTile.x, y: eventTile.y, type: rng() < 0.55 ? 'spark' : 'trap', used: false
    } : null;
    return {
      seed, chapter, tiles, props, doors, rooms, bossGate: doors[2], spawn, cache, event,
      banks: [...banks.values()],
      bounds: [Math.min(...cells.map(t => t.x)), Math.min(...cells.map(t => t.y)), Math.max(...cells.map(t => t.x)), Math.max(...cells.map(t => t.y))],
      has: (x, y) => tiles.has(key(Math.floor(x + 0.5), Math.floor(y + 0.5)))
    };
  }

  window.VaultMap = { chapters, create, noise };
})();

