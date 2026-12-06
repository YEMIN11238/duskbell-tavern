(() => {
  'use strict';

  const fullTurn = Math.PI * 2;
  const clamp = value => Math.min(1, Math.max(0, value));

  function facet(ctx, points, color) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function outline(ctx, radius, start, end, color, width) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, end);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // The outer edge stays at the combat radius while the two tips taper.
  function crescent(ctx, radius, start, end, thickness, color) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, end);
    for (let i = 16; i >= 0; i--) {
      const progress = i / 16;
      const angle = start + (end - start) * progress;
      const inner = radius - Math.sin(progress * Math.PI) * thickness;
      ctx.lineTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function whirlwind(ctx, { x, y, radius, progress, active }) {
    const time = clamp(progress);
    ctx.save();
    ctx.translate(x, y);
    if (!active) {
      ctx.globalAlpha = .21 + time * .34;
      outline(ctx, radius - 1, 0, fullTurn, '#efaa59', 2);
      ctx.globalAlpha = .54 + time * .31;
      const spin = time * 2.4 - .3;
      for (let i = 0; i < 3; i++) {
        const start = spin + i * fullTurn / 3;
        outline(ctx, radius * (.63 + time * .31), start, start + .7, '#ffe39b', 3);
      }
      ctx.restore();
      return;
    }

    const fade = Math.pow(1 - time, .75);
    const spin = -.68 + time * 6.3;
    ctx.globalAlpha = fade * .48;
    outline(ctx, radius - 1, 0, fullTurn, '#eb8940', 2);
    for (let i = 0; i < 2; i++) {
      const start = spin + i * Math.PI;
      const end = start + 1.97;
      ctx.globalAlpha = fade * .72;
      crescent(ctx, radius, start, end, radius * .18, '#f58340');
      ctx.globalAlpha = fade * .88;
      crescent(ctx, radius, start + .25, end, radius * .076, '#ffc86f');
      ctx.globalAlpha = fade;
      outline(ctx, radius - 1, start + .83, end - .04, '#fff2b8', 3.2);
    }
    for (let i = 0; i < 11; i++) {
      ctx.save();
      ctx.rotate(i * 2.4 + spin * .48);
      ctx.translate(radius * (.61 + .37 * time), 0);
      ctx.globalAlpha = fade * (.53 + (i % 3) * .15);
      facet(ctx, [[-11, 0], [2, -2.2], [6, 0], [-1, 2.5]], i % 2 ? '#ef8749' : '#ffe7a2');
      ctx.restore();
    }
    ctx.restore();
  }

  function cleave(ctx, { x, y, angle, radius, halfAngle, progress, active }) {
    const time = clamp(progress);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (!active) {
      const edgeX = Math.cos(halfAngle) * radius;
      const edgeY = Math.sin(halfAngle) * radius;
      ctx.globalAlpha = .22 + .33 * time;
      facet(ctx, [[0, 0], [edgeX, -edgeY], [radius, 0], [edgeX, edgeY]], '#9e4928');
      ctx.globalAlpha = .57 + time * .34;
      ctx.beginPath();
      ctx.moveTo(radius * .11, 0);
      ctx.lineTo(edgeX, -edgeY);
      ctx.moveTo(radius * .11, 0);
      ctx.lineTo(edgeX, edgeY);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffce84';
      ctx.stroke();
      outline(ctx, radius, -halfAngle, halfAngle, '#ee984e', 2.6);
      ctx.restore();
      return;
    }

    const fade = Math.pow(1 - time, .87);
    ctx.globalAlpha = fade * .72;
    crescent(ctx, radius, -halfAngle, halfAngle, radius * (.27 - .12 * time), '#e96d3e');
    ctx.globalAlpha = fade * .92;
    crescent(ctx, radius, -halfAngle, halfAngle, radius * .086, '#ffae59');
    ctx.globalAlpha = fade;
    outline(ctx, radius - 1, -halfAngle * .77, halfAngle * .77, '#fff0b1', 3.8);
    const point = radius * (.64 + .34 * time);
    ctx.globalAlpha = fade * .72;
    facet(ctx, [[radius * .19, 0], [point * .81, -9], [point, 0], [point * .80, 8]], '#fda455');
    ctx.globalAlpha = fade * .87;
    facet(ctx, [[radius * .41, 0], [point * .89, -3.5], [point, 0], [point * .89, 3.5]], '#fff0b1');
    for (let i = 0; i < 6; i++) {
      ctx.save();
      const offset = (i - 2.5) * halfAngle * .31;
      ctx.rotate(offset);
      ctx.translate(radius * (.57 + .38 * time + (i % 2) * .026), 0);
      ctx.globalAlpha = fade * .6;
      facet(ctx, [[-9, 0], [0, -2], [8, .8], [-1, 2.8]], i % 2 ? '#f48542' : '#ffd783');
      ctx.restore();
    }
    ctx.restore();
  }

  function dash(ctx, { x, y, angle, progress }) {
    const time = clamp(progress);
    const fade = 1 - time;
    const length = 30 + Math.sin(time * Math.PI) * 58;
    ctx.save();
    ctx.translate(x, y - 9);
    ctx.rotate(angle);
    for (let i = -1; i <= 1; i++) {
      const height = 12 * i;
      const tail = length - Math.abs(i) * 17;
      ctx.globalAlpha = fade * .41;
      facet(ctx, [[-tail, height], [-18, height - 5], [9, height - 1], [-14, height + 4]], '#e98554');
      ctx.globalAlpha = fade * .71;
      facet(ctx, [[-tail * .75, height], [-11, height - 2], [7, height - 1], [-10, height + 2]], '#ffd49e');
    }
    ctx.restore();
  }

  function hit(ctx, { x, y, power, age }) {
    const time = clamp(age);
    const fade = 1 - time;
    const strength = Math.min(3, Math.max(1, power));
    const size = 10 + strength * 5;
    ctx.save();
    ctx.translate(x, y - 23);
    ctx.rotate((x * .012 + y * .018) % fullTurn);
    for (let i = 0; i < 4 + strength; i++) {
      ctx.rotate(fullTurn / (4 + strength));
      const spread = size * (.48 + time * 1.13 + (i % 2) * .27);
      ctx.globalAlpha = fade;
      facet(ctx, [[spread - size * .56, 0], [spread, -2.8], [spread + 8 + strength, -1], [spread + 2, 2.4]],
        i % 2 ? '#ff9353' : '#ffe5a7');
    }
    ctx.globalAlpha = Math.max(0, 1 - time * 3.5) * .95;
    facet(ctx, [[-size * .50, 0], [-3, -3], [0, -size * .64], [3, -3],
      [size * .51, 0], [3, 3], [0, size * .58], [-3, 3]], '#fff6c9');
    ctx.restore();
  }

  window.HuntEffects = { whirlwind, cleave, dash, hit };
})();
