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

  function prism(ctx, x, y, z, h, chapter) {
    const [px, py] = xy(x, y, z);
    const left = [px - h * 0.23, py - h * 0.28], right = [px + h * 0.19, py - h * 0.48];
    const tip = [px + h * 0.09, py - h], foot = [px, py];
    poly(ctx, [tip, left, foot], chapter.accent + 'a5');
    poly(ctx, [tip, right, foot], chapter.stone[3]);
    poly(ctx, [tip, [px + 0.5, py - h * 0.28], left], '#fff1fe68');
  }

  function landmark(ctx, x, y, z, chapter, tall) {
    const [base, top, ivory, edge, dark] = chapter.stone;
    shadow(ctx, x, y, z, 0.83);
    if (chapter.id === 'moss') {
      block(ctx, x - 0.52, y - 0.54, 1.04, 1.08, z, 10, [top, edge, dark]);
      block(ctx, x - 0.33, y - 0.36, 0.66, 0.72, z + 10, tall ? 29 : 13, [ivory, top, edge]);
      block(ctx, x - 0.48, y - 0.28, 0.9, 0.68, z + (tall ? 39 : 23), 4, [chapter.plant[1], chapter.plant[0], edge]);
    } else if (chapter.id === 'forge') {
      const h = tall ? 41 : 24;
      block(ctx, x - 0.53, y - 0.51, 1.06, 1.02, z, 9, [chapter.metal[0], edge, dark]);
      block(ctx, x - 0.36, y - 0.37, 0.72, 0.74, z + 9, h - 9, [base, edge, dark]);
      block(ctx, x - 0.48, y - 0.45, 0.96, 0.9, z + h - 3, 5, [chapter.metal[1], chapter.metal[0], dark]);
      for (let i = -1; i <= 1; i++) block(ctx, x + 0.37, y + i * 0.19 - 0.04, 0.045, 0.08, z + 12, Math.min(15, h - 13), ['#ffcb8e', '#e98956', edge]);
    } else if (chapter.id === 'rime') {
      block(ctx, x - 0.61, y - 0.57, 1.22, 1.14, z, 8, ['#c8e1df', edge, dark]);
      prism(ctx, x - 0.13, y - 0.16, z + 7, tall ? 49 : 29, chapter);
      prism(ctx, x + 0.38, y + 0.26, z + 6, tall ? 23 : 17, chapter);
    } else {
      const h = tall ? 39 : 23;
      block(ctx, x - 0.48, y - 0.48, 0.96, 0.96, z, 8, [base, edge, dark]);
      block(ctx, x - 0.19, y - 0.19, 0.38, 0.38, z + 8, h - 8, [top, edge, dark]);
      prism(ctx, x, y, z + h - 4, tall ? 30 : 24, chapter);
    }
  }

  function prop(ctx, p, chapter) {
    const { x, y, kind, z = 0 } = p;
    const { stone, wood } = chapter;
    if (kind === 'cover') {
      shadow(ctx, x, y, z, 0.6);
      block(ctx, x - 0.42, y - 0.42, 0.84, 0.84, z, 13, [stone[1], stone[3], stone[4]]);
      if (chapter.id === 'forge') {
        block(ctx, x - 0.43, y - 0.10, 0.86, 0.20, z + 13, 4, [chapter.metal[1], chapter.metal[0], stone[3]]);
      } else if (chapter.id === 'rime') {
        block(ctx, x - 0.41, y - 0.37, 0.80, 0.75, z + 13, 4, ['#bddee4', stone[1], stone[0]]);
      } else if (chapter.id === 'dusk') {
        prism(ctx, x - 0.1, y, z + 13, 13, chapter);
      } else {
        block(ctx, x - 0.42, y - 0.36, 0.73, 0.56, z + 13, 3, [chapter.plant[1], chapter.plant[0], stone[3]]);
      }
    } else if (kind === 'landmark') {
      landmark(ctx, x, y, z, chapter, p.tall);
    } else if (kind === 'prismRock') {
      prism(ctx, x, y, z, 26, chapter);
      prism(ctx, x + 0.32, y + 0.18, z, 15, chapter);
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
      const colors = chapter.id === 'moss' ? [wood[2], wood[1], wood[0]] :
        chapter.id === 'forge' ? [chapter.metal[0], stone[3], stone[4]] :
        [chapter.accent + '9a', stone[1], stone[3]];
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

  function roadFace(ctx, t, chapter, z) {
    const { x, y, road } = t;
    const { axis, style, lane, edge } = road;
    const alongX = axis === 'x';
    const { stone, ground, metal, wood } = chapter;
    function strip(a, b, length, width, paint) {
      surface(ctx, x + (alongX ? a : b), y + (alongX ? b : a), alongX ? length : width,
        alongX ? width : length, z, paint);
    }
    if (style === 'planks') {
      strip(-0.5, -0.5, 1, 1, wood[0]);
      for (let step = 0; step < 4; step++) {
        const a = -0.49 + step * 0.25;
        strip(a, -0.49, 0.226, 0.98, wood[noise(x, y, step + 7) > 0.43 ? 2 : 1]);
        strip(a + 0.015, -0.39, 0.024, 0.79, '#f5dab032');
      }
      if (edge) strip(-0.5, lane < 0 ? -0.47 : 0.38, 1, 0.095, wood[0]);
    } else if (style === 'causeway') {
      strip(-0.5, -0.5, 1, 1, stone[3]);
      strip(-0.47, -0.47, 0.94, 0.94, lane === 0 ? stone[1] : ground[1]);
      if (lane === 0) strip(-0.12, -0.28, 0.24, 0.56, stone[2] + '72');
      else strip(-0.38, -0.31, 0.33, 0.13, chapter.plant[1]);
    } else if (chapter.id === 'forge') {
      strip(-0.5, -0.5, 1, 1, stone[4]);
      strip(-0.47, -0.47, 0.94, 0.94, style === 'tracks' ? stone[3] : stone[0]);
      if (style === 'grate') {
        for (let i = 0; i < 5; i++) strip(-0.43 + i * 0.19, -0.39, 0.082, 0.78, i % 2 ? '#cc724d' : '#703f43');
      } else if (style === 'tracks' && lane === 0) {
        strip(-0.43, -0.42, 0.14, 0.84, metal[0]);
        strip(0.19, -0.42, 0.14, 0.84, metal[0]);
        strip(-0.5, -0.32, 1, 0.075, metal[1]);
        strip(-0.5, 0.27, 1, 0.075, metal[1]);
      } else {
        strip(-0.3, -0.34, 0.07, 0.07, metal[1]);
        strip(0.3, 0.30, 0.07, 0.07, metal[1]);
      }
      if (edge) strip(-0.49, lane < 0 ? -0.47 : 0.38, 0.98, 0.082, '#ffae64');
    } else if (chapter.id === 'rime') {
      strip(-0.5, -0.5, 1, 1, stone[4]);
      strip(-0.48, -0.48, 0.96, 0.96, style === 'rimeway' ? '#9bbece' : '#6ca5bc');
      strip(-0.44, -0.42, 0.84, 0.05, '#daf5ed');
      strip(-0.44, -0.34, style === 'truss' ? 0.18 : 0.55, 0.12, '#dbfffa58');
      if (style === 'truss') strip(-0.12, -0.42, 0.21, 0.84, stone[3]);
      if (edge) strip(-0.48, lane < 0 ? -0.47 : 0.37, 0.96, 0.09, '#d6f3e9');
    } else {
      strip(-0.5, -0.5, 1, 1, '#332b46');
      strip(-0.47, -0.47, 0.94, 0.94, style === 'prism' ? '#664e7c' : '#524563');
      if (lane === 0) {
        strip(-0.49, -0.018, 0.98, 0.037, '#b5a5de');
        strip(-0.12, -0.12, 0.24, 0.24, '#edcfeb');
        strip(-0.064, -0.066, 0.13, 0.13, '#6a527f');
      } else {
        strip(-0.45, -0.35, 0.88, 0.035, '#866c99');
        strip(-0.3, 0.22, 0.25, 0.04, '#c390b6');
      }
    }
  }

  function arenaFace(ctx, t, chapter, z) {
    const { x, y, room } = t;
    const { stone, ground, metal } = chapter;
    const ax = Math.abs(x - room.cx), ay = Math.abs(y - room.cy);
    const boundary = ax === Math.floor(room.rx) - 1 || ay === Math.floor(room.ry) - 1;
    const r = noise(x, y);
    const field = room.style % 2 === 0;
    if (chapter.id === 'moss') {
      if (boundary || r > 0.87) {
        surface(ctx, x - 0.46, y - 0.46, 0.92, 0.27, z, ground[1]);
        surface(ctx, x - 0.46, y - 0.19, 0.17, 0.37, z, ground[2]);
      }
      if (field && ax + ay === 3) surface(ctx, x - 0.17, y - 0.17, 0.34, 0.34, z, metal[1] + '7f');
    } else if (chapter.id === 'forge') {
      const seam = field ? ax % 4 === 0 : ay % 4 === 0;
      if (boundary || seam) {
        surface(ctx, x - 0.46, y - 0.46, 0.92, 0.92, z, stone[3]);
        for (let j = -1; j <= 1; j++) surface(ctx, x - 0.36, y + j * 0.23 - 0.055, 0.72, 0.11, z, boundary ? metal[0] : '#a5523e');
        surface(ctx, x - 0.43, y - 0.45, 0.10, 0.10, z, metal[1]);
      } else if (r > 0.74) surface(ctx, x - 0.4, y - 0.4, 0.8, 0.10, z, '#e5a57554');
    } else if (chapter.id === 'rime') {
      if (boundary || (ax + 2 * ay + room.style) % 7 < 2) {
        poly(ctx, [xy(x - 0.44, y - 0.43, z), xy(x + 0.33, y - 0.46, z), xy(x + 0.44, y + 0.22, z),
          xy(x + 0.13, y + 0.42, z), xy(x - 0.45, y + 0.18, z)], boundary ? '#acc7ce' : '#aabec490');
        surface(ctx, x - 0.4, y - 0.42, 0.65, 0.031, z, '#e5fff4');
      }
    } else {
      const step = ax + ay;
      if (boundary || step === (field ? 3 : 5) || (ax === ay && ax === 2)) {
        surface(ctx, x - 0.43, y - 0.43, 0.86, 0.86, z, '#42334e');
        surface(ctx, x - 0.35, y - 0.35, 0.7, 0.7, z, '#8a6d9b', '#be97c080');
        surface(ctx, x - 0.105, y - 0.105, 0.21, 0.21, z, '#e4b0df');
      }
    }
  }

  function drawTile(ctx, t, map) {
    const { x, y, room, kind, z = 0 } = t;
    const { stone, ground, wood } = map.chapter;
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
    if (t.road) {
      roadFace(ctx, t, map.chapter, z);
    } else {
      if (!trail) {
        surface(ctx, x - 0.48, y - 0.48, 0.96, 0.96, z, top, '#16242a4d');
        surface(ctx, x - 0.44, y - 0.45, 0.83, 0.034, z, '#fff2cf32');
      }
      if (room) arenaFace(ctx, t, map.chapter, z);
      else if (kind === 'start' && r < 0.22) surface(ctx, x - 0.37, y - 0.38, 0.51, 0.6, z, ground[1]);
      for (let i = 0; i < 3; i++) {
        const px = x - 0.41 + noise(x, y, i * 2 + 10) * 0.74;
        const py = y - 0.41 + noise(x, y, i * 2 + 11) * 0.74;
        surface(ctx, px, py, 0.065 + noise(y, x, i + 17) * 0.13, 0.048, z, i === 0 ? '#eff6d928' : '#16282726');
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
    const { id } = map.chapter;
    const row = id === 'rime' ? 33 : 24, col = id === 'forge' ? 48 : 61;
    for (let y = Math.floor(top / row); y <= bottom / row; y++) {
      for (let x = Math.floor(left / col) - 1; x <= right / col; x++) {
        const n = noise(x, y, 10);
        let px = Math.floor(x * col + n * 42 + Math.sin(time * 0.6 + n * 14) * 7);
        let py = Math.floor(y * row + noise(x, y, 11) * 16);
        if (id === 'moss') {
          ctx.fillStyle = colors[3] + (n > 0.56 ? '52' : '25');
          ctx.fillRect(px, py, 9 + Math.floor(n * 28), 1);
          if (n > 0.7) ctx.fillRect(px - 6, py + 4, 7, 2);
        } else if (id === 'forge') {
          ctx.fillStyle = '#e877524f';
          ctx.fillRect(px, py, 17 + Math.floor(n * 29), 3);
          ctx.fillStyle = '#ffa065aa';
          if (n > 0.55) ctx.fillRect(px + 3, py, 14, 1);
          if (n > 0.85) ctx.fillRect(px + 4, py - Math.round((time * 8 + n * 20) % 23), 2, 3);
        } else if (id === 'rime') {
          px += Math.round(Math.sin(time * 1.4 + y) * 15);
          py += Math.round(time * 8 + n * 11) % 19;
          ctx.fillStyle = n > 0.74 ? '#e1f4ea84' : '#b0d4ed36';
          ctx.fillRect(px, py, n > 0.72 ? 2 : 1, n > 0.72 ? 2 : 1);
          if (n > 0.86) ctx.fillRect(px - 19, py - 7, 12, 1);
        } else {
          const pulse = Math.sin(time * 1.3 + n * 23);
          ctx.fillStyle = pulse > 0.35 ? '#efd0f49c' : '#a88cdd52';
          ctx.fillRect(px, py, n > 0.7 ? 2 : 1, 2);
          if (n > 0.82) ctx.fillRect(px - 2, py + 1, 6, 1);
        }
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
    const { stone, metal, wood } = chapter;
    const target = blocked ? 1 : 0;
    door.closure = (door.closure ?? target) + (target - (door.closure ?? target)) * 0.28;
    const closed = door.closure;
    const color = blocked ? chapter.accent : door.room.cleared ? '#a9d4a1' : chapter.metal[1];
    const point = (u, h, v = 0) => xy(door.x + (alongX ? u : v), door.y + (alongX ? v : u), h);
    const box = (u, v, width, depth, base, height, colors) => {
      block(ctx, door.x + (alongX ? u : v), door.y + (alongX ? v : u),
        alongX ? width : depth, alongX ? depth : width, base, height, colors);
    };
    box(-1.6, -0.17, 3.2, 0.34, 0, 3, [stone[2], stone[3], stone[4]]);
    if (chapter.id === 'moss') {
      for (const side of [-1, 1]) {
        const u = side * 1.54 - 0.12;
        box(u, -0.25, 0.32, 0.51, 0, 29, [stone[1], stone[3], stone[4]]);
        box(u - 0.06, -0.32, 0.44, 0.63, 27, 6, [chapter.plant[1], wood[1], stone[3]]);
      }
      if (closed > 0.015) {
        const floor = (1 - closed) * 25;
        for (let i = 0; i < 8; i++) {
          const u = -1.36 + i * 0.34;
          box(u, -0.10, 0.25, 0.23, floor, 24 * closed, [wood[2], wood[1], wood[0]]);
        }
        box(-1.42, -0.16, 2.84, 0.36, floor + 16 * closed, 4, [metal[0], wood[1], stone[3]]);
      }
    } else if (chapter.id === 'forge') {
      box(-1.91, -0.25, 0.45, 0.55, 0, 24, [metal[0], stone[3], stone[4]]);
      box(1.46, -0.25, 0.45, 0.55, 0, 24, [metal[0], stone[3], stone[4]]);
      for (const side of [-1, 1]) {
        const u = side < 0 ? -1.47 - (1 - closed) * 1.23 : (1 - closed) * 1.23;
        if (closed <= 0.015) continue;
        box(u, -0.18, 1.45 * closed, 0.42, 3, 22, [metal[0], stone[0], stone[4]]);
        for (let i = 0; i < 3; i++) {
          const j = u + i * 0.41 * closed;
          box(j, -0.23, 0.22 * closed, 0.52, 6, 4, ['#ffd08d', '#d38250', stone[3]]);
        }
      }
      box(-1.95, -0.24, 3.9, 0.47, 26, 5, [metal[1], metal[0], stone[4]]);
    } else if (chapter.id === 'rime') {
      for (const u of [-1.55, 1.55]) {
        prism(ctx, door.x + (alongX ? u : 0), door.y + (alongX ? 0 : u), 2, 30, chapter);
      }
      if (closed > 0.015) for (let i = -3; i <= 3; i++) {
        const u = i * 0.4;
        const height = (25 + (3 - Math.abs(i)) * 3 + (i % 2) * 2) * closed;
        const tip = point(u + 0.045, height);
        poly(ctx, [point(u - 0.24, 3), tip, point(u + 0.04, 5)], '#ddf5f0d7');
        poly(ctx, [tip, point(u + 0.24, 3), point(u + 0.04, 5)], '#68adcadb');
      }
    } else {
      for (const side of [-1, 1]) {
        const u = side * 1.53;
        box(u - 0.15, -0.22, 0.31, 0.44, 0, 22, [stone[1], stone[3], stone[4]]);
        prism(ctx, door.x + (alongX ? u : 0), door.y + (alongX ? 0 : u), 22, 16, chapter);
      }
      if (closed > 0.015) {
        poly(ctx, [point(-1.4, 3), point(1.4, 3), point(1.4, 29 * closed), point(-1.4, 29 * closed)], '#b493ed58');
        for (let i = -2; i <= 2; i++) {
          const u = i * 0.52, h = (16 + Math.sin(time * 4 + i * 0.9) * 3) * closed;
          poly(ctx, [point(u, h - 8 * closed), point(u + 0.17, h), point(u, h + 8 * closed), point(u - 0.17, h)],
            '#e9c3f1', '#7e6996');
        }
      }
    }
    const end = door.room.type === 'exit' || door.room.type === 'boss';
    const detail = door.room.cleared ? '' : end ? blocked ? '清理前一间' : '已开放' :
      blocked ? '战斗中' : door.room.type === 'special' ? '可选挑战' : '';
    if (!door.room.cleared || end) label(ctx, px, py - 53, door.room.name, detail, color);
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

