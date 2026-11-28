(() => {
  'use strict';

  const palettes = {
    hero: ['#25353a', '#37474a', '#5d7765', '#8c9b79', '#c5a981', '#e5cf9b', '#93e1c6', '#c56d50', '#8c4847'],
    slime: ['#274039', '#405940', '#709759', '#9dba70', '#b5cf7c', '#e0d78f', '#ebf1a0', '#b29d5e', '#695040'],
    sporeling: ['#3e4536', '#645a44', '#839965', '#adad6e', '#c08b54', '#ddbe7d', '#f5d88c', '#d4a262', '#806448'],
    bomber: ['#483640', '#65424b', '#a36153', '#c88b5e', '#aa7658', '#e7b67d', '#ffe496', '#f7a360', '#905547'],
    wraith: ['#37344c', '#49445e', '#77708e', '#a39cb7', '#807298', '#c0b5cc', '#e4eaff', '#8f85bd', '#584764'],
    summoner: ['#3d3249', '#57415c', '#8d6388', '#b98eaa', '#95728e', '#d9afbd', '#f1caf6', '#b58cbb', '#6d5076'],
    cinder: ['#513746', '#75454d', '#ae6353', '#d59060', '#b77a62', '#ebb88a', '#ffdf89', '#f2ad70', '#9f5356'],
    riftling: ['#3d3553', '#594871', '#8070a9', '#a994c6', '#a587b2', '#cba0ce', '#efd8ff', '#b390d3', '#605888'],
    wisp: ['#2e4258', '#445a6d', '#658897', '#98b4b7', '#83a7b5', '#b7d7c6', '#e7fff0', '#aeebdf', '#527089'],
    spider: ['#4d3d46', '#674c50', '#896161', '#ad8474', '#c08e6e', '#deb387', '#eec887', '#bd906d', '#75535c'],
    stalker: ['#2e3c47', '#3c5059', '#607b81', '#80a39a', '#90a99e', '#bdd3b3', '#dfecd0', '#81b2a7', '#536677'],
    archer: ['#313f3a', '#42564b', '#64806a', '#8c9a6e', '#ad8d63', '#d7ba86', '#e6d19a', '#ac8059', '#634f46'],
    brute: ['#3d373c', '#595051', '#82736b', '#a08e7c', '#9d7558', '#c9ae88', '#e9bb87', '#b58562', '#6b4a45'],
    charger: ['#49363d', '#67444c', '#966253', '#bb875f', '#b98460', '#e1a775', '#f7d68d', '#d18b61', '#83524c'],
    iceguard: ['#314555', '#46606c', '#648794', '#8caab1', '#a7bcb3', '#c3d9c3', '#e2f3d8', '#8ec3be', '#587e89'],
    sentry: ['#413d45', '#61555c', '#897461', '#ae946d', '#b48b66', '#d7b684', '#f1d493', '#c4996d', '#65525b'],
    shaman: ['#364139', '#4f5d4b', '#788a5c', '#9eac71', '#b5a677', '#d6c691', '#ecf4ad', '#9cc88a', '#627763']
  };

  const glyphs = 'odslhbegv';
  const rows = text => text.trim().split('\n').map(row => row.trim());
  function stamp(bitmap, palette) {
    const cells = rows(bitmap);
    const texture = document.createElement('canvas');
    texture.width = Math.max(...cells.map(line => line.length));
    texture.height = cells.length;
    const context = texture.getContext('2d');
    cells.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = palette[glyphs.indexOf(row[x])];
        if (!color) continue;
        context.fillStyle = color;
        context.fillRect(x, y, 1, 1);
      }
    });
    return { texture, width: texture.width, height: texture.height };
  }

  const heroSide = `
......ooooo......
....oohhhhoo.....
...ohhbbbhhho....
..ohhbbhhhhhho...
..ohhbbhhoooho...
..ohhhhoosdooo...
..ohhhodsseedo...
...ohhodddsooo...
...ohhhodddo.....
....ooghggho.....
...oggvgggoo.....
..ogvssslldo.....
..ovosllssldo....
...odsllsddddoo..
..odsslldohhhdo..
..odddssdohodo...
...odhhhdodoo....
...odssdddo......
....oddsoo.......
.....oooo........`;
  const heroFront = `
.....oooooooo....
....ohhbbbbhho...
...ohbbhhhhhbho..
..ohbbhhhhhbhho..
..ohhhooooohhho..
..ohhoddddohhho..
..ohodedsedohho..
...ohoddddohoo...
...ohhoo ooho....
....ogggggggo....
...ogvgghgvggo...
..odsslslslsddo..
..odssllllssddo..
.odsdslsslsdsddo.
.odddssllssdddoo.
..ooodhhdhoo.....
....odssdddo.....
....odddddo......
.....ooooo.......`;
  const heroBack = `
.....oooooooo....
....ohhbbbbhho...
...ohbbhhhhhbho..
..ohbbhhhhhhbho..
..ohbhhhhbbhhho..
..ohbhhhbbhhhho..
..ohhhhhhbbhhho..
...ohhhhhhbhho...
...ohhhhhhhoo....
....oggggggo.....
...ogvgvgvggo....
..odsslvlslsdo...
..odsslvsslsdo...
.oddslllssldddo..
.odddssslsddddo..
..ooodhhdhoo.....
....odssdddo.....
....odddddo......
.....ooooo.......`;
  const heroes = {
    side: stamp(heroSide, palettes.hero),
    front: stamp(heroFront, palettes.hero),
    back: stamp(heroBack, palettes.hero)
  };

  const gel = `
......ooooo......
....oosllsoo.....
...ossllhllsoo...
..oslhlllsllsso..
..osllslllslsdo..
.osssllsslslsddo.
.oslssooossslddo.
.oslssedoosssddo.
.ossssooodssdddo.
.odssssssddsdddo.
..oddsssdddsddo..
...odddddddddo...
....ooooooooo....`;
  const spirit = `
......ooooo......
....ooslssoo.....
...ossllllssoo...
..osllhlhllssso..
..osllhlslslsso..
..ossllooossldo..
.osslloddeollso..
.ossldodoeolsdo..
..ossdddooslddo..
..oddsssssdddso..
...odssddsddso...
...odsdddsddo....
...oddo.dsdoo....
...oo.oooddo.....
.......oo........`;
  const crawler = `
.....ooooo.......
....osllssoo.....
...oslhlllsoo....
...osslsldsdo....
..osslldsoooo....
..odssdooosloo...
...odsdoosleeoo..
...oooddoddhdoo..
......oooodooo...
........ooo......`;
  const guard = `
......ooooo......
....ooslssoo.....
...oslhhllssoo...
...osllsllldso...
...osssododsso...
...ossodeeddoo...
....osdoddsoo....
...oosddddooo....
..osslshslsdso...
.osssllsslsddso..
.osdslshdlssddo..
.oddsslsslsddoo..
..oodsldsdssdo...
...odddssddo.....
....oddssdo......
....odddddo......
.....ooooo.......`;
  const hulls = { slime: gel, bomber: gel, sporeling: gel, wraith: spirit, cinder: spirit, riftling: spirit,
    summoner: spirit, wisp: spirit, spider: crawler, stalker: crawler, archer: guard, brute: guard,
    charger: guard, iceguard: guard, sentry: guard, shaman: guard };
  const enemies = Object.fromEntries(Object.entries(hulls).map(([name, bitmap]) => [
    name, stamp(bitmap, palettes[name])
  ]));

  const bossArmor = `
.........ooooooo.........
.......oohhhhhhoo........
......ohhhbbhbhhoo.......
.....ohhbbbhhhhhoo.......
.....ohhbbhhddhoho.......
.....ohhhoooeeooho.......
.....ohhoododdoho........
......ohhdddddooo........
...ooooohhhhoooooooo.....
..oossloohhhooslssoo.....
.oosllhsoosssoslhlsso....
.osllhlshhhllsshllsdo....
.osllsllhhhhllssllsdo....
.oslsddshhhlslsdssdso....
.ossdddsoosslsdddsdoo....
..ossdossddossdsddoo.....
..ooodossllodssdooo......
...oodddssldsddoo........
.....odddsssdddo.........
.....oddddddddoo.........
......oooooooo...........`;
  const bossEye = `
.........ooooo...........
.......oossssoo..........
.....oossllllssoo........
....ossllhhbhlssso.......
...osllhbbbbhhllsdo......
..osllhbboobbhlssddo.....
..osllhboeedbhlssddo.....
..osllhboeodbhlsdddo.....
..osllhbooodbhlssddo.....
...osllhbhbbhlsdddo......
....oslllhlssddoo........
.....oodssdddoo..........
.......oooooo............`;
  const bossBrood = `
......oooooooooo.........
....oohhhhhhhlhhooo......
...ohbblbhhhshhhsso......
..osbboobhhhoohhsdoo.....
..oslhoeohhhoeohlsdoo....
..oslloooooooohlssddoo...
..osslllslllsssssoosloo..
..osssslllsssssdoooseloo.
...osssllssssddoooseldso.
....oddddddddddooooodooo.
.....oooooooooo...oooo...`;
  const bossSpecs = {
    warden: [bossArmor, palettes.brute], colossus: [bossArmor, palettes.iceguard],
    forge: [bossArmor, palettes.charger], herald: [bossEye, palettes.riftling],
    eye: [bossEye, palettes.summoner], broodmother: [bossBrood, palettes.sporeling]
  };
  const bosses = Object.fromEntries(Object.entries(bossSpecs).map(([name, [bitmap, palette]]) => [name, stamp(bitmap, palette)]));

  function use(ctx, image, bottom = 0, dx = 0) {
    ctx.drawImage(image.texture, Math.round(dx - image.width / 2), Math.round(bottom - image.height));
  }
  function pixel(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function line(ctx, ax, ay, bx, by, color, size = 1) {
    let x = Math.round(ax), y = Math.round(ay);
    const endX = Math.round(bx), endY = Math.round(by);
    const dx = Math.abs(endX - x), dy = -Math.abs(endY - y);
    const sx = x < endX ? 1 : -1, sy = y < endY ? 1 : -1;
    let error = dx + dy;
    for (;;) {
      pixel(ctx, x, y, size, size, color);
      if (x === endX && y === endY) break;
      const e = error * 2;
      if (e >= dy) { error += dy; x += sx; }
      if (e <= dx) { error += dx; y += sy; }
    }
  }

  function foot(ctx, x, y, front) {
    pixel(ctx, x - 1, y - 2, 4, 3, '#273a3e');
    pixel(ctx, x - 1, y - 1, 3, 1, front ? '#ad8f6b' : '#6d6855');
  }

  function player(ctx, x, y, pose) {
    const unit = 2.05;
    const aimX = Math.cos(pose.angle), aimY = Math.sin(pose.angle);
    const face = aimX < -0.22 ? -1 : 1;
    const profile = Math.abs(aimX) > 0.48 ? 'side' : aimY < 0 ? 'back' : 'front';
    const move = Math.round(pose.step * 2);
    const heel = Math.round(Math.cos(pose.phase) * pose.pace * 2);
    const dash = Math.round(pose.dash * 3);
    const bob = Math.round(Math.abs(move) * -0.5);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(unit * face, unit);
    ctx.globalAlpha *= pose.alpha;
    ctx.imageSmoothingEnabled = false;
    foot(ctx, -4 - move - dash, -Math.max(0, heel), false);
    foot(ctx, 1 + move - dash, -Math.max(0, -heel), true);
    const scarf = 4 + Math.round(pose.pace * 3) + dash;
    const flutter = Math.round(Math.sin(pose.time * 9) * 2);
    for (let i = 0; i < scarf; i++) {
      const py = -14 + Math.round((i / scarf) * flutter) + (i > 2 ? 1 : 0);
      pixel(ctx, -4 - i, py, 1, i === scarf - 1 ? 1 : 2, i % 3 ? '#c56d50' : '#8c4847');
    }
    use(ctx, heroes[profile], -2 + bob, dash * 0.65);
    const dir = Math.round(Math.atan2(aimY, aimX * face) / (Math.PI / 4)) * (Math.PI / 4);
    const kx = Math.cos(dir), ky = Math.sin(dir);
    const length = Math.max(5, Math.round(pose.barrel / unit - pose.recoil * 2));
    const waist = -11 + bob;
    const xStart = 1 - pose.recoil;
    const endX = xStart + kx * length, endY = waist + ky * length;
    line(ctx, xStart, waist, endX, endY, '#29393d', pose.weaponId === 1 ? 3 : 2);
    line(ctx, xStart, waist - 1, endX, endY - 1, '#ac9776', 1);
    pixel(ctx, xStart + Math.round(kx * 3), waist + Math.round(ky * 3), 2, 2, pose.weapon.color);
    if (pose.flash) {
      const fx = endX + kx, fy = endY + ky;
      line(ctx, fx, fy, fx + kx * 3, fy + ky * 3, '#fff4bc', 2);
      pixel(ctx, fx - ky * 2, fy + kx * 2, 1, 1, pose.weapon.color);
      pixel(ctx, fx + ky * 2, fy - kx * 2, 1, 1, pose.weapon.color);
    }
    ctx.restore();
  }

  function shard(ctx, x, y, n, flip, light, shade) {
    for (let i = 0; i < n; i++) {
      const width = Math.min(4, 1 + Math.floor(i / 2));
      const px = x + flip * Math.round(i / 3);
      pixel(ctx, px - Math.floor(width / 2), y + i, width, 1, shade);
      pixel(ctx, px, y + i, 1, 1, light);
    }
  }

  function limbs(ctx, stride, palette, large = false) {
    const size = large ? 3 : 1;
    const steps = large ? 4 : 3;
    for (const side of [-1, 1]) {
      for (let i = 0; i < steps; i++) {
        const shift = Math.round(Math.sin(stride + i * 1.64 + side) * 2);
        const edge = side * (6 + size + i);
        line(ctx, side * (4 + size), -5 - size, edge, -4 - i + shift, palette[1], size);
        line(ctx, edge, -4 - i + shift, edge + side * 3, -1 + shift, palette[2], 1);
      }
    }
  }

  function boss(ctx, e, stride) {
    const kind = e.bossKind, sprite = bosses[kind];
    const palette = bossSpecs[kind][1];
    const action = e.bossMove;
    const brace = action?.stage === 'windup' ? 2 : action?.stage === 'attack' ? -2 : 0;
    const glow = e.phase2 ? '#f4d59a' : palette[6];
    if (kind === 'broodmother') {
      limbs(ctx, stride, palette, true);
      use(ctx, sprite, -4 + brace);
      for (let i = -1; i <= 1; i++) {
        pixel(ctx, i * 4 - 2, -13 + brace + i, 3, 2, glow);
        if (brace) pixel(ctx, i * 4 - 3, -14 + brace + i, 1, 1, palette[7]);
      }
    } else if (kind === 'eye' || kind === 'herald') {
      const sweep = Math.round(Math.sin(stride) * 2);
      for (const side of [-1, 1]) {
        shard(ctx, side * (12 + brace), -18 + sweep, 8, -side, glow, palette[2]);
        shard(ctx, side * (15 + brace), -12 - sweep, 7, -side, palette[3], palette[1]);
      }
      use(ctx, sprite, -5 + brace);
      pixel(ctx, kind === 'eye' ? 0 : -2, -12 + brace, kind === 'eye' ? 2 : 5, kind === 'eye' ? 4 : 2, glow);
    } else {
      for (const side of [-1, 1]) {
        const step = Math.round(Math.sin(stride) * side * 2);
        pixel(ctx, side * 6 - 3, -3 + step, 6, 3, palette[1]);
        pixel(ctx, side * 6 - 3, -3 + step, 6, 1, palette[3]);
        shard(ctx, side * 9, -25 + brace, kind === 'colossus' ? 12 : 7, -side, glow, palette[2]);
      }
      use(ctx, sprite, -2 + brace);
      if (kind === 'warden') {
        line(ctx, 12, -3, 10 + brace * 2, -22, palette[4], 2);
        shard(ctx, 9 + brace * 2, -28, 10, 1, palette[5], palette[2]);
      } else if (kind === 'forge') {
        pixel(ctx, -3, -13 + brace, 6, 5, '#765046');
        pixel(ctx, -2, -12 + brace, 4, 3, glow);
        shard(ctx, 0, -30 + brace, 9, 1, glow, palette[2]);
      } else {
        shard(ctx, 0, -18 + brace, 8, -1, glow, palette[2]);
      }
    }
  }

  function enemy(ctx, e, x, y, scale, stretchX, stretchY, tilt, time) {
    const stride = e.gait ?? e.phase;
    const walking = Math.hypot(e.vx, e.vy) > 0.15;
    const step = walking ? Math.round(Math.sin(stride) * 2) : 0;
    const brace = e.windup > 0 || e.explodeTimer > 0 ? 1 : 0;
    const elite = e.elite, changed = e.rank !== 'normal';
    const unit = scale * (elite ? 1.63 : changed ? 1.54 : 1.49);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(unit * stretchX * (e.facing < 0 ? -1 : 1), unit * stretchY);
    ctx.imageSmoothingEnabled = false;
    if (e.type === 'boss') {
      boss(ctx, e, stride + time * 0.8);
      ctx.restore();
      return;
    }
    const family = hulls[e.type];
    const p = palettes[e.type];
    const top = family === guard ? -19 : family === spirit ? -17 : family === gel ? -15 : -12;
    const shift = Math.round(tilt * 10);
    if (changed) {
      const light = elite ? '#eac282' : '#9dc6aa';
      const deep = elite ? '#aa7757' : '#587f68';
      shard(ctx, -5, top - (elite ? 4 : 2), 7, -1, light, deep);
      shard(ctx, 5, top - (elite ? 4 : 2), 7, 1, light, deep);
    }
    if (family === guard) {
      foot(ctx, -4 + step, 0, false);
      foot(ctx, 1 - step, -Math.max(0, step), true);
      if (e.type === 'iceguard' || e.type === 'charger') shard(ctx, 7, -19 + brace, 11, 1, p[5], p[2]);
      if (e.type === 'brute') pixel(ctx, -10, -12 + brace, 5, 7, p[1]);
    } else if (family === crawler) {
      limbs(ctx, stride, p);
    } else if (family === spirit) {
      const flap = Math.round(Math.sin(time * 6 + e.phase) * 2);
      for (const side of [-1, 1]) {
        line(ctx, side * 3, -10, side * 8, -9 + flap, p[2], 2);
        line(ctx, side * 8, -9 + flap, side * 11, -6 + flap, p[3]);
      }
    }
    use(ctx, enemies[e.type], (family === guard || family === crawler ? -2 : -1) + brace, shift);
    if (e.type === 'sporeling') {
      pixel(ctx, -7, -13 + brace, 12, 2, p[4]);
      pixel(ctx, -5, -15 + brace, 9, 2, p[5]);
      pixel(ctx, -3, -15 + brace, 1, 1, p[6]);
      pixel(ctx, 2, -14 + brace, 2, 1, p[6]);
    } else if (e.type === 'bomber' || e.type === 'cinder') {
      line(ctx, 1, top + 1, 4, top - 3, p[7]);
      pixel(ctx, 4, top - 3, Math.sin(time * 25) > 0 ? 2 : 1, 2, p[6]);
    } else if (e.type === 'archer' || e.type === 'shaman' || e.type === 'sentry') {
      line(ctx, 7, -2, 8, -16, p[4], 2);
      if (e.type === 'archer') {
        line(ctx, 8, -15, 11, -10, p[5]);
        line(ctx, 11, -10, 8, -5, p[5]);
        line(ctx, 8, -15, 8, -5, p[6]);
      } else shard(ctx, 8, -20, 5, 1, p[6], p[3]);
    } else if (e.type === 'wisp') {
      pixel(ctx, 2, -10, 4, 4, p[6]);
      pixel(ctx, 3, -11, 2, 6, p[6]);
    } else if (e.type === 'stalker' || e.type === 'summoner' || e.type === 'riftling') {
      shard(ctx, -4, top - 2, 5, -1, p[5], p[2]);
      shard(ctx, 4, top - 2, 5, 1, p[5], p[2]);
    }
    if (elite) {
      shard(ctx, 0, top - 5, 7, 1, '#f7d597', '#b77e53');
      pixel(ctx, -8, top + 6, 4, 3, '#bd8f61');
      pixel(ctx, 6, top + 6, 4, 3, '#bd8f61');
    } else if (changed) {
      pixel(ctx, -5, top + 7, 2, 1, '#bad6a5');
      pixel(ctx, -4, top + 8, 2, 1, '#8cb48e');
    }
    ctx.restore();
  }

  window.VaultActors = { player, enemy };
})();
