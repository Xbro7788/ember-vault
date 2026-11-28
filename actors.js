(() => {
  'use strict';

  function oval(ctx, x, y, rx, ry, fill, angle = 0) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  function shape(ctx, color, trace) {
    ctx.beginPath();
    trace(ctx);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function limb(ctx, color, width, ...points) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.stroke();
  }

  function plate(ctx, x, y, rx, ry, top, base, angle = 0) {
    const paint = ctx.createLinearGradient(x, y - ry, x + rx * 0.55, y + ry);
    paint.addColorStop(0, top);
    paint.addColorStop(1, base);
    oval(ctx, x, y, rx + 1, ry + 1, '#131925', angle);
    oval(ctx, x, y, rx, ry, paint, angle);
  }

  function blade(ctx, x, y, width, height, color, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    shape(ctx, color, p => {
      p.moveTo(-width, 0); p.quadraticCurveTo(-width, -height * 0.65, 0, -height);
      p.quadraticCurveTo(width * 1.4, -height * 0.42, width, 0);
    });
    limb(ctx, '#f8f7ff77', 0.85, [0, -height + 1], [0, -2]);
    ctx.restore();
  }

  function player(ctx, x, y, pose) {
    const { angle, step, dash, time, alpha, recoil, flash, weapon, weaponId } = pose;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const face = dx < 0 ? -1 : 1;
    const sway = Math.sin(time * 6) * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha *= alpha;
    for (const side of [-1, 1]) {
      const stride = step * side;
      const foot = side * 5 + stride * 4 - face * dash * 5;
      limb(ctx, '#171d2c', 6, [side * 4, -13], [side * 4 - stride * 3, -7], [foot, -2 - Math.max(0, stride) * 3]);
      limb(ctx, '#a09b7b', 2, [side * 4 - stride * 3, -7], [foot, -3 - Math.max(0, stride) * 3]);
      oval(ctx, foot + face * 1.4, -1 - Math.max(0, stride) * 3, 4.3, 2.5, '#28333f');
    }
    ctx.transform(1, 0, -0.17 * face * dash, 1, 0, 0);
    shape(ctx, '#45333a', p => {
      p.moveTo(-8, -28); p.quadraticCurveTo(-11 - dx * 16, -18 + sway, -9 - dx * (11 + dash * 15), -8 + sway);
      p.quadraticCurveTo(-1, -9, 9, -12); p.lineTo(7, -29);
    });
    plate(ctx, 0, -19, 8, 11, '#75918a', '#273a46', dx * 0.12);
    limb(ctx, '#19252f', 3.5, [-6, -14], [5, -15]);
    oval(ctx, 1, -14.6, 2.4, 1.9, '#e6bb73');
    shape(ctx, '#d27351', p => {
      p.moveTo(-7, -28); p.quadraticCurveTo(-10 - dx * 21, -25 + sway, -8 - dx * (18 + dash * 12), -18 + sway);
      p.quadraticCurveTo(-2, -22, 8, -25); p.lineTo(5, -29);
    });
    plate(ctx, dx * 2, -34, 8, 9, '#667b7a', '#1d2a37', dx * 0.15);
    oval(ctx, dx * 5, -33, 5.5, 4, '#15232e', dx * 0.12);
    limb(ctx, '#bfede2', 1.5, [dx * 5 - 2, -33.5], [dx * 5 + 2.5, -33]);
    const length = pose.barrel - recoil * 4;
    ctx.translate(0, -18);
    limb(ctx, '#293b46', 7, [-dx * 4, -5], [dx * 4 - dy * 4, dy * 4 + dx * 3], [dx * length * 0.53, dy * length * 0.53]);
    limb(ctx, '#b3aa87', 3.5, [dx * length * 0.5, dy * length * 0.5], [dx * length * 0.68, dy * length * 0.68]);
    ctx.rotate(angle);
    const width = weaponId === 1 ? 6 : 4;
    shape(ctx, '#171c28', p => {
      p.moveTo(-7 - recoil * 3, -4); p.lineTo(length - 6, -width);
      p.lineTo(length, -width + 1); p.lineTo(length, width - 1);
      p.lineTo(8, width); p.lineTo(4, 7); p.lineTo(-6, 4);
    });
    limb(ctx, '#797e8b', 2, [4, -2.7], [length - 3, -width + 2]);
    limb(ctx, weapon.color, 2.3, [Math.max(5, length * 0.44), 0], [length - 2, 0]);
    if (weaponId === 1) limb(ctx, '#be7363', 1.6, [9, 3], [length - 1, 3]);
    if (flash) {
      oval(ctx, length + 3, 0, 8, 4, weapon.color);
      oval(ctx, length + 2, 0, 5, 2, '#fff4cf');
    }
    ctx.restore();
  }

  const monsters = {
    slime: ['#aeec80', '#316e52', 'gel'], wraith: ['#ccb6ff', '#615191', 'specter'],
    archer: ['#b5be97', '#536659', 'guard'], brute: ['#b88776', '#5a3640', 'guard'],
    spider: ['#db96a0', '#62334c', 'crawler'], bomber: ['#f9bf66', '#84504b', 'gel'],
    summoner: ['#d7b6eb', '#74547c', 'specter'], charger: ['#e3a081', '#753a48', 'guard'],
    cinder: ['#ffb55d', '#99474a', 'specter'], sporeling: ['#b3d76f', '#52694d', 'gel'],
    iceguard: ['#b3e7fa', '#4b7894', 'guard'], riftling: ['#fa9eeb', '#694878', 'specter'],
    stalker: ['#849ab4', '#39354f', 'crawler'], sentry: ['#e2bf8b', '#675363', 'guard'],
    wisp: ['#83dfed', '#46639c', 'specter'], shaman: ['#9ae5ae', '#436d62', 'guard']
  };

  function creature(ctx, type, top, base, form, motion) {
    if (form === 'gel') {
      shape(ctx, '#171d27', p => {
        p.moveTo(-12, -1); p.bezierCurveTo(-16, -7, -11, -20, -3, -21);
        p.bezierCurveTo(8, -24, 16, -10, 13, -3); p.quadraticCurveTo(7, 1, -12, -1);
      });
      plate(ctx, 0, -9, 11, 9, top, base);
      oval(ctx, -4, -14, 4, 1.6, '#fff7d18a', -0.25);
      if (type === 'sporeling') plate(ctx, 0, -19, 12, 4, '#e6da90', '#738250');
      if (type === 'bomber') blade(ctx, -1, -18, 2, 8, '#ffce6e', 0.4);
    } else if (form === 'crawler') {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const w = Math.sin(motion + i * 1.7) * 2;
          limb(ctx, '#191826', 3.8, [side * 5, -12], [side * (12 + i * 2), -12 + i * 3], [side * (15 + i * 2), -1 + w]);
          limb(ctx, base, 1.7, [side * 7, -12], [side * (12 + i * 2), -12 + i * 3], [side * (15 + i * 2), -1 + w]);
        }
      }
      plate(ctx, -3, -13, 10, 8, top, base, -0.3);
      plate(ctx, 6, -10, 7, 5.5, top, base);
    } else if (form === 'specter') {
      shape(ctx, base, p => {
        p.moveTo(-11, -15); p.bezierCurveTo(-17, -35, 16, -37, 14, -17);
        p.quadraticCurveTo(10, -6, 3, -1); p.quadraticCurveTo(3, -8 + Math.sin(motion) * 3, -6, -3);
        p.quadraticCurveTo(-3, -10, -11, -15);
      });
      plate(ctx, 1, -22, type === 'wisp' ? 8 : 10, 8, top, base);
      if (type === 'summoner' || type === 'cinder') blade(ctx, -2, -29, 4, 8, top, 0.3);
      if (type === 'riftling' || type === 'wisp') oval(ctx, -10, -12, 3.2, 2.3, top);
    } else {
      const heavy = ['brute', 'charger', 'iceguard', 'sentry'].includes(type);
      const w = heavy ? 10 : 7;
      for (const side of [-1, 1]) {
        const step = Math.sin(motion) * side * 2.2;
        limb(ctx, '#202130', 5, [side * 4, -12], [side * 5 + step, -4], [side * 6 + step, -2]);
        plate(ctx, side * (w + 1), -15 + step, heavy ? 4.5 : 3.5, 6, top, base, side * 0.22);
      }
      plate(ctx, 0, -15, w, 9, top, base);
      plate(ctx, 2, -25, w * 0.74, 6.1, top, base);
      if (type === 'archer') {
        ctx.beginPath(); ctx.ellipse(12, -15, 5, 9, 0, -Math.PI / 2, Math.PI / 2);
        ctx.strokeStyle = '#e7ba79'; ctx.lineWidth = 2; ctx.stroke();
        limb(ctx, '#d9dbba', 0.8, [12, -24], [12, -6]);
      }
      if (type === 'iceguard' || type === 'charger') blade(ctx, -6, -22, 3.8, 10, top, -0.5);
      if (type === 'shaman' || type === 'sentry') oval(ctx, -8, -11, 3.2, 3.2, '#ffe5b5');
    }
    const eye = form === 'gel' ? -10 : form === 'crawler' ? -10 : form === 'specter' ? -22 : -25;
    oval(ctx, 1, eye, 2.1, 1.35, '#181924');
    oval(ctx, 6, eye, 2.1, 1.35, '#181924');
    oval(ctx, 1.5, eye - 0.3, 0.8, 0.7, '#fff4ce');
    oval(ctx, 6.5, eye - 0.3, 0.8, 0.7, '#fff4ce');
  }

  function boss(ctx, kind, color, time, phase2) {
    const pulse = Math.sin(time * 5) * 1.7;
    if (kind === 'broodmother') {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const x = side * (18 + i * 4);
          limb(ctx, '#314548', 5, [side * 6, -20], [x, -22 + i * 3], [x + side * 5, -3 + pulse * side]);
          limb(ctx, '#98ab77', 1.3, [side * 9, -20], [x, -22 + i * 3], [x + side * 5, -4 + pulse * side]);
        }
      }
      plate(ctx, -5, -20, 17, 13, '#8e9a71', '#43544c', -0.2);
      for (let i = 0; i < 3; i++) oval(ctx, -12 + i * 7, -27 + i * 2, 3.7, 4.2, color);
      plate(ctx, 11, -13, 9, 8, '#9fb786', '#374954');
      oval(ctx, 13, -15, 3, 1.5, '#f3ffc4');
    } else if (kind === 'eye' || kind === 'herald') {
      for (const side of [-1, 1]) {
        blade(ctx, side * 18, -11 + pulse, 7, 24, kind === 'herald' ? '#524170' : '#915e94', side * 0.95);
        blade(ctx, side * 13, -16 - pulse, 4, 17, color, side * -0.86);
      }
      plate(ctx, 0, -24, kind === 'eye' ? 16 : 10, kind === 'eye' ? 13 : 16, color, '#463b65');
      oval(ctx, 0, -25, kind === 'eye' ? 12 : 6, kind === 'eye' ? 7 : 8, '#211731');
      oval(ctx, pulse, -25, kind === 'eye' ? 4 : 2, 6, '#ffe8fe');
      if (kind === 'herald') blade(ctx, 0, -37, 4, 10, color);
    } else {
      const frost = kind === 'colossus';
      const forge = kind === 'forge';
      const metal = frost ? '#8eb9cf' : forge ? '#b97750' : '#b18c94';
      for (const side of [-1, 1]) {
        plate(ctx, side * 9, -7, 7, 6, metal, '#3e384e');
        plate(ctx, side * 18, -17 + pulse * side, 7, 11, metal, '#4c4055', side * 0.28);
        blade(ctx, side * 14, -23, frost ? 7 : 5, frost ? 16 : 10, color, side * 0.55);
      }
      plate(ctx, 0, -17, 15, 13, metal, '#3e384c');
      plate(ctx, 0, -31, forge ? 7 : 9, 9, metal, '#413449');
      oval(ctx, 0, -31, 5.3, 2.2, color);
      if (forge) {
        blade(ctx, 0, -37, 4.5, 12, color);
        oval(ctx, 0, -17, 7, 5, '#42232c');
        oval(ctx, 0, -17, 4.2, 2.7, color);
      } else if (frost) blade(ctx, 0, -12, 5, 12, color);
      else {
        limb(ctx, '#dac1b2', 3, [22, -4], [25, -27]);
        blade(ctx, 25, -22, 5, 16, color, 0.12);
      }
    }
    if (phase2) oval(ctx, 0, -27, 3, 2, '#fff4df');
  }

  function enemy(ctx, e, x, y, scale, stretchX, stretchY, tilt, time, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    const armor = e.rank === 'empowered' ? 1.08 : e.elite ? 1.16 : 1;
    ctx.scale(scale * stretchX * armor * (e.facing < 0 ? -1 : 1), scale * stretchY * armor);
    if (e.type === 'boss') boss(ctx, e.bossKind, color, time, e.phase2);
    else {
      const [top, base, form] = monsters[e.type];
      const upper = form === 'gel' ? -17 : form === 'crawler' ? -18 : -26;
      const armorColor = e.elite ? '#ffd583' : '#8ce3d4';
      if (e.rank !== 'normal') {
        blade(ctx, -8, upper, 4.2, e.elite ? 12 : 8, armorColor, -0.5);
        blade(ctx, 8, upper, 4.2, e.elite ? 12 : 8, armorColor, 0.5);
      }
      creature(ctx, e.type, top, base, form, time * 9 + e.phase);
      if (e.rank !== 'normal') {
        plate(ctx, -8, upper + 10, 3.2, 5, armorColor, '#434654', -0.6);
        if (e.elite) {
          blade(ctx, 0, upper - 2, 3.3, 10, armorColor);
          plate(ctx, 8, upper + 10, 3.8, 5.5, armorColor, '#775347', 0.6);
        }
      }
    }
    ctx.restore();
  }

  window.VaultActors = { player, enemy };
})();
