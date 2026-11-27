(() => {
  'use strict';

  const figures = {
    player: ['#82b5a5', '#456c70', '#e7aa77', 'scout'],
    slime: ['#a6bc60', '#516a46', '#fff29a', 'blob'],
    wraith: ['#aaa6cf', '#555177', '#e5fdfa', 'veil'],
    archer: ['#c1a279', '#666154', '#ffe19b', 'scout'],
    brute: ['#ca846c', '#70464e', '#ffd48d', 'guard'],
    spider: ['#ac8cbc', '#584368', '#fff0ac', 'crawler'],
    bomber: ['#db9a68', '#8a5051', '#ffdb93', 'blob'],
    summoner: ['#ba90ce', '#5e486c', '#f6e6ff', 'veil'],
    charger: ['#dda67c', '#79534a', '#ffcf81', 'guard'],
    broodmother: ['#a3c87a', '#476e60', '#f5ffbc', 'crawler'],
    colossus: ['#a9d4df', '#496c89', '#f3fcff', 'guard'],
    herald: ['#c39fdd', '#644c82', '#ffe1fe', 'veil'],
    cinder: ['#f1a375', '#9a584b', '#fff5bc', 'guard'],
    sporeling: ['#b5c87d', '#5b7d61', '#fff2a6', 'blob'],
    iceguard: ['#a9ceda', '#57778e', '#e2ffff', 'guard'],
    riftling: ['#ce9ddd', '#705080', '#ffe6fc', 'veil'],
    forge: ['#e7a473', '#824d45', '#ffe3a3', 'guard'],
    eye: ['#d195cd', '#67476e', '#fff4e9', 'eye'],
    stalker: ['#aa85c2', '#554166', '#e7c3fa', 'scout'],
    sentry: ['#9eb7ae', '#51666a', '#fbdd8d', 'guard'],
    wisp: ['#9adddd', '#42788d', '#e5fffa', 'eye'],
    shaman: ['#aac88b', '#596f63', '#ecffd7', 'veil'],
    boss: ['#c29985', '#774e59', '#ffd992', 'guard']
  };

  function polygon(ctx, points, color) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function cube(ctx, x, y, w, h, d, top, front, side) {
    polygon(ctx, [[x, y], [x + d, y - d * 0.52], [x + w + d, y - d * 0.52], [x + w, y]], top);
    polygon(ctx, [[x + w, y], [x + w + d, y - d * 0.52], [x + w + d, y + h - d * 0.52], [x + w, y + h]], side);
    ctx.fillStyle = front;
    ctx.fillRect(x, y, w, h);
  }

  function draw(ctx, name, x, y, scale, flip, alpha, scaleX, scaleY, rotation) {
    const [light, base, glow, kind] = figures[name];
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.scale((flip ? -1 : 1) * scaleX * scale / 2, scaleY * scale / 2);
    ctx.rotate(rotation);
    const dark = '#243843';
    if (kind === 'blob' || kind === 'eye') {
      const lifted = kind === 'eye' ? 13 : 0;
      cube(ctx, -13, -23 - lifted, 21, 20, 8, light, base, dark);
      cube(ctx, -11, -20 - lifted, 16, 11, 2, light, base, base);
      if (kind === 'eye') {
        ctx.fillStyle = glow;
        ctx.fillRect(-9, -18 - lifted, 13, 7);
        ctx.fillStyle = dark;
        ctx.fillRect(-4, -18 - lifted, 4, 7);
      } else {
        ctx.fillStyle = glow;
        ctx.fillRect(-9, -17, 4, 5);
        ctx.fillRect(0, -17, 4, 5);
      }
    } else if (kind === 'crawler') {
      for (let i = 0; i < 3; i++) {
        cube(ctx, -23 + i * 2, -14 - i * 4, 8, 3, 3, light, base, dark);
        cube(ctx, -23 + i * 2, -13 - i * 4, 3, 9, 2, light, base, dark);
        cube(ctx, 12 - i * 2, -14 - i * 4, 8, 3, 3, light, base, dark);
        cube(ctx, 17 - i * 2, -13 - i * 4, 3, 9, 2, light, base, dark);
      }
      cube(ctx, -15, -23, 22, 14, 10, light, base, dark);
      cube(ctx, -10, -15, 15, 11, 4, light, base, dark);
      ctx.fillStyle = glow;
      for (let i = 0; i < 3; i++) ctx.fillRect(-8 + i * 5, -12, 2, 3);
    } else if (kind === 'veil') {
      cube(ctx, -10, -28, 17, 18, 6, light, base, dark);
      cube(ctx, -6, -13, 10, 7, 4, light, base, dark);
      cube(ctx, -11, -40, 17, 15, 7, light, base, dark);
      ctx.fillStyle = dark;
      ctx.fillRect(-8, -36, 12, 8);
      ctx.fillStyle = glow;
      ctx.fillRect(-7, -33, 3, 3);
      ctx.fillRect(-1, -33, 3, 3);
    } else {
      const guard = kind === 'guard';
      const width = guard ? 23 : 17;
      const left = -width / 2 - 3;
      if (name !== 'player') {
        cube(ctx, left + 2, -13, 7, 11, 4, light, dark, '#192831');
        cube(ctx, left + width - 7, -12, 7, 11, 4, light, dark, '#192831');
      }
      cube(ctx, left - 5, -27, 7, 14, 4, light, base, dark);
      cube(ctx, left, -27, width, 19, 6, light, base, dark);
      cube(ctx, left + width - 1, -25, 6, 13, 4, light, base, dark);
      ctx.fillStyle = dark;
      ctx.fillRect(left + 1, -14, width - 1, 3);
      ctx.fillStyle = glow;
      ctx.fillRect(left + width / 2 - 2, -20, 4, 5);
      cube(ctx, left + (guard ? 3 : 1), -42, 16, 16, 7, light, base, dark);
      ctx.fillStyle = dark;
      ctx.fillRect(left + 3, -38, 12, 8);
      ctx.fillStyle = glow;
      ctx.fillRect(left + 5, -35, 3, 2);
      ctx.fillRect(left + 11, -35, 3, 2);
    }
    ctx.restore();
  }

  window.VaultActors = { draw };
})();

