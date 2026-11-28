const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const globals = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../map.js'), 'utf8'), globals);
const { create } = globals.window.VaultMap;
const key = (x, y) => `${x},${y}`;
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function reachable(map, closed = []) {
  const queue = [map.spawn];
  const seen = new Set([key(map.spawn.x, map.spawn.y)]);
  for (const { x, y } of queue) {
    for (const [dx, dy] of directions) {
      const nx = x + dx, ny = y + dy, id = key(nx, ny);
      if (seen.has(id) || !map.has(nx, ny)) continue;
      if (closed.some(closedGate => {
        const { axis } = closedGate;
        const across = axis === 'x' ? 'y' : 'x';
        const a = axis === 'x' ? y : x;
        const b = axis === 'x' ? ny : nx;
        const side = closedGate[across];
        const along = axis === 'x' ? x : y;
        return (a - side) * (b - side) < 0 && Math.abs(along - closedGate[axis]) < 1.5;
      })) continue;
      seen.add(id);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen;
}

test('generated layouts vary, event rooms stay rare and doors cannot be bypassed', () => {
  const types = new Set(), routes = new Set(), layouts = new Set(), modes = new Set(), waves = new Set();
  const materials = new Map();
  let rareFloors = 0, lootFloors = 0, total = 0, widened = 0;
  for (let floor = 1; floor <= 9; floor++) {
    for (let seed = 0; seed < 120; seed++) {
      const map = create(floor, seed);
      const available = reachable(map);
      assert.equal(available.size, map.tiles.size, `floor ${floor}, seed ${seed}`);
      const used = materials.get(map.chapter.id) || new Set();
      for (const tile of map.tiles.values()) {
        if (!tile.road) continue;
        assert.ok(map.chapter.roads.includes(tile.road.style));
        used.add(tile.road.style);
        if (Math.abs(tile.road.lane) === 2) widened++;
      }
      materials.set(map.chapter.id, used);
      const end = map.endGate.room;
      assert.equal(end.type, floor % 3 === 0 ? 'boss' : 'exit');
      assert.equal(map.guard.type, 'combat');
      assert.equal(map.edges.filter(edge => edge.includes(end.id)).length, 1);
      assert.ok(map.edges.some(edge => edge.includes(end.id) && edge.includes(map.guard.id)));
      const combat = map.rooms.filter(room => room.type === 'combat');
      if (map.routeName === '短廊') assert.ok(combat.length <= 3);
      if (map.routeName === '深巷') assert.ok(combat.length >= 5);
      if (map.routeName === '回环') assert.ok(map.edges.length > map.rooms.length);
      routes.add(map.routeName);
      layouts.add(JSON.stringify(map.edges));
      for (const room of map.rooms) {
        assert.equal(map.tiles.get(key(room.cx, room.cy)).room, room);
        const gates = map.doors.filter(gate => gate.room === room);
        if (room.mode) {
          modes.add(room.mode.id);
          assert.ok(room.waveCount >= 3 && room.waveCount <= 5);
          assert.ok(room.rx >= 6.5 && room.ry >= 6.5);
          waves.add(room.waveCount);
        }
        if (room.type === 'boss') assert.ok(room.rx >= 9.5 && room.ry >= 9.5);
        if (!gates.length) continue;
        const limited = reachable(map, gates);
        assert.ok(!limited.has(key(room.cx, room.cy)), `gate bypass at ${floor}/${seed}/${room.id}`);
        if (room === end) {
          assert.equal(gates.length, 1);
          for (const other of map.rooms.filter(item => item !== end)) {
            assert.ok(limited.has(key(other.cx, other.cy)), 'end gate blocks a different room');
          }
        }
      }
      for (const prop of map.props) {
        if (['tree', 'crystal', 'prismRock', 'kiln'].includes(prop.kind)) assert.ok(!map.has(prop.x, prop.y));
      }
      for (const cover of map.covers) assert.equal(map.tiles.get(key(Math.round(cover.x), Math.round(cover.y))).room.type, 'combat');
      const rare = map.caches.filter(event => !['armory', 'chest'].includes(event.type));
      assert.ok(rare.length <= 1);
      assert.equal(Boolean(rare.length), map.rare);
      rareFloors += Number(map.rare);
      lootFloors += Number(map.caches.length > rare.length);
      total++;
      for (const event of map.caches) {
        types.add(event.type);
        for (const pad of [...(event.pads || []), ...(event.choices || []), ...(event.wick ? [event.wick] : [])]) {
          assert.equal(map.tiles.get(key(pad.x, pad.y)).room, event.room);
        }
        if (event.choices) assert.equal(new Set(event.choices.map(choice => choice.id)).size, 2);
      }
    }
  }
  assert.ok(layouts.size > 800);
  assert.equal(routes.size, 4);
  assert.equal(materials.size, 4);
  assert.ok([...materials.values()].every(styles => styles.size >= 2));
  assert.ok(widened > 0);
  assert.deepEqual([...waves].sort(), [3, 4, 5]);
  assert.deepEqual([...modes].sort(), ['crossfire', 'duel', 'hold', 'waves']);
  assert.deepEqual([...types].sort(), ['ambush', 'armory', 'bargain', 'beacon', 'chest', 'forge', 'relay', 'salvage', 'shrine', 'statues', 'survival']);
  assert.ok(rareFloors / total > 0.13 && rareFloors / total < 0.24);
  assert.ok(lootFloors > rareFloors * 2);
  const first = create(1, 47);
  assert.notEqual(create(2, 47, first.routeName).routeName, first.routeName);
  for (let seed = 0; seed < 20; seed++) assert.equal(create(2, seed, undefined, false).rare, false);
  assert.deepEqual([...create(2, 301).tiles.keys()], [...create(2, 301).tiles.keys()]);
});
