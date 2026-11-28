(() => {
  'use strict';
  const { noise } = window.VaultMap;
  const TX = 26, TY = 13;
  const xy = (x, y, z = 0) => [(x - y) * TX, (x + y) * TY - z];

  function poly(ctx, points, color, stroke) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function surface(ctx, x, y, w, d, z, color, stroke) {
    poly(ctx, [xy(x, y, z), xy(x + w, y, z), xy(x + w, y + d, z), xy(x, y + d, z)], color, stroke);
  }

  function block(ctx, x, y, w, d, base, h, colors) {
    const z = base + h;
    poly(ctx, [xy(x, y + d, z), xy(x + w, y + d, z), xy(x + w, y + d, base), xy(x, y + d, base)], colors[2]);
    poly(ctx, [xy(x + w, y, z), xy(x + w, y + d, z), xy(x + w, y + d, base), xy(x + w, y, base)], colors[1]);
    surface(ctx, x, y, w, d, z, colors[0]);
  }

  function pillar(ctx, x, y, z, chapter, tower = false, lantern = false) {
    const { stone: [_, light, ivory, dark, shade], metal: [bronze, gold], accent } = chapter;
    const h = tower ? 48 : lantern ? 16 : 22;
    block(ctx, x - 0.48, y - 0.48, 0.96, 0.96, z, 5, [light, dark, shade]);
    block(ctx, x - 0.33, y - 0.34, 0.66, 0.68, z + 5, h - 5, [light, dark, shade]);
    for (let step = 11; step < h; step += 12) {
      block(ctx, x - 0.37, y - 0.38, 0.74, 0.76, z + step, 2, [light, shade, dark]);
    }
    block(ctx, x - 0.43, y - 0.43, 0.86, 0.86, z + h, 5, [ivory, light, dark]);
    if (lantern || tower) {
      const [px, py] = xy(x, y, z + h + 8);
      const halo = ctx.createRadialGradient(px, py, 1, px, py, 17);
      halo.addColorStop(0, gold + '83');
      halo.addColorStop(1, gold + '00');
      ctx.fillStyle = halo;
      ctx.fillRect(px - 17, py - 17, 34, 34);
      block(ctx, x - 0.226, y - 0.226, 0.452, 0.452, z + h + 5, 8, ['#fff5bb', gold, accent]);
      block(ctx, x - 0.28, y - 0.28, 0.56, 0.56, z + h + 13, 3, [gold, bronze, shade]);
    }
  }

  function shadow(ctx, x, y, z, r) {
    const [px, py] = xy(x, y, z);
    ctx.fillStyle = '#08181848';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, r * TX, r * TY * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function tree(ctx, x, y, z, chapter) {
    const h = 32 + Math.floor(noise(x, y, 19) * 21);
    const [dark, green, sun] = chapter.plant;
    shadow(ctx, x, y, z, 0.9);
    block(ctx, x - 0.16, y - 0.16, 0.34, 0.34, z, h, [chapter.wood[2], chapter.wood[1], chapter.wood[0]]);
    block(ctx, x - 0.84, y - 0.9, 1.16, 1.18, z + h - 13, 12, [green, dark, chapter.ground[3]]);
    block(ctx, x - 0.17, y - 0.69, 1.02, 1.5, z + h - 6, 12, [green, dark, chapter.ground[3]]);
    block(ctx, x - 0.72, y - 0.35, 1.16, 1.08, z + h - 2, 14, [sun, green, dark]);
    block(ctx, x - 0.54, y - 0.31, 0.57, 0.56, z + h + 12, 6, [sun, green, dark]);
    surface(ctx, x - 0.46, y - 0.25, 0.23, 0.19, z + h + 18, '#ffffff24');
    block(ctx, x + 0.37, y + 0.2, 0.38, 0.36, z + h - 12, 12, [green, dark, chapter.ground[3]]);
  }

  function crystal(ctx, x, y, z, h, chapter) {
    block(ctx, x - 0.19, y - 0.17, 0.38, 0.34, z, h, ['#e4f4e5', chapter.accent, chapter.stone[3]]);
    block(ctx, x - 0.105, y - 0.095, 0.22, 0.2, z + h, 6, ['#fbffe8', chapter.accent, chapter.stone[1]]);
  }

  function prop(ctx, p, chapter) {
    const { x, y, kind, z = 0 } = p;
    const { stone, wood } = chapter;
    if (kind === 'cover') {
      shadow(ctx, x, y, z, 0.6);
      block(ctx, x - 0.42, y - 0.42, 0.84, 0.84, z, 13, [stone[1], stone[3], stone[4]]);
      block(ctx, x - 0.29, y - 0.29, 0.58, 0.58, z + 13, 4, [stone[2], stone[0], stone[3]]);
    } else if (kind === 'tree') {
      tree(ctx, x, y, z, chapter);
    } else if (kind === 'tower' || kind === 'beacon' || kind === 'pillar') {
      shadow(ctx, x, y, z, 0.65);
      pillar(ctx, x, y, z, chapter, kind === 'tower', kind === 'beacon');
    } else if (kind === 'arch') {
      shadow(ctx, x, y, z, 1.15);
      pillar(ctx, x - 0.65, y, z, chapter, false, false);
      pillar(ctx, x + 0.65, y, z, chapter, false, false);
      block(ctx, x - 1.1, y - 0.43, 2.2, 0.86, z + 25, 10, [stone[2], stone[1], stone[3]]);
      block(ctx, x - 0.31, y - 0.47, 0.62, 0.94, z + 33, 8, [stone[1], chapter.metal[0], stone[4]]);
    } else if (kind === 'crystal') {
      shadow(ctx, x, y, z, 1);
      block(ctx, x - 0.64, y - 0.63, 1.3, 1.15, z - 5, 8, [stone[1], stone[3], stone[4]]);
      crystal(ctx, x - 0.34, y - 0.3, z, 18, chapter);
      crystal(ctx, x + 0.09, y - 0.24, z, 35, chapter);
      crystal(ctx, x + 0.38, y + 0.11, z, 12, chapter);
    } else if (kind === 'wheel' || kind === 'kiln' || kind === 'instrument') {
      shadow(ctx, x, y, z, 1.05);
      const [copper, gold] = chapter.metal;
      block(ctx, x - 0.68, y - 0.64, 1.36, 1.28, z - 5, 10, [stone[1], stone[3], stone[4]]);
      if (kind === 'wheel') {
        block(ctx, x - 0.14, y - 0.50, 0.28, 1, z + 3, 14, [stone[2], stone[3], stone[4]]);
        for (const [start, finish, height] of [[-0.54, 0.54, 13], [-0.7, -0.48, 18], [0.48, 0.7, 18], [-0.54, 0.54, 38]]) {
          block(ctx, x + start, y - 0.13, finish - start, 0.27, z + height, height === 18 ? 22 : 5, [gold, copper, wood[0]]);
        }
        block(ctx, x - 0.45, y - 0.11, 0.9, 0.22, z + 25, 4, [gold, copper, wood[0]]);
        block(ctx, x - 0.12, y - 0.12, 0.24, 0.24, z + 16, 23, [gold, copper, wood[0]]);
      } else if (kind === 'kiln') {
        block(ctx, x - 0.53, y - 0.50, 1.06, 1.0, z + 5, 24, [copper, stone[3], stone[4]]);
        block(ctx, x + 0.50, y - 0.31, 0.09, 0.59, z + 12, 11, [gold, '#f3a562', '#f2ce7a']);
        block(ctx, x - 0.43, y - 0.42, 0.82, 0.84, z + 29, 7, [gold, copper, stone[3]]);
        block(ctx, x - 0.30, y - 0.31, 0.41, 0.41, z + 36, 16, [stone[2], stone[1], stone[3]]);
      } else {
        pillar(ctx, x, y, z + 4, chapter);
        block(ctx, x - 0.50, y - 0.11, 1.0, 0.22, z + 31, 6, [gold, copper, stone[3]]);
        block(ctx, x - 0.14, y - 0.12, 0.28, 0.24, z + 37, 13, [stone[2], chapter.accent, stone[3]]);
        block(ctx, x - 0.48, y - 0.13, 0.16, 0.26, z + 36, 8, [gold, copper, stone[3]]);
        block(ctx, x + 0.32, y - 0.13, 0.16, 0.26, z + 36, 8, [gold, copper, stone[3]]);
      }
    } else if (kind === 'rail') {
      const rx = x + (p.axis === 'y' ? 0.39 * p.side : 0);
      const ry = y + (p.axis === 'x' ? 0.39 * p.side : 0);
      const colors = [wood[2], wood[1], wood[0]];
      block(ctx, rx - 0.09, ry - 0.09, 0.18, 0.18, 0, 15, colors);
      block(ctx, rx - (p.axis === 'x' ? 0.5 : 0.057), ry - (p.axis === 'y' ? 0.5 : 0.057), p.axis === 'x' ? 1 : 0.114, p.axis === 'y' ? 1 : 0.114, 9, 3, colors);
    } else {
      for (let i = 0; i < 4; i++) {
        const gx = x + noise(x + i, y, 12) * 0.62 - 0.31;
        const gy = y + noise(x, y + i, 13) * 0.62 - 0.31;
        block(ctx, gx, gy, 0.085, 0.09, z, 4 + i * 2.4, [chapter.plant[2], chapter.plant[1], chapter.plant[0]]);
      }
    }
  }

  function drawTile(ctx, t, map) {
    const { x, y, room, kind, z = 0 } = t;
    const { stone, ground, wood, metal } = map.chapter;
    const r = noise(x, y);
    const bridge = kind.startsWith('bridge');
    const trail = kind === 'trail' || kind === 'bank';
    const rim = trail && (!map.has(x + 1, y) || !map.has(x, y + 1) || !map.has(x - 1, y) || !map.has(x, y - 1));
    const span = (dx, dy) => map.has(x + dx, y + dy) && !t.z;
    const height = bridge ? 7 : kind === 'bank' ? 13 : 23 + Math.floor(noise(x, y, 5) * 4) * 4;
    const top = trail ? ground[r > 0.73 ? 2 : r > 0.24 ? 1 : 0] : stone[r > 0.76 ? 1 : 0];

    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      if (span(dx, dy)) continue;
      const ax = x - 0.5 + dx, ay = y - 0.5 + dy;
      const bx = ax + dy, by = ay + dx;
      const bands = bridge ? [wood[1], wood[0]] : dx ? [stone[3], stone[4], ground[3]] : [ground[3], stone[3], stone[4]];
      for (let i = 0; i < bands.length; i++) {
        const a = z - height * i / bands.length;
        const b = z - height * (i + 1) / bands.length;
        poly(ctx, [xy(ax, ay, a), xy(bx, by, a), xy(bx, by, b), xy(ax, ay, b)], bands[i]);
      }
      if (!bridge) {
        for (let i = 0; i < 2; i++) {
          const q = noise(x + i, y, 12);
          const d = z - 4 - i * 8;
          poly(ctx, [xy(ax + q * dy, ay + q * dx, d), xy(ax + (q + 0.17) * dy, ay + (q + 0.17) * dx, d), xy(ax + (q + 0.17) * dy, ay + (q + 0.17) * dx, d - 3), xy(ax + q * dy, ay + q * dx, d - 3)], '#09182033');
        }
      }
    }

    surface(ctx, x - 0.505, y - 0.505, 1.01, 1.01, z, bridge ? wood[0] : top);
    if (bridge) {
      for (let i = 0; i < 3; i++) {
        const a = i / 3 - 0.48;
        const alongX = kind === 'bridgeX';
        surface(ctx, x + (alongX ? a : -0.49), y + (alongX ? -0.49 : a), alongX ? 0.3 : 0.98, alongX ? 0.98 : 0.3, z, wood[noise(x, y, i + 7) > 0.68 ? 2 : 1]);
      }
    } else {
      if (!trail) {
        surface(ctx, x - 0.47, y - 0.47, 0.94, 0.94, z, top, '#14252b60');
        surface(ctx, x - 0.445, y - 0.444, 0.87, 0.05, z, '#ffffff25');
      }
      if (room) {
        const ax = Math.abs(x - room.cx), ay = Math.abs(y - room.cy);
        if (ax === Math.floor(room.rx) - 1 || ay === Math.floor(room.ry) - 1) {
          surface(ctx, x - 0.42, y - 0.42, 0.84, 0.84, z, room.type === 'boss' ? stone[3] : ground[0]);
          if ((ax + ay) % 2 === 0) surface(ctx, x - 0.11, y - 0.11, 0.22, 0.22, z, metal[1]);
        }
        const ring = room.type === 'boss' ? 4 : 2;
        const motif = room.style === 0 ? ax + ay === ring :
          room.style === 1 ? (ax === 1 || ay === 1) && ax + ay < 5 :
          room.style === 2 ? ax === ay && ax > 0 && ax < 4 :
          (ax === 0 || ay === 0) && (ax + ay) % 2 === 0;
        if (motif || (ax === 0 && ay === 0)) {
          surface(ctx, x - 0.31, y - 0.31, 0.62, 0.62, z, stone[3]);
          surface(ctx, x - 0.25, y - 0.25, 0.51, 0.51, z, metal[0]);
          surface(ctx, x - 0.11, y - 0.11, 0.22, 0.22, z, metal[1]);
          surface(ctx, x - 0.23, y - 0.23, 0.45, 0.035, z, '#fff8ca66');
        } else if (r > 0.91 && ax + ay > 4) {
          surface(ctx, x - 0.43, y - 0.43, 0.24, 0.13, z, ground[2]);
          surface(ctx, x - 0.43, y - 0.3, 0.12, 0.17, z, ground[1]);
        }
      } else if (kind === 'start' && r < 0.19) {
        surface(ctx, x - 0.37, y - 0.38, 0.51, 0.6, z, ground[1]);
      } else if (kind === 'trail' && !rim && r > 0.25) {
        surface(ctx, x - 0.36, y - 0.37, 0.7, 0.74, z, ground[2]);
        surface(ctx, x - 0.34, y - 0.35, 0.67, 0.05, z, '#ffffff3d');
      }
      for (let i = 0; i < 4; i++) {
        const px = x - 0.41 + noise(x, y, i * 2 + 10) * 0.74;
        const py = y - 0.41 + noise(x, y, i * 2 + 11) * 0.74;
        surface(ctx, px, py, 0.045 + noise(y, x, i + 17) * 0.14, 0.04 + i % 3 * 0.025, z, i % 3 === 0 ? '#eff6d925' : '#16282728');
      }
    }
  }

  function bake(map) {
    const sorted = [...map.banks, ...map.tiles.values()].sort((a, b) => a.x + a.y - b.x - b.y);
    const size = 768;
    const chunks = new Map();
    for (const tile of sorted) {
      const [x, y] = xy(tile.x, tile.y);
      const z = tile.z || 0;
      for (let row = Math.floor((y - z - 15) / size); row <= Math.floor((y - z + 55) / size); row++) {
        for (let col = Math.floor((x - 30) / size); col <= Math.floor((x + 30) / size); col++) {
          const id = `${col},${row}`;
          let chunk = chunks.get(id);
          if (!chunk) {
            const image = document.createElement('canvas');
            image.width = image.height = size;
            const brush = image.getContext('2d');
            chunk = { image, brush, left: col * size, top: row * size };
            brush.translate(-chunk.left, -chunk.top);
            chunks.set(id, chunk);
          }
          drawTile(chunk.brush, tile, map);
        }
      }
    }
    return [...chunks.values()];
  }

  function terrain(ctx, chunks, view) {
    for (const { image, left, top } of chunks) {
      if (left > view.right || left + image.width < view.left ||
          top > view.bottom || top + image.height < view.top) continue;
      ctx.drawImage(image, left, top);
    }
  }

  function water(ctx, map, time, view) {
    const { left, right, top, bottom } = view;
    const colors = map.chapter.water;
    const gradient = ctx.createLinearGradient(left, top, right, bottom);
    gradient.addColorStop(0, colors[2]);
    gradient.addColorStop(0.52, colors[1]);
    gradient.addColorStop(1, colors[0]);
    ctx.fillStyle = gradient;
    ctx.fillRect(left, top, right - left, bottom - top);
    const row = 23, col = 61;
    for (let y = Math.floor(top / row); y <= bottom / row; y++) {
      for (let x = Math.floor(left / col) - 1; x <= right / col; x++) {
        const n = noise(x, y, 10);
        const px = x * col + n * 42 + Math.sin(time * 0.6 + n * 14) * 7;
        const py = y * row + noise(x, y, 11) * 16;
        ctx.fillStyle = n > 0.56 ? colors[3] + '48' : colors[3] + '25';
        ctx.fillRect(Math.floor(px), Math.floor(py), 8 + Math.floor(n * 31), n > 0.65 ? 2 : 1);
        if (n > 0.77) ctx.fillRect(Math.floor(px - 7), Math.floor(py + 4), 5, 1);
      }
    }
  }

  function label(ctx, x, y, main, detail, color) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 11px "Microsoft YaHei", sans-serif';
    const width = Math.max(ctx.measureText(main).width + 18, 62);
    const height = detail ? 30 : 19;
    ctx.fillStyle = '#142321ee';
    ctx.fillRect(x - width / 2, y - height / 2, width, height);
    ctx.fillStyle = color;
    ctx.fillRect(x - width / 2, y + height / 2 - 1, width, 1);
    ctx.fillText(main, x, y - (detail ? 5 : 0));
    if (detail) {
      ctx.font = '9px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#e3ecdc';
      ctx.fillText(detail, x, y + 7);
    }
    ctx.restore();
  }

  function gate(ctx, door, chapter, blocked, time) {
    const [px, py] = xy(door.x, door.y);
    const alongX = door.axis === 'x';
    const color = door.room.cleared ? '#a5e9ae' : blocked ? '#ffd18c' : chapter.accent;
    surface(ctx, door.x - (alongX ? 1.5 : 0.125), door.y - (alongX ? 0.125 : 1.5), alongX ? 3 : 0.25, alongX ? 0.25 : 3, 0.25, color);
    if (blocked) {
      ctx.save();
      ctx.globalAlpha = 0.14 + (Math.sin(time * 2.8) + 1) * 0.045;
      const ax = door.x - (alongX ? 1.48 : 0), ay = door.y - (alongX ? 0 : 1.48);
      const bx = door.x + (alongX ? 1.48 : 0), by = door.y + (alongX ? 0 : 1.48);
      poly(ctx, [xy(ax, ay, 0), xy(bx, by, 0), xy(bx, by, 24), xy(ax, ay, 24)], color);
      ctx.restore();
      for (let i = -2; i <= 2; i++) {
        const x = door.x + (alongX ? i * 0.56 : 0), y = door.y + (alongX ? 0 : i * 0.56);
        block(ctx, x - 0.045, y - 0.045, 0.09, 0.09, 0, 24, [color, '#f5b568', '#a4765d']);
      }
    }
    const end = door.room.type === 'exit' || door.room.type === 'boss';
    const detail = door.room.cleared ? '' : end ? blocked ? '清理前一间' : '已开放' :
      blocked ? '战斗中' : door.room.type === 'special' ? '可选挑战' : '';
    label(ctx, px, py - 42, door.room.name, detail, color);
  }

  function signal(ctx, room, chapter, time) {
    const { cx, cy } = room;
    const [px, py] = xy(cx, cy);
    for (const [dx, dy] of [[-2, 0], [0, -2], [2, 0], [0, 2]]) {
      surface(ctx, cx + dx - 0.29, cy + dy - 0.29, 0.58, 0.58, 0.5, chapter.accent + '68');
    }
    const lift = 8 + Math.sin(time * 2) * 2;
    poly(ctx, [[px, py - lift - 13], [px + 7, py - lift - 7], [px, py - lift], [px - 7, py - lift - 7]], chapter.accent);
    poly(ctx, [[px, py - lift - 10], [px + 3, py - lift - 7], [px, py - lift - 4], [px - 3, py - lift - 7]], '#fbffdf');
  }

  function chest(ctx, item, chapter) {
    const { x, y, open } = item;
    const [px, py] = xy(x, y);
    shadow(ctx, x, y, 0, 0.56);
    block(ctx, x - 0.39, y - 0.29, 0.78, 0.58, 0, 14, [chapter.wood[1], chapter.wood[0], '#211f1d']);
    block(ctx, x - 0.40, y - 0.30 + (open ? -0.3 : 0), 0.8, open ? 0.24 : 0.6, 14, 5, [chapter.metal[1], chapter.metal[0], chapter.wood[0]]);
    if (!open) {
      block(ctx, x + 0.31, y - 0.08, 0.105, 0.17, 7, 6, ['#fff4b6', chapter.metal[1], chapter.metal[0]]);
      label(ctx, px, py - 39, item.name, '靠近开启', item.color);
    }
  }

  function statue(ctx, choice, chapter, selected, time) {
    const { x, y, color } = choice;
    const [px, py] = xy(x, y);
    block(ctx, x - 0.64, y - 0.64, 1.28, 1.28, 0, 6, [chapter.stone[1], chapter.stone[3], chapter.stone[4]]);
    block(ctx, x - 0.42, y - 0.37, 0.84, 0.74, 6, 8, [chapter.stone[2], chapter.stone[0], chapter.stone[3]]);
    const stone = chapter.stone[1], shade = chapter.stone[4], light = chapter.stone[2];
    ctx.save();
    ctx.translate(Math.round(px), Math.round(py - 13));
    const rect = (x, y, w, h, fill) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); };
    rect(-9, -29, 18, 28, shade);
    rect(-11, -20, 22, 10, shade);
    rect(-8, -27, 16, 24, stone);
    rect(-6, -35, 12, 11, shade);
    rect(-4, -34, 8, 8, light);
    rect(-8, -24, 3, 19, light);
    if (choice.id === 'ward') {
      rect(-5, -24, 10, 12, shade); rect(-4, -23, 8, 8, light); rect(-2, -21, 4, 6, color);
    } else if (choice.id === 'ember') {
      rect(-2, -25, 4, 7, color); rect(-1, -27, 2, 8, '#ffeac0');
    } else {
      rect(-11, -26, 4, 10, color); rect(8, -29, 3, 13, color);
    }
    if (selected) {
      const lift = Math.round(Math.sin(time * 4) * 3);
      rect(-1, -42 + lift, 3, 3, color);
      rect(5, -39 - lift, 2, 2, light);
    }
    ctx.restore();
    if (selected !== false) label(ctx, px, py - 58, choice.name, selected ? '已赐福' : choice.hint, color);
  }

  function special(ctx, item, chapter, time) {
    if (item.type === 'chest') { chest(ctx, item, chapter); return; }
    const { x, y, color, open, name, type } = item;
    const [px, py] = xy(x, y);
    const shimmer = Math.sin(time * 4) * 2.2;
    if (item.choices) {
      for (const choice of item.choices) statue(ctx, choice, chapter, item.open ? item.choice === choice.id : null, time);
      if (!open) label(ctx, px, py + 21, name, item.hint, color);
      return;
    }
    if (item.wick && !item.wick.taken) {
      const [wx, wy] = xy(item.wick.x, item.wick.y);
      poly(ctx, [[wx, wy - 18], [wx + 6, wy - 10], [wx, wy - 3], [wx - 6, wy - 10]], color, chapter.stone[4]);
      label(ctx, wx, wy - 31, '灯芯', '', color);
    }
    if (type === 'beacon' || type === 'forge') {
      pillar(ctx, x, y, 2, chapter, type === 'beacon', type === 'beacon' && open);
      surface(ctx, x - 0.73, y - 0.73, 1.46, 1.46, 1, color + '60');
      if (type === 'forge') block(ctx, x - 0.39, y - 0.44, 0.8, 0.86, 12, 9, [color, chapter.metal[0], chapter.stone[4]]);
      if (!open) label(ctx, px, py - 58, name, item.wick?.taken ? '靠近重燃' : item.hint, color);
      return;
    }
    if (item.pads) {
      for (const [i, pad] of item.pads.entries()) {
        const [sx, sy] = xy(pad.x, pad.y);
        block(ctx, pad.x - 0.48, pad.y - 0.48, 0.96, 0.96, 0, 4,
          [pad.done ? '#61a58c' : chapter.stone[1], chapter.stone[3], chapter.stone[4]]);
        surface(ctx, pad.x - 0.31, pad.y - 0.31, 0.62, 0.62, 4, pad.done ? '#b8ffcc' : color + '99');
        if (!pad.done) label(ctx, sx, sy - 16 + shimmer, type === 'relay' ? String(i + 1) : '补给', '', color);
      }
      if (!open) label(ctx, px, py - 30, name, item.hint, color);
      return;
    }
    if (type === 'ambush' || type === 'survival') {
      surface(ctx, x - 1.1, y - 1.1, 2.2, 2.2, 0, open ? '#497b6390' : color + '55');
      if (type === 'survival') {
        block(ctx, x - 0.62, y - 0.58, 1.24, 1.16, 0, 12, [color, chapter.stone[3], chapter.stone[4]]);
        crystal(ctx, x, y, 12, 18 + shimmer, chapter);
      }
      if (!open && !item.room.timer) label(ctx, px, py - 47, name, item.hint, color);
      return;
    }
    block(ctx, x - 0.52, y - 0.48, 1.04, 0.96, 0, 8, [chapter.stone[1], chapter.stone[3], chapter.stone[4]]);
    if (open) return;
    if (type === 'shrine') crystal(ctx, x, y, 9, 21 + shimmer, chapter);
    else if (type === 'bargain') {
      pillar(ctx, x, y, 9, chapter, false, true);
      surface(ctx, x - 0.85, y - 0.78, 1.7, 1.56, 0, color + '50');
    } else {
      poly(ctx, [[px - 20, py - 13], [px - 7, py - 26], [px + 18, py - 24], [px + 16, py - 18], [px - 8, py - 19]], color, '#243644');
      poly(ctx, [[px - 10, py - 19], [px - 4, py - 18], [px - 8, py - 8], [px - 13, py - 9]], chapter.wood[1]);
    }
    label(ctx, px, py - 43, name, item.hint, color);
  }

  function exit(ctx, point, chapter, time) {
    const { x, y } = point;
    const [px, py] = xy(x, y);
    block(ctx, x - 0.76, y - 0.65, 1.52, 1.3, 0, 3, [chapter.stone[1], chapter.stone[3], chapter.stone[4]]);
    surface(ctx, x - 0.57, y - 0.48, 1.14, 0.96, 3, chapter.accent + '75');
    pillar(ctx, x - 0.54, y + 0.14, 2, chapter, false, true);
    pillar(ctx, x + 0.56, y - 0.14, 2, chapter, false, true);
    const shimmer = 3 + Math.sin(time * 4) * 2;
    for (let i = 0; i < 5; i++) {
      const sx = px - 14 + i * 7;
      const sy = py - 5 - (time * 16 + i * 6) % 28;
      ctx.fillStyle = i % 2 === 0 ? '#ffffdc' : chapter.accent;
      ctx.fillRect(sx, sy, 2, shimmer);
    }
    label(ctx, px, py - 54, '下层入口', '靠近或点击', chapter.accent);
  }

  function hazards(ctx, items) {
    for (const item of items) {
      const [x, y] = xy(item.x, item.y);
      if (item.type === 'line' || item.type === 'beamAfter') {
        const [tx, ty] = xy(item.to.x, item.to.y);
        const aimed = item.type === 'line';
        const dx = item.to.x - item.x, dy = item.to.y - item.y;
        const norm = Math.hypot(dx, dy) || 1;
        const ox = -dy / norm * item.r, oy = dx / norm * item.r;
        ctx.save();
        poly(ctx, [xy(item.x + ox, item.y + oy), xy(item.to.x + ox, item.to.y + oy),
          xy(item.to.x - ox, item.to.y - oy), xy(item.x - ox, item.y - oy)], item.color + (aimed ? '55' : 'b0'));
        ctx.strokeStyle = aimed ? item.color : '#fff5df';
        ctx.lineWidth = aimed ? 2 : 4;
        if (aimed) ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.restore();
        continue;
      }
      const strike = item.type === 'strike';
      const progress = strike ? 1 - item.remaining / item.max : 0;
      const color = item.color || (item.type === 'spore' ? '#80e1a0' : item.type === 'void' ? '#c09af5' : item.type === 'iceSpike' ? '#a1e7ff' : '#ffab66');
      ctx.beginPath();
      ctx.ellipse(x, y, TX * item.r, TY * item.r, 0, 0, Math.PI * 2);
      ctx.fillStyle = color + (item.active ? '75' : item.warning ? '44' : '25');
      ctx.fill();
      ctx.strokeStyle = color + (strike || item.active || item.warning ? 'ee' : '55');
      ctx.lineWidth = item.active ? 2 : 1;
      ctx.stroke();
      if (item.lob && strike) {
        const [fromX, fromY] = xy(item.lob.x, item.lob.y);
        const bx = Math.round(fromX + (x - fromX) * progress);
        const by = Math.round(fromY + (y - fromY) * progress - Math.sin(progress * Math.PI) * 32);
        ctx.fillStyle = color;
        ctx.fillRect(bx - 2, by - 3, 5, 5);
        ctx.fillStyle = '#fbf5d9';
        ctx.fillRect(bx, by - 3, 2, 2);
      }
      if (item.type === 'patch') {
        ctx.fillStyle = color + '7a';
        for (let n = -2; n <= 2; n++) ctx.fillRect(Math.round(x + n * 7), Math.round(y + Math.sin(n * 2) * 4), 3, 2);
      }
      if (strike && progress > 0) {
        ctx.beginPath();
        ctx.ellipse(x, y, TX * item.r * progress, TY * item.r * progress, 0, 0, Math.PI * 2);
        ctx.fillStyle = color + '70';
        ctx.fill();
      }
    }
  }

  function minimap(canvas, map, player, active, exitPoint, enemies) {
    const ctx = canvas.getContext('2d');
    const [x0, y0, x1, y1] = map.bounds;
    const scale = Math.min((canvas.width - 20) / (x1 - x0 + 1), (canvas.height - 14) / (y1 - y0 + 1));
    const originX = (canvas.width - (x0 + x1) * scale) / 2;
    const originY = (canvas.height - (y0 + y1) * scale) / 2;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const t of map.tiles.values()) {
      ctx.fillStyle = t.room ? t.room.cleared ? '#497b63' : t.room === active ? '#b17856' : '#607977' : t.kind.startsWith('bridge') ? '#aa895a' : '#49615e';
      ctx.fillRect(originX + (t.x - 0.5) * scale, originY + (t.y - 0.5) * scale, scale + 0.2, scale + 0.2);
    }
    function marker(x, y, radius, color) {
      const px = originX + x * scale, py = originY + y * scale;
      poly(ctx, [[px, py - radius], [px + radius, py], [px, py + radius], [px - radius, py]], color, '#0e1e24');
    }
    for (const room of map.rooms) if (room.type !== 'special') marker(room.cx, room.cy, 5, room.cleared ? '#a5e9ae' : room.type === 'boss' || room.type === 'exit' ? '#df97b2' : '#f8c77e');
    for (const event of map.caches) marker(event.x, event.y, event.open ? 2.5 : 4, event.open ? '#719882' : event.color);
    if (exitPoint) marker(exitPoint.x, exitPoint.y, 5, '#a5e9ae');
    for (const enemy of enemies) {
      if (enemy.spawn <= 0) marker(enemy.x, enemy.y, enemy.elite ? 2.7 : 1.7, '#ff967c');
    }
    marker(player.x, player.y, 4, '#fffdec');
  }

  window.VaultArt = { bake, terrain, water, prop, gate, signal, special, exit, hazards, minimap };
})();

