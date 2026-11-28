(() => {
  'use strict';

  const key = (x, y) => `${x},${y}`;
  const noise = (x, y, salt = 0) => {
    const n = Math.sin(x * 97.3 + y * 57.1 + salt * 39.2) * 43758.5453;
    return n - Math.floor(n);
  };

  const chapters = [
    {
      id: 'moss', roads: ['planks', 'causeway', 'planks'], name: '苔潮水闸', en: 'MOSSWATER LOCKS', accent: '#a5e9ae', fog: '#153b37',
      water: ['#102729', '#20413f', '#2b6460', '#77b0a5'],
      stone: ['#64756a', '#7f8b78', '#afb099', '#475951', '#314641'],
      ground: ['#486448', '#5d7953', '#72905f', '#29473b'],
      plant: ['#386448', '#699349', '#9bb65c'], metal: ['#b98752', '#e7c783'], wood: ['#493a2e', '#8a694a', '#ac8d62'],
      boss: '沉钟庭'
    },
    {
      id: 'forge', roads: ['grate', 'tracks', 'rivets'], name: '赤砂输炉', en: 'COPPERFALL FOUNDRY', accent: '#ffd092', fog: '#482c2b',
      water: ['#281c26', '#4c292d', '#8d453a', '#e49959'],
      stone: ['#806054', '#a4765d', '#d2a47b', '#65413c', '#3f2930'],
      ground: ['#684144', '#92594a', '#b87b51', '#4a3035'],
      plant: ['#75494b', '#b26950', '#e9a25d'], metal: ['#a95f46', '#f2b672'], wood: ['#563735', '#92604c', '#bd8864'],
      boss: '铜日炉心'
    },
    {
      id: 'rime', roads: ['glass', 'rimeway', 'truss'], name: '雪脊观测站', en: 'RIMEGLASS OBSERVATORY', accent: '#b2f2f6', fog: '#253b54',
      water: ['#152536', '#263f55', '#48728a', '#9ac6dc'],
      stone: ['#718997', '#94aeb4', '#d8e1d9', '#586e7d', '#354759'],
      ground: ['#708488', '#9babaf', '#c2d0cc', '#546e7a'],
      plant: ['#416575', '#63919e', '#a5d1d6'], metal: ['#62a6b2', '#d4f0ed'], wood: ['#474a53', '#627884', '#a0b9be'],
      boss: '极星穹台'
    },
    {
      id: 'dusk', roads: ['inlay', 'prism', 'inlay'], name: '暮辉棱井', en: 'DUSKGLASS VAULT', accent: '#f1c7ff', fog: '#342a4a',
      water: ['#20192c', '#362845', '#65456f', '#b887c9'],
      stone: ['#756081', '#9a7d9e', '#ccb0c3', '#51425f', '#372d49'],
      ground: ['#5a496a', '#765e86', '#9276a0', '#4a3a5a'],
      plant: ['#675082', '#9b70ab', '#d6a0dc'], metal: ['#a0778c', '#fae0a9'], wood: ['#423348', '#695375', '#a384ab'],
      boss: '暮轮中庭'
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
    salvage: { name: '散落的补给', color: '#8fe8cf', hint: '找齐三份补给' },
    statues: { name: '沉祷双像', color: '#e3cb9a', hint: '靠近一座神像 · 二选一' },
    forge: { name: '余烬锻炉', color: '#ffc295', hint: '强化武器 · 18 余烬' },
    beacon: { name: '失火灯塔', color: '#b8ccff', hint: '拾取灯芯后返回' }
  };
  const combatModes = [
    { id: 'waves', label: '守卫室' }, { id: 'duel', label: '精英室' },
    { id: 'crossfire', label: '炮位' }, { id: 'hold', label: '突袭室' }
  ];
  const directions = [[1,0], [0,1], [-1,0], [0,-1]];
  function neighbors(id) {
    const x = id % 4, y = Math.floor(id / 4);
    return directions.map(([dx, dy]) => [x + dx, y + dy])
      .filter(([nx, ny]) => nx >= 0 && nx < 4 && ny >= 0 && ny < 4)
      .map(([nx, ny]) => nx + ny * 4);
  }

  function create(floor, seed = Math.floor(Math.random() * 4294967296), previousRoute, allowRare = true) {
    const chapterIndex = (floor - 1) % chapters.length;
    const chapter = chapters[chapterIndex];
    const rng = random(seed ^ Math.imul(floor, 0x9E3779B9));
    const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
    function shuffle(values) {
      const result = [...values];
      for (let i = result.length - 1; i > 0; i--) {
        const j = int(0, i);
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    }
    function walk(path, count) {
      if (path.length === count) return path;
      for (const id of shuffle(neighbors(path[path.length - 1]))) {
        if (path.includes(id)) continue;
        const next = walk([...path, id], count);
        if (next) return next;
      }
    }

    const routes = ['短廊', '深巷', '分岔', '回环'].filter(name => name !== previousRoute);
    let routeName = routes[int(0, routes.length - 1)];
    const combatCount = routeName === '短廊' ? int(2, 3) : routeName === '深巷' ? int(5, 6) : int(3, 5);
    const start = int(0, 15);
    let path, link;
    function findLoop(chain) {
      const links = [];
      chain.slice(0, -1).forEach((id, i) => {
        for (const via of neighbors(id).filter(cell => !chain.includes(cell))) {
          for (const other of neighbors(via)) {
            const j = chain.indexOf(other);
            if (j >= i + 2 && j < chain.length - 1) links.push([id, via, other]);
          }
        }
      });
      return shuffle(links)[0];
    }
    for (let attempt = 0; attempt < 10; attempt++) {
      path = walk([start], combatCount + 2);
      if (routeName !== '回环') break;
      link = findLoop(path);
      if (link) break;
    }
    if (routeName === '回环' && !link) routeName = previousRoute === '分岔' ? '深巷' : '分岔';
    const goal = path[path.length - 1];
    const guard = path[path.length - 2];
    const edges = path.slice(1).map((id, index) => [path[index], id]);
    const used = new Set(path);
    const branchEnds = path.slice(0, -2);
    function attach() {
      for (const parent of shuffle(branchEnds)) {
        const next = shuffle(neighbors(parent).filter(id => !used.has(id)))[0];
        if (next === undefined) continue;
        used.add(next);
        edges.push([parent, next]);
        return next;
      }
    }
    if (link) {
      const [before, via, after] = link;
      used.add(via);
      edges.push([before, via], [via, after]);
    }
    if (routeName === '分岔') {
      const count = int(1, 2);
      for (let i = 0; i < count; i++) {
        const next = attach();
        if (next !== undefined) branchEnds.push(next);
      }
    }
    const rare = new Map();
    if (allowRare && rng() < 0.20) {
      const id = attach();
      if (id !== undefined) rare.set(id, shuffle(['shrine', 'ambush', 'survival', 'relay', 'bargain', 'salvage', 'statues', 'forge', 'beacon'])[0]);
    }
    if (floor === 1 || rng() < 0.58) {
      const id = attach();
      if (id !== undefined) rare.set(id, floor === 1 || rng() < 0.44 ? 'armory' : 'chest');
    }

    function axis() {
      const coords = [0];
      while (coords.length < 4) coords.push(coords[coords.length - 1] + int(22, 26));
      const offset = Math.round(coords[3] / 2);
      return coords.map(value => value - offset);
    }
    const xs = axis(), ys = axis();
    const positions = Array.from({ length: 16 }, (_, i) => ({ x: xs[i % 4], y: ys[Math.floor(i / 4)] }));
    const tiles = new Map(), props = [], doors = [], rooms = [], covers = [];
    const spawn = positions[start];
    const byId = new Map();
    const caches = [];
    const bossFloor = floor % 3 === 0;
    const modeDeck = shuffle(combatModes);

    function pad(cx, cy, rx, ry, kind, room) {
      for (let y = cy - ry; y <= cy + ry; y++) {
        for (let x = cx - rx; x <= cx + rx; x++) tiles.set(key(x, y), { x, y, kind, room });
      }
    }

    function segment(a, b, road, wideAt) {
      const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
      const length = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      if (!length) return;
      for (let i = 0; i <= length; i++) {
        const width = wideAt?.(i) ? 2 : 1;
        const cx = a.x + dx * i, cy = a.y + dy * i;
        for (let lane = -width; lane <= width; lane++) {
          const x = cx + Math.abs(dy) * lane, y = cy + Math.abs(dx) * lane;
          tiles.set(key(x, y), { x, y, kind: road.bridge ? dx ? 'bridgeX' : 'bridgeY' : 'trail',
            road: { style: road.style, axis: dx ? 'x' : 'y', lane, edge: Math.abs(lane) === width } });
        }
      }
    }

    function connect(a, b, fromRoom, toRoom) {
      const horizontal = a.y === b.y;
      const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
      const length = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      const begin = Math.ceil((horizontal ? fromRoom?.rx : fromRoom?.ry) ?? 3.5) + 2;
      const end = length - Math.ceil((horizontal ? toRoom?.rx : toRoom?.ry) ?? 3.5) - 2;
      const point = (step, offset = 0) => ({ x: a.x + dx * step + Math.abs(dy) * offset,
        y: a.y + dy * step + Math.abs(dx) * offset });
      const style = chapter.roads[int(0, chapter.roads.length - 1)];
      const road = { style, bridge: style !== 'causeway' && style !== 'rivets' && style !== 'rimeway' };
      const shape = rng();
      if (end - begin >= 6 && shape < 0.4) {
        const jog = int(2, 3) * (rng() < 0.5 ? -1 : 1);
        const turns = [a, point(begin), point(begin, jog), point(end, jog), point(end), b];
        for (let i = 1; i < turns.length; i++) segment(turns[i - 1], turns[i], road);
      } else {
        segment(a, b, road, i => shape > 0.62 && i >= begin && i <= end && end - begin >= 2);
      }
    }

    let fights = 0;
    for (const id of used) {
      if (id === start) continue;
      const { x, y } = positions[id];
      const end = id === goal;
      const special = rare.get(id);
      const mode = !end && !special ? modeDeck[fights++ % modeDeck.length] : null;
      const size = end && bossFloor ? [int(9, 10), int(9, 10)] :
        mode ? [int(6, 9), int(6, 8)] : [int(4, 6), int(4, 6)];
      const waveCount = !mode ? special === 'ambush' ? 2 : 1 :
        mode.id === 'duel' ? 3 : mode.id === 'waves' && floor >= 7 && size[0] + size[1] >= 16 ? 5 :
          floor >= 3 && (mode.id === 'waves' || mode.id === 'crossfire' || rng() < 0.5) ? 4 : 3;
      const room = {
        id, cx: x, cy: y,
        rx: size[0] + 0.5, ry: size[1] + 0.5,
        type: end ? bossFloor ? 'boss' : 'exit' : special ? 'special' : 'combat',
        name: end ? bossFloor ? chapter.boss : '下层入口' : special ? specials[special].name : mode.label,
        mode,
        waveCount,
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
        if (special === 'statues') {
          const choices = shuffle([
            { id: 'ember', name: '炉火神像', hint: '每四次射击追加火弹', color: '#ffbd88' },
            { id: 'ward', name: '守门神像', hint: '每次入战抵挡一击', color: '#b8e3d2' },
            { id: 'wind', name: '旅风神像', hint: '冲刺冷却缩短 25%', color: '#c6c5ff' }
          ]).slice(0, 2);
          item.choices = choices.map((choice, i) => ({ ...choice, x: x + (i === 0 ? -2 : 2), y }));
        }
        if (special === 'beacon') item.wick = { x: x + (rng() < 0.5 ? -3 : 3), y: y - 2, taken: false };
        room.event = item;
        caches.push(item);
      }
      rooms.push(room);
      byId.set(id, room);
    }

    let endGate;
    for (const [from, to] of edges) {
      const a = positions[from], b = positions[to];
      const horizontal = a.y === b.y;
      connect(a, b, byId.get(from), byId.get(to));
      for (const [id, point, other] of [[from, a, b], [to, b, a]]) {
        const room = byId.get(id);
        if (!room || (room.type === 'special' && !['ambush', 'survival'].includes(room.event?.type))) continue;
        const dx = horizontal ? Math.sign(other.x - point.x) : 0;
        const dy = horizontal ? 0 : Math.sign(other.y - point.y);
        const gate = { x: point.x + dx * room.rx, y: point.y + dy * room.ry, axis: dx ? 'y' : 'x', length: 3, room };
        doors.push(gate);
        if (id === goal) endGate = gate;
      }
    }

    pad(spawn.x, spawn.y, 3, 3, 'start');
    for (const room of rooms) {
      pad(room.cx, room.cy, Math.floor(room.rx), Math.floor(room.ry), 'arena', room);
      for (const [dx, dy] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
        if (dx === dy && room.type !== 'boss' && room.style % 2) continue;
        props.push({ x: room.cx + dx * room.rx, y: room.cy + dy * room.ry,
          kind: 'landmark', tall: room.type === 'boss' });
      }
    }

    for (const room of rooms) {
      if (room.type !== 'combat' || room.mode.id === 'duel' || rng() > 0.56) continue;
      const sign = rng() < 0.5 ? -1 : 1;
      const spacingX = room.rx >= 8 ? 3.25 : 2.55;
      const spacingY = room.ry >= 7 ? 2.6 : 1.8;
      for (const [dx, dy] of [[spacingX, spacingY * sign], [-spacingX, -spacingY * sign]]) {
        const cover = { x: room.cx + dx, y: room.cy + dy, r: 0.53, kind: 'cover' };
        covers.push(cover);
        props.push(cover);
      }
    }

    const banks = new Map();
    for (const { x, y, kind, road } of tiles.values()) {
      if (kind.startsWith('bridge')) {
        const alongX = kind === 'bridgeX';
        for (const side of [-1, 1]) {
          if (!tiles.has(key(x + (alongX ? 0 : side), y + (alongX ? side : 0)))) {
            props.push({ x, y, kind: 'rail', axis: alongX ? 'x' : 'y', side, material: road?.style });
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
      const plant = ['tree', 'kiln', 'crystal', 'prismRock'][chapterIndex];
      const kind = roll < 0.052 && !tiles.has(key(bank.x + 1, bank.y + 1)) &&
        !props.some((p) => Math.hypot(p.x - bank.x, p.y - bank.y) < 2.4) ? plant : 'grass';
      props.push({ x: bank.x, y: bank.y, kind, z: bank.z });
    }

    const cells = [...tiles.values()];
    return {
      seed, chapter, routeName, edges, tiles, props, doors, rooms, endGate, spawn, caches, covers,
      guard: byId.get(guard), rare: [...rare.values()].some(type => type !== 'armory' && type !== 'chest'),
      banks: [...banks.values()],
      bounds: [Math.min(...cells.map(t => t.x)), Math.min(...cells.map(t => t.y)), Math.max(...cells.map(t => t.x)), Math.max(...cells.map(t => t.y))],
      has: (x, y) => tiles.has(key(Math.floor(x + 0.5), Math.floor(y + 0.5)))
    };
  }

  window.VaultMap = { chapters, create, noise };
})();

