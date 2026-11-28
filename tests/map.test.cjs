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

test('seeded floors vary but keep every room reachable and each battle door isolated', () => {
  const roomLayouts = new Set();
  const eventTypes = new Set();
  const routeEvents = new Set();
  const waveCounts = new Set();
  const objectives = new Set();
  const topology = new Map();
  for (let floor = 1; floor <= 4; floor++) {
    for (let seed = 0; seed < 250; seed++) {
      const map = create(floor, seed);
      const available = reachable(map);
      assert.equal(available.size, map.tiles.size, `floor ${floor}, seed ${seed}`);
      for (const room of map.rooms) {
        assert.equal(map.tiles.get(key(room.cx, room.cy)).room, room);
        if (room.type === 'seal') {
          waveCounts.add(room.waveCount);
          objectives.add(room.mode.id);
        }
      }
      for (const room of map.rooms) {
        const gates = map.doors.filter(gate => gate.room === room);
        if (!gates.length) continue;
        const availableWithGates = reachable(map, gates);
        assert.ok(!availableWithGates.has(key(room.cx, room.cy)), `gate bypass in floor ${floor}, seed ${seed}, room ${room.id}`);
        if (room.type === 'boss') {
          assert.equal(gates.length, 1);
          for (const other of map.rooms.filter(item => item !== room)) {
            assert.ok(availableWithGates.has(key(other.cx, other.cy)), `boss gate traps room ${other.id}, floor ${floor}, seed ${seed}`);
          }
        }
      }
      for (const prop of map.props) {
        if (prop.kind === 'tree' || prop.kind === 'crystal') assert.ok(!map.has(prop.x, prop.y));
      }
      roomLayouts.add(JSON.stringify(map.rooms.map(({ cx, cy, rx, ry }) => [cx, cy, rx, ry])));
      assert.equal(new Set(map.rooms.filter(room => room.type === 'seal').map(room => room.mode.id)).size, 2);
      assert.ok(map.caches.length >= 3 && map.caches.length <= 5);
      assert.equal(new Set(map.caches.map(event => event.type)).size, map.caches.length);
      for (const event of map.caches) {
        eventTypes.add(event.type);
        for (const pad of event.pads || []) assert.equal(map.tiles.get(key(pad.x, pad.y)).room, event.room);
      }
      assert.ok(map.eventsOnRoute.length <= 2);
      for (const event of map.eventsOnRoute) {
        routeEvents.add(event.type);
        assert.ok(map.tiles.get(key(event.x, event.y)).kind.startsWith('bridge'));
      }
      topology.set(map.routeName, JSON.stringify(map.edges));
    }
  }
  assert.ok(roomLayouts.size >= 950);
  assert.deepEqual([...waveCounts].sort(), [1, 2, 3]);
  assert.deepEqual([...objectives].sort(), ['crossfire', 'duel', 'hold', 'waves']);
  assert.equal(topology.size, 5);
  assert.equal(new Set(topology.values()).size, 5);
  const first = create(1, 47);
  assert.notEqual(create(2, 47, first.routeName).routeName, first.routeName);
  assert.deepEqual([...eventTypes].sort(), ['ambush', 'armory', 'bargain', 'chest', 'relay', 'salvage', 'shrine', 'survival']);
  assert.deepEqual([...routeEvents].sort(), ['spark', 'trap']);
  assert.deepEqual([...create(2, 301).tiles.keys()], [...create(2, 301).tiles.keys()]);
});
