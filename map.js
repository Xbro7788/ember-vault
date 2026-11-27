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
      start: [0, 18], seals: [[-15, 7, '风蚀钟台'], [15, 2, '回水泵房']], boss: [0, -19, '沉钟庭'], cache: [-15, -7],
      trunk: [[0, 18], [0, -19]], branches: [[[0, 7], [-15, 7]], [[0, 2], [15, 2]], [[0, -7], [-15, -7]]],
      bridges: [[0, 9, 0, 12], [-8, 7, -3, 7], [4, 2, 8, 2], [0, -7, 0, -4]],
      plazas: [[0, 6, 2, 3]],
      landmarks: [[2, 20, 'tree'], [-3, 18, 'tree'], [2, 15, 'arch'], [-3, 6, 'tower'], [2, 9, 'tree'], [-5, -7, 'tree'], [6, 0, 'tower'], [2, -10, 'arch'], [-2, -4, 'wheel'], [3, 6, 'wheel']]
    },
    {
      name: '赤砂输炉', en: 'COPPERFALL FOUNDRY', accent: '#ffd092', fog: '#482c2b',
      water: ['#281c26', '#4c292d', '#8d453a', '#e49959'],
      stone: ['#806054', '#a4765d', '#d2a47b', '#65413c', '#3f2930'],
      ground: ['#684144', '#92594a', '#b87b51', '#4a3035'],
      plant: ['#75494b', '#b26950', '#e9a25d'], metal: ['#a95f46', '#f2b672'], wood: ['#563735', '#92604c', '#bd8864'],
      start: [-18, 11], seals: [[-11, -12, '冷却间'], [9, 14, '铸模工坊']], boss: [19, -12, '铜日炉心'], cache: [4, -14],
      trunk: [[-18, 11], [-18, 3], [19, 3], [19, -12]],
      branches: [[[-11, 3], [-11, -12]], [[9, 3], [9, 14]], [[1, 3], [1, -14], [4, -14]]],
      bridges: [[-18, 5, -18, 7], [-7, 3, -3, 3], [12, 3, 16, 3], [19, -3, 19, 0], [-11, -4, -11, -1]],
      plazas: [[-11, 3, 2, 2], [9, 3, 2, 2], [19, 3, 2, 2]],
      landmarks: [[-20, 12, 'tower'], [-16, 6, 'arch'], [-13, 1, 'tower'], [-2, 5, 'crystal'], [7, 5, 'tower'], [21, 0, 'arch'], [2, -8, 'crystal'], [16, 5, 'kiln'], [-15, 4, 'kiln']]
    },
    {
      name: '雪脊观测站', en: 'RIMEGLASS OBSERVATORY', accent: '#b2f2f6', fog: '#253b54',
      water: ['#152536', '#263f55', '#48728a', '#9ac6dc'],
      stone: ['#718997', '#94aeb4', '#d8e1d9', '#586e7d', '#354759'],
      ground: ['#708488', '#9babaf', '#c2d0cc', '#546e7a'],
      plant: ['#416575', '#63919e', '#a5d1d6'], metal: ['#62a6b2', '#d4f0ed'], wood: ['#474a53', '#627884', '#a0b9be'],
      start: [15, 16], seals: [[20, -4, '冰镜庭'], [-16, 14, '测风台']], boss: [-18, -16, '极星穹台'], cache: [4, -11],
      trunk: [[15, 16], [15, 8], [-6, 8], [-6, -3], [-18, -3], [-18, -16]],
      branches: [[[10, 8], [10, -4], [20, -4]], [[-6, 8], [-6, 14], [-16, 14]], [[-6, -3], [4, -3], [4, -11]]],
      bridges: [[15, 9, 15, 11], [0, 8, 7, 8], [-6, 1, -6, 4], [-14, -3, -9, -3], [-18, -8, -18, -6], [-11, 14, -8, 14]],
      plazas: [[-6, 8, 3, 2], [-6, -3, 2, 2]],
      landmarks: [[13, 18, 'crystal'], [17, 15, 'tree'], [13, 7, 'tower'], [10, 6, 'crystal'], [-4, 7, 'arch'], [-5, -5, 'tower'], [4, -5, 'crystal'], [-20, -7, 'arch'], [-3, 4, 'instrument']]
    },
    {
      name: '暮辉棱井', en: 'DUSKGLASS VAULT', accent: '#f1c7ff', fog: '#342a4a',
      water: ['#20192c', '#362845', '#65456f', '#b887c9'],
      stone: ['#756081', '#9a7d9e', '#ccb0c3', '#51425f', '#372d49'],
      ground: ['#5a496a', '#765e86', '#9276a0', '#4a3a5a'],
      plant: ['#675082', '#9b70ab', '#d6a0dc'], metal: ['#a0778c', '#fae0a9'], wood: ['#423348', '#695375', '#a384ab'],
      start: [16, -16], seals: [[15, 11, '月影井'], [-7, -16, '折光坛']], boss: [-20, 15, '暮轮中庭'], cache: [-7, 7],
      trunk: [[16, -16], [16, -5], [4, -5], [4, 15], [-20, 15]],
      branches: [[[4, 9], [4, 11], [15, 11]], [[4, -5], [-7, -5], [-7, -16]], [[4, 4], [-7, 4], [-7, 7]]],
      bridges: [[16, -11, 16, -9], [7, -5, 13, -5], [4, -2, 4, 2], [-11, 15, -3, 15], [7, 11, 9, 11]],
      plazas: [[4, -5, 2, 2], [4, 11, 2, 2]],
      landmarks: [[18, -16, 'crystal'], [14, -13, 'arch'], [18, -5, 'tower'], [2, -6, 'crystal'], [2, 5, 'arch'], [6, 12, 'tower'], [-9, 17, 'crystal'], [7, 5, 'instrument']]
    }
  ];

  function create(floor) {
    const chapter = chapters[(floor - 1) % chapters.length];
    const tiles = new Map();
    const props = [];
    const doors = [];
    const rooms = [...chapter.seals, chapter.boss].map(([cx, cy, name], id) => ({
      id, cx, cy, name, half: id === 2 ? 6.5 : 5.5, type: id === 2 ? 'boss' : 'seal', cleared: false
    }));

    function tile(x, y, kind, room) {
      tiles.set(key(x, y), { x, y, kind, room });
    }

    function pad(cx, cy, rx, ry, kind, room) {
      for (let y = cy - ry; y <= cy + ry; y++) {
        for (let x = cx - rx; x <= cx + rx; x++) tile(x, y, kind, room);
      }
    }

    function trail(points) {
      for (let i = 1; i < points.length; i++) {
        const [sx, sy] = points[i - 1];
        const [ex, ey] = points[i];
        const horizontal = sy === ey;
        for (let y = Math.min(sy, ey); y <= Math.max(sy, ey); y++) {
          for (let x = Math.min(sx, ex); x <= Math.max(sx, ex); x++) {
            pad(x, y, +!horizontal, +horizontal, 'trail');
          }
        }
      }
    }

    function doorway(room, points) {
      const [ax, ay] = points[points.length - 2];
      const dx = Math.sign(ax - room.cx);
      const dy = Math.sign(ay - room.cy);
      doors.push({ x: room.cx + dx * room.half, y: room.cy + dy * room.half, axis: dy ? 'x' : 'y', room, length: 3 });
    }

    trail(chapter.trunk);
    chapter.branches.forEach(trail);
    chapter.plazas.forEach(([x, y, rx, ry]) => pad(x, y, rx, ry, 'plaza'));
    for (const [x1, y1, x2, y2] of chapter.bridges) {
      for (const t of tiles.values()) {
        if (t.kind !== 'trail') continue;
        if (x1 === x2 && Math.abs(t.x - x1) <= 1 && t.y >= y1 && t.y <= y2) t.kind = 'bridgeY';
        if (y1 === y2 && Math.abs(t.y - y1) <= 1 && t.x >= x1 && t.x <= x2) t.kind = 'bridgeX';
      }
    }

    const [sx, sy] = chapter.start;
    pad(sx, sy, 4, 3, 'start');
    const [cx, cy] = chapter.cache;
    pad(cx, cy, 3, 3, 'cache');
    rooms.forEach((room, i) => {
      const size = Math.floor(room.half);
      pad(room.cx, room.cy, size, size, 'arena', room);
      doorway(room, i === 2 ? chapter.trunk : chapter.branches[i]);

      const gate = doors[i];
      for (const side of [-1, 1]) {
        props.push({ x: gate.x + (gate.axis === 'x' ? side * 1.75 : 0), y: gate.y + (gate.axis === 'y' ? side * 1.75 : 0), kind: 'beacon' });
      }
      const backX = Math.sign(room.cx - gate.x);
      const backY = Math.sign(room.cy - gate.y);
      const landmark = ['wheel', 'kiln', 'instrument', 'crystal'][(floor - 1) % chapters.length];
      for (const side of [-1, 1]) {
        props.push({
          x: room.cx + backX * (room.half - 0.45) + backY * side * (room.half - 1.5),
          y: room.cy + backY * (room.half - 0.45) + backX * side * (room.half - 1.5),
          kind: landmark
        });
      }
      for (const dx of [-1, 1]) {
        for (const dy of [-1, 1]) {
          props.push({ x: room.cx + dx * room.half, y: room.cy + dy * room.half, kind: i === 2 ? 'tower' : 'pillar' });
        }
      }
    });

    const scenic = [];
    for (const t of tiles.values()) {
      const { x, y, kind } = t;
      if ((kind === 'bridgeX' || kind === 'bridgeY') && (kind === 'bridgeX' ? !tiles.has(key(x, y - 1)) || !tiles.has(key(x, y + 1)) : !tiles.has(key(x - 1, y)) || !tiles.has(key(x + 1, y)))) {
        props.push({ x, y, kind: 'rail', axis: kind === 'bridgeX' ? 'x' : 'y', side: kind === 'bridgeX' ? (tiles.has(key(x, y + 1)) ? -1 : 1) : (tiles.has(key(x + 1, y)) ? -1 : 1) });
      }
      if (kind.startsWith('bridge')) continue;
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
        const bx = x + dx, by = y + dy;
        if (tiles.has(key(bx, by)) || noise(bx, by, floor) < 0.27) continue;
        scenic.push({ x: bx, y: by, kind: 'bank', z: -4 - Math.floor(noise(bx, by, 2) * 3) * 5 });
      }
    }

    chapter.landmarks.forEach(([x, y, kind]) => props.push({ x, y, kind }));
    props.push({ x: sx - 1.8, y: sy + 0.8, kind: 'beacon' }, { x: sx + 1.8, y: sy - 0.8, kind: 'beacon' });
    props.push({ x: cx + 1.8, y: cy - 1.8, kind: 'pillar' }, { x: cx - 1.8, y: cy + 1.8, kind: 'pillar' });

    const uniqueScenic = new Map(scenic.map((t) => [key(t.x, t.y), t]));
    for (const t of uniqueScenic.values()) {
      if (noise(t.x, t.y, 7) > 0.79 && !props.some((p) => Math.hypot(p.x - t.x, p.y - t.y) < 1.5)) {
        props.push({ x: t.x, y: t.y, kind: noise(t.x, t.y, 8) > 0.83 ? 'tree' : 'grass', z: t.z });
      }
    }

    const xValues = [...tiles.values()].map((t) => t.x);
    const yValues = [...tiles.values()].map((t) => t.y);
    return {
      chapter, tiles, props, doors, rooms, bossGate: doors[2], spawn: { x: sx, y: sy },
      cache: { x: cx, y: cy, type: 'chest', open: false },
      banks: [...uniqueScenic.values()],
      bounds: [Math.min(...xValues), Math.min(...yValues), Math.max(...xValues), Math.max(...yValues)],
      has: (x, y) => tiles.has(key(Math.floor(x + 0.5), Math.floor(y + 0.5)))
    };
  }

  window.VaultMap = { chapters, create, noise };
})();

