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

function reachable(map, closedGate) {
  const queue = [map.spawn];
  const seen = new Set([key(map.spawn.x, map.spawn.y)]);
  for (const { x, y } of queue) {
    for (const [dx, dy] of directions) {
      const nx = x + dx, ny = y + dy, id = key(nx, ny);
      if (seen.has(id) || !map.has(nx, ny)) continue;
      if (closedGate) {
        const { axis } = closedGate;
        const across = axis === 'x' ? 'y' : 'x';
        const a = axis === 'x' ? y : x;
        const b = axis === 'x' ? ny : nx;
        const side = closedGate[across];
        const along = axis === 'x' ? x : y;
        if ((a - side) * (b - side) < 0 && Math.abs(along - closedGate[axis]) < 1.5) continue;
      }
      seen.add(id);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen;
}

test('seeded floors vary but keep every room reachable and each battle door isolated', () => {
  const roomLayouts = new Set();
  const eventTypes = new Set();
  const routeEvents = new Set();
  const waveCounts = new Set();
  for (let floor = 1; floor <= 4; floor++) {
    for (let seed = 0; seed < 250; seed++) {
      const map = create(floor, seed);
      const available = reachable(map);
      assert.equal(available.size, map.tiles.size, `floor ${floor}, seed ${seed}`);
      for (const room of map.rooms) {
        assert.equal(map.tiles.get(key(room.cx, room.cy)).room, room);
        if (room.type === 'seal') waveCounts.add(room.waveCount);
      }
      for (const door of map.doors) {
        const availableWithGate = reachable(map, door);
        const { cx, cy } = door.room;
        assert.ok(!availableWithGate.has(key(cx, cy)), `gate bypass in floor ${floor}, seed ${seed}, room ${door.room.id}`);
        for (const other of map.rooms.filter(room => room !== door.room)) {
          assert.ok(availableWithGate.has(key(other.cx, other.cy)), `gate traps room ${other.id}, floor ${floor}, seed ${seed}`);
        }
      }
      for (const prop of map.props) {
        if (prop.kind === 'tree' || prop.kind === 'crystal') assert.ok(!map.has(prop.x, prop.y));
      }
      roomLayouts.add(JSON.stringify(map.rooms.map(({ cx, cy, rx, ry }) => [cx, cy, rx, ry])));
      eventTypes.add(map.cache.type);
      routeEvents.add(map.event?.type || 'none');
      if (map.event) assert.ok(map.tiles.get(key(map.event.x, map.event.y)).kind.startsWith('bridge'));
    }
  }
  assert.ok(roomLayouts.size >= 950);
  assert.deepEqual([...waveCounts].sort(), [2, 3]);
  assert.deepEqual([...eventTypes].sort(), ['ambush', 'armory', 'chest', 'shrine']);
  assert.deepEqual([...routeEvents].sort(), ['none', 'spark', 'trap']);
  assert.deepEqual([...create(2, 301).tiles.keys()], [...create(2, 301).tiles.keys()]);
});
