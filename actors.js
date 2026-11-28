(() => {
  'use strict';

  const tau = 2 * Math.PI;

  function oval(ctx, x, y, rx, ry, paint, turn = 0) {
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, turn, 0, tau);
    ctx.fill();
  }

  function fill(ctx, paint, outline) {
    ctx.closePath();
    ctx.fillStyle = paint;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.05;
      ctx.stroke();
    }
  }

  function ink(ctx, color, width, points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function pigment(ctx, top, bottom, y, size) {
    const gradient = ctx.createLinearGradient(-size * 0.22, y - size, size * 0.35, y + size);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    return gradient;
  }

  function volume(ctx, x, y, width, height, light, shade, angle = 0) {
    oval(ctx, x, y, width + 0.65, height + 0.65, '#182630', angle);
    oval(ctx, x, y, width, height, pigment(ctx, light, shade, y, height), angle);
  }

  function facet(ctx, x, y, width, height, angle, light, shade) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-width, height * 0.19);
    ctx.lineTo(-width * 0.56, -height * 0.5);
    ctx.lineTo(width * 0.25, -height);
    ctx.lineTo(width, -height * 0.26);
    ctx.lineTo(width * 0.61, height * 0.28);
    fill(ctx, shade, '#253440');
    ctx.beginPath();
    ctx.moveTo(-width * 0.56, -height * 0.5);
    ctx.lineTo(width * 0.25, -height);
    ctx.lineTo(width * 0.45, -height * 0.21);
    ctx.lineTo(-width, height * 0.19);
    fill(ctx, light);
    ctx.restore();
  }

  function player(ctx, x, y, pose) {
    const { angle, step, phase, time, alpha, recoil, flash, weapon, weaponId, dash, pace, moveFace } = pose;
    const aimX = Math.cos(angle), aimY = Math.sin(angle);
    const face = Math.abs(aimX) > 0.2 ? Math.sign(aimX) : moveFace;
    const direction = pace > 0.1 ? moveFace : face;
    const lift = Math.cos(time * 4) * 0.66;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha *= alpha;

    for (const side of [-1, 1]) {
      const stride = step * side;
      const heel = Math.max(0, Math.cos(phase + (side < 0 ? Math.PI : 0))) * pace * 4.3;
      const hip = side * 4.2 - direction * dash * 3.2;
      const foot = hip + stride * 7 * direction - direction * dash * 5;
      const knee = (hip + foot) * 0.5 + direction * (2.1 + 2 * heel * 0.24);
      ink(ctx, '#263646', 6.7, [[hip, -19], [knee, -10 - heel * 0.28], [foot, -3 - heel]]);
      ink(ctx, side < 0 ? '#526272' : '#798880', 3, [[hip, -18], [knee, -10 - heel * 0.28], [foot, -4 - heel]]);
      volume(ctx, foot + direction * 1.8, -2 - heel, 4.6, 2.7, side < 0 ? '#a58a76' : '#cca78a', '#362d35', 0.13 * stride);
    }

    ctx.translate(0, lift);
    ctx.rotate(0.1 * Math.sin(phase) * pace + 0.25 * direction * dash - aimX * recoil * 0.06);
    const flutter = Math.sin(time * (6 + 4 * pace)) * (2.5 + 2.3 * pace);
    const scarf = 15 + pace * 5 + dash * 19;
    ctx.beginPath();
    ctx.moveTo(-5 * face, -34);
    ctx.bezierCurveTo(-8 * direction, -35, -scarf * direction * 0.55, -22 + flutter, -scarf * direction, -27 + flutter);
    ctx.quadraticCurveTo(-scarf * direction, -23 + flutter, -(scarf - 6) * direction, -19 + flutter);
    ctx.bezierCurveTo(-scarf * direction * 0.6, -19 + flutter, -6 * face, -28, 4 * face, -30);
    fill(ctx, pigment(ctx, '#f39b68', '#8d4545', -28, 12), '#362b34');

    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.quadraticCurveTo(-14, -26, -11, -17);
    ctx.quadraticCurveTo(-5, -12, 10, -16);
    ctx.bezierCurveTo(15, -24, 8, -35, 5, -36);
    fill(ctx, pigment(ctx, '#67918b', '#293b48', -24, 13), '#1b2935');
    ink(ctx, '#8bb0a0', 1.25, [[-9, -29], [-5, -23], [-6, -18]]);
    ink(ctx, '#b68e60', 3, [[-8, -18.5], [-1, -16.8], [8, -18.5]]);
    facet(ctx, 2.6, -17.1, 2.6, 3.4, 0.22, '#f9cd8a', '#ae744f');
    volume(ctx, -8 * face, -27, 4.3, 6.2, '#bf9b75', '#574650', 0.25 * face);

    const headX = face * 1.9 + aimX * 1.7;
    const headY = -41 + aimY * 1.1;
    ctx.beginPath();
    ctx.moveTo(headX - 10.5, headY + 5);
    ctx.bezierCurveTo(headX - 12, headY - 8, headX - 5, headY - 14, headX + 0.5, headY - 13.5);
    ctx.bezierCurveTo(headX + 8.5, headY - 13, headX + 13.2, headY - 5, headX + 9.7, headY + 7);
    ctx.quadraticCurveTo(headX + 2, headY + 11, headX - 10.5, headY + 5);
    fill(ctx, pigment(ctx, '#e8cfa3', '#7c7268', headY, 13), '#28323a');
    ctx.beginPath();
    ctx.moveTo(headX - 5 * face, headY - 5);
    ctx.quadraticCurveTo(headX + 5 * face, headY - 8, headX + 9.5 * face, headY - 2);
    ctx.quadraticCurveTo(headX + 9 * face, headY + 6, headX + 3 * face, headY + 7.8);
    ctx.quadraticCurveTo(headX - 4 * face, headY + 5, headX - 5 * face, headY - 5);
    fill(ctx, '#27343e');
    const blink = Math.cos(time * 1.51) > 0.994;
    oval(ctx, headX + 5.2 * face, headY + aimY, 3.1, blink ? 0.5 : 1.55, '#acebce', aimY * 0.32);
    ink(ctx, '#f6d4a1', 1, [[headX - 7, headY - 5], [headX - 2, headY - 10], [headX + 3, headY - 10]]);

    ctx.translate(0, -25);
    ctx.scale(1, 1 - dash * 0.07);
    const length = Math.max(11, pose.barrel - recoil * 5);
    ink(ctx, '#617b77', 7, [[-4 * face, -2], [aimX * 6 + aimY * 3, aimY * 6 + 5], [aimX * length * 0.57, aimY * length * 0.57]]);
    ctx.rotate(angle + recoil * 0.07 * face);
    const width = weaponId === 1 ? 5.6 : 3.5;
    ctx.beginPath();
    ctx.moveTo(-9, -2); ctx.lineTo(-2, -5); ctx.lineTo(length - 4, -width);
    ctx.lineTo(length, -width + 1); ctx.lineTo(length, width - 1); ctx.lineTo(7, width);
    ctx.lineTo(4, 8); ctx.lineTo(0, 7); ctx.lineTo(-2, 3); ctx.lineTo(-8, 4);
    fill(ctx, pigment(ctx, '#b6b8b0', '#3a3d4b', 0, width + 1), '#242734');
    ink(ctx, weapon.color, weaponId === 2 ? 2.1 : 1.35, [[3, -1.7], [length - 1, -1.7]]);
    volume(ctx, length * 0.48, 2.6, 3.4, 2.5, '#b7a282', '#604657');
    if (flash) {
      ctx.beginPath();
      ctx.moveTo(length - 1, 0);
      ctx.lineTo(length + 5, -5); ctx.lineTo(length + 16, 0); ctx.lineTo(length + 6, 4);
      fill(ctx, weapon.color);
      oval(ctx, length + 4, 0, 4.5, 1.8, '#fff6d4');
    }
    ctx.restore();
  }

  const bodies = {
    slime: ['gel', '#addb75', '#375c45', 0], sporeling: ['gel', '#d9c068', '#5a744a', 1], bomber: ['gel', '#eea16a', '#79384c', 2],
    wraith: ['spirit', '#c7afec', '#504477', 0], summoner: ['spirit', '#eeaadb', '#503e72', 1], cinder: ['spirit', '#ffb36d', '#903f50', 2],
    riftling: ['spirit', '#cab1ff', '#573c7b', 3], wisp: ['spirit', '#99f0ff', '#47689e', 4],
    spider: ['walker', '#d1a69d', '#754553', 0], stalker: ['walker', '#8da9bc', '#39495c', 1],
    brute: ['armor', '#9c8d82', '#493847', 0], archer: ['armor', '#adb995', '#42665a', 1], charger: ['armor', '#d99172', '#693f51', 2],
    iceguard: ['armor', '#a5daec', '#416981', 3], sentry: ['armor', '#dcba84', '#59505e', 4], shaman: ['armor', '#b9d78b', '#446e65', 5]
  };

  function eyes(ctx, x, y, light, angry) {
    for (const dx of [-2.8, 2.8]) {
      oval(ctx, x + dx, y, 2.4, angry ? 1.45 : 1.9, '#192934', dx * (angry ? -0.09 : 0.03));
      oval(ctx, x + dx + 0.55, y - 0.25, 1, 0.86, light);
    }
  }

  function gel(ctx, light, shade, variant, pose) {
    const wave = Math.cos(pose.phase) * 2;
    const high = -26 + wave + pose.brace * 4;
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.bezierCurveTo(-20, -10, -10, high, -4, high);
    ctx.bezierCurveTo(5, high - 2, 15, -17, 17, -6);
    ctx.quadraticCurveTo(12, 3, -14, -2);
    fill(ctx, pigment(ctx, light, shade, -13, 16), '#253942');
    oval(ctx, -6, high + 7, 5.4, 1.9, '#fff6cea0', -0.48);
    oval(ctx, 8, -8, 3.4, 3.1, '#ffffff33');
    eyes(ctx, 4, -12 + wave * 0.4, '#faffb1', pose.brace > 0);
    if (variant === 1) {
      volume(ctx, 0, high + 2, 14, 4.5, '#fbe1a0', '#996752', 0.12);
      for (let i = -1; i <= 1; i++) oval(ctx, i * 7, high + i, 2.8, 1.05, '#fff4c8');
    } else if (variant === 2) {
      ink(ctx, '#674548', 2.4, [[0, high + 2], [3, high - 4], [8, high - 5]]);
      oval(ctx, 8, high - 5, 2 + Math.sin(pose.time * 20), 2.4, '#ffdd88');
    }
  }

  function spirit(ctx, light, shade, variant, pose) {
    const sway = Math.sin(pose.phase * 0.72) * 4;
    const core = variant === 4 ? -21 : -25;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 5, core - 3);
      ctx.bezierCurveTo(side * (20 + variant), core - 7 + sway, side * 15, core + 16, side * (17 + pose.brace * 8), core + 19 + sway);
      ctx.quadraticCurveTo(side * 6, core + 16, side * 4, core + 4);
      fill(ctx, pigment(ctx, light + 'aa', shade + '55', core, 18));
    }
    ctx.beginPath();
    ctx.moveTo(-10, core - 1);
    ctx.bezierCurveTo(-15, core - 20, 16, core - 18, 11, core - 1);
    ctx.quadraticCurveTo(9, core + 8, -3 + sway, core + 20);
    ctx.quadraticCurveTo(-2 + sway, core + 13, -14, core + 16);
    ctx.quadraticCurveTo(-7, core + 7, -10, core - 1);
    fill(ctx, pigment(ctx, light, shade + 'bb', core, 17), shade);
    if (variant === 1 || variant === 3) {
      facet(ctx, -8, core - 7, 3.9, 10, -0.6, light, shade);
      facet(ctx, 6, core - 9, 3.9, 9, 0.52, light, shade);
    }
    if (variant === 4) {
      oval(ctx, 2, core, 7, 7, '#2c4b72');
      oval(ctx, 4.3, core - 1.2, 3.5, 3.3, '#ebffff');
    } else {
      oval(ctx, 3, core + 1, 9, 5.5, variant === 2 ? '#591e31' : '#2c2445');
      eyes(ctx, 4, core + 0.5, variant === 2 ? '#ffdf93' : '#d4f9ff', true);
    }
  }

  function walker(ctx, light, shade, variant, pose) {
    const legs = variant ? 2 : 3;
    for (const side of [-1, 1]) {
      for (let i = 0; i < legs; i++) {
        const cycle = pose.phase + i * 2.07 + (side < 0 ? Math.PI : 0);
        const knee = side * (12 + i * 2.6);
        const step = Math.sin(cycle) * (2 + pose.motion * 2);
        const points = [[side * 5, -14], [knee + step, -15 + i * 4], [knee + side * 6 + step, -2 - Math.max(0, Math.cos(cycle)) * 4]];
        ink(ctx, '#302d40', variant ? 4.6 : 3.8, points);
        ink(ctx, shade, 2.7, points);
        oval(ctx, points[1][0], points[1][1], 2.3, 1.8, light);
      }
    }
    volume(ctx, -4, -16 + pose.brace * 2, variant ? 12 : 10, 8, light, shade, -0.23);
    for (let i = 0; i < (variant ? 3 : 2); i++) {
      facet(ctx, -10 + i * 5, -20, 3.9, variant ? 8 : 5, -0.6, light, shade);
    }
    volume(ctx, 7, -11, 7, 5.1, light, shade, 0.16);
    eyes(ctx, 9, -11.4, '#ffcf83', true);
  }

  function armor(ctx, light, shade, variant, pose) {
    const bulky = variant === 0 || variant === 3;
    const size = bulky ? 13 : 10;
    const hi = -26 + pose.brace * 3;
    for (const side of [-1, 1]) {
      const stride = Math.sin(pose.phase) * side * (1.2 + pose.motion * 2.8);
      const foot = side * (size * 0.45) + stride;
      ink(ctx, '#343343', bulky ? 6.5 : 5, [[side * 4, -16], [foot, -8], [foot + 3, -3]]);
      volume(ctx, foot + 1.8, -3, bulky ? 4.6 : 3.4, 2.6, light, shade);
      volume(ctx, side * (size + 1), hi + 4 + stride - pose.attack * 6, bulky ? 5.6 : 4, 8, light, shade, side * (0.32 + pose.attack * 0.3));
    }
    ctx.beginPath();
    ctx.moveTo(-size, hi);
    ctx.quadraticCurveTo(1, hi - 7, size, hi);
    ctx.lineTo(size * 0.67, hi + 15);
    ctx.quadraticCurveTo(0, hi + 22, -size * 0.63, hi + 15);
    fill(ctx, pigment(ctx, light, shade, hi + 7, 13), '#24303d');
    volume(ctx, 2, hi - 6, bulky ? 9 : 7, 7.5, light, shade, 0.16);
    ink(ctx, '#e5dbab', 1.15, [[-2, hi - 6], [3, hi - 7], [8, hi - 5]]);
    eyes(ctx, 4, hi - 4, variant === 3 ? '#daffff' : '#ffd68d', pose.attack > 0);
    if (variant === 1) {
      const x = 15 + pose.attack * 4;
      ctx.strokeStyle = '#f0bf83'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, hi + 5, 6, 12, -0.24, -1.45, 1.55); ctx.stroke();
      ink(ctx, '#f1db9a', 0.85, [[x + 2, hi - 6], [x - 2, hi + 17]]);
    } else if (variant === 2 || variant === 3) {
      facet(ctx, 11, hi + 4, 6.2, variant === 3 ? 16 : 12, 0.43 + pose.attack * 0.2, light, shade);
      facet(ctx, -8, hi + 2, 5.3, 11, -0.7, light, shade);
    } else if (variant === 4 || variant === 5) {
      ink(ctx, light, 2.4, [[14, hi + 21], [15, hi - 10]]);
      facet(ctx, 15, hi - 8, 5, 11, 0.15, variant === 4 ? '#f2c68a' : '#b8f3b8', shade);
    } else volume(ctx, -11, hi + 8 - pose.attack * 4, 7.5, 7, light, shade, 0.28);
  }

  const families = { gel, spirit, walker, armor };

  function boss(ctx, enemy, color, pose) {
    const kind = enemy.bossKind;
    const move = enemy.bossMove;
    const progress = move ? Math.max(0, 1 - move.remaining / move.duration) : 0;
    const charge = move?.stage === 'windup' ? Math.sin(progress * Math.PI * 0.5) : 0;
    const swing = move?.stage === 'attack' ? Math.sin(progress * Math.PI) : 0;
    const breath = Math.sin(pose.time * 3.7) * 1.5;
    const flash = enemy.phase2 ? '#fff3c8' : color;

    if (kind === 'broodmother') {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const step = Math.sin(pose.phase + i * 2 + side) * (pose.motion * 3 + 1) + swing * 7;
          const knee = side * (17 + i * 4);
          const leg = [[side * 6, -20], [knee, -30 + step + i * 4], [knee + side * 7, -3 - step * 0.62]];
          ink(ctx, '#26343a', 4.7, leg);
          ink(ctx, '#9b9575', 1.7, leg);
        }
      }
      volume(ctx, -5, -24, 20 + charge * 2, 14, '#cab994', '#55625b', -0.24);
      for (const [i, offset] of [-10, -1, 8].entries()) {
        volume(ctx, offset, -32 + i * 2, 5, 6 + charge * 2 + breath, flash, '#53776b', -0.2);
      }
      volume(ctx, 12, -16, 9, 7, '#b0b584', '#51685d');
      eyes(ctx, 15, -16, '#faffd5', true);
      return;
    }

    if (kind === 'eye' || kind === 'herald') {
      const eye = kind === 'eye';
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.translate(side * (13 + i * 3 + charge * 4), -24 + i * 5);
          ctx.rotate(side * (0.35 + i * 0.28 - swing * 0.45));
          ctx.beginPath(); ctx.moveTo(0, 3);
          ctx.quadraticCurveTo(side * 12, -7, side * 7, -24 - breath);
          ctx.quadraticCurveTo(0, -18, -side * 4, -4);
          fill(ctx, pigment(ctx, color, '#392d59', -9, 18), '#392d59');
          ctx.restore();
        }
      }
      volume(ctx, 0, -26, eye ? 14 : 10, eye ? 13 : 17, color, '#4e365d');
      if (!eye) facet(ctx, 0, -41, 6, 12, 0.09, '#e9c8e5', '#63476e');
      oval(ctx, 1, -28, eye ? 10.5 : 6, eye ? 7.3 : 4, '#211e3b');
      oval(ctx, 1 + Math.cos(pose.time * 4) * 2.5, -28, eye ? 3.8 + 1.6 * charge : 2.2, eye ? 6.3 : 2.3, flash);
      return;
    }

    const frost = kind === 'colossus';
    const forge = kind === 'forge';
    const shell = frost ? '#b3dce9' : forge ? '#cc926b' : '#ceb6a7';
    const shadow = frost ? '#486b86' : forge ? '#634650' : '#584b60';
    for (const side of [-1, 1]) {
      const stride = Math.sin(pose.phase) * side * pose.motion * 4;
      const shoulder = side * (17 + charge * 2);
      volume(ctx, side * 10 + stride, -5, 7.5, 5, shell, shadow);
      volume(ctx, shoulder, -21 - charge * 7 + swing * (side > 0 ? 8 : -5), 6.5, 10, shell, shadow, side * (0.18 + charge * 0.25));
      facet(ctx, shoulder, -28, frost ? 7 : 5.5, frost ? 16 : 9, side * 0.57, color, shadow);
    }
    volume(ctx, 0, -20 + breath, frost ? 18 : 15, frost ? 16 : 13, shell, shadow);
    volume(ctx, 0, -34 + breath, forge ? 7.6 : 9, 8.3, shell, shadow, charge * -0.1);
    if (kind === 'warden') {
      facet(ctx, -7, -38 + breath, 4.2, 11, -0.55, '#dfbaa2', '#875767');
      facet(ctx, 6, -38 + breath, 4.2, 11, 0.58, '#dfbaa2', '#875767');
      ctx.beginPath();
      ctx.moveTo(-8, -36 + breath); ctx.lineTo(8, -36 + breath);
      ctx.lineTo(5, -28 + breath); ctx.lineTo(0, -26 + breath); ctx.lineTo(-6, -30 + breath);
      fill(ctx, '#34404e', '#564657');
      ink(ctx, flash, 1.45, [[-5, -34 + breath], [0, -32.5 + breath], [5, -34 + breath]]);
      ink(ctx, '#b88974', 1.3, [[-8, -19 + breath], [0, -16 + breath], [8, -19 + breath]]);
    } else eyes(ctx, 1, -34 + breath, flash, true);
    if (forge) {
      facet(ctx, 0, -41, 5, 12, -0.04, color, shadow);
      oval(ctx, 0, -20, 7.8, 6.2, '#492d3d');
      oval(ctx, 0, -20, 3.4 + charge * 3, 3.6, flash);
    } else if (frost) {
      facet(ctx, 1, -17, 6.6, 12, 0.13, '#d4f8ff', '#528da7');
    } else {
      ctx.save();
      ctx.translate(22, -17 - charge * 4);
      ctx.rotate(-0.35 - charge * 0.9 + swing * 1.49);
      ink(ctx, '#d9bd8d', 3.4, [[0, 17], [0, -22]]);
      facet(ctx, 0, -8, 6.5, 16, 0, '#eee5d4', '#846e78');
      ctx.restore();
    }
  }

  function enemy(ctx, entity, x, y, scale, stretchX, stretchY, tilt, time, color) {
    const motion = Math.min(1, Math.hypot(entity.vx, entity.vy) * 0.53);
    const brace = Math.min(1, entity.windup * 2 + entity.explodeTimer * 0.8);
    const attack = Math.min(1, entity.attackAnim * 3 + entity.dashTime);
    const pose = { time, motion, brace, attack, phase: entity.gait ?? entity.phase };
    const elite = entity.elite;
    const altered = entity.rank !== 'normal';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    const size = scale * (elite ? 1.15 : altered ? 1.07 : 1);
    ctx.scale(size * stretchX * (entity.facing < 0 ? -1 : 1), size * stretchY);
    if (entity.type === 'boss') boss(ctx, entity, color, pose);
    else {
      const [family, light, shade, variant] = bodies[entity.type];
      const crest = family === 'gel' ? -20 : family === 'walker' ? -19 : -33;
      if (altered) {
        const accent = elite ? '#ffc487' : '#8cead7';
        facet(ctx, -11, crest + 1, 5.5, elite ? 13 : 8, -0.52, accent, shade);
        facet(ctx, 10, crest + 1, 5.5, elite ? 13 : 8, 0.57, accent, shade);
      }
      families[family](ctx, light, shade, variant, pose);
      if (elite) {
        const crestColor = entity.eliteKind === 'frost' ? '#aee8ff' : '#ffcf83';
        facet(ctx, 1, crest - 4, 4.5, 11, 0, crestColor, '#b46d59');
        volume(ctx, -9, crest + 13, 6.9, 4.2, crestColor, shade, -0.63);
        volume(ctx, 9, crest + 12, 5.5, 4.2, crestColor, shade, 0.53);
      } else if (altered) {
        ink(ctx, '#adf5d1', 1.25, [[-9, crest + 7], [-4, crest + 11], [-6, crest + 15], [0, crest + 18]]);
      }
    }
    ctx.restore();
  }

  window.VaultActors = { player, enemy };
})();
