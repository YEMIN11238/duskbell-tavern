(() => {
  'use strict';

  const footRadius = 19;
  const safeExitRadius = 76;
  const alertDistanceFromExit = 126;
  const attacks = {
    boar: { range: 160, windup: 0.63, speed: 304, length: 170, radius: 32, recovery: 1.10, pursuit: 78 },
    rabbit: { range: 108, windup: 0, speed: 266, length: 83, radius: 0, recovery: 0.57 },
    eel: { range: 166, windup: 0.49, speed: 390, length: 185, radius: 28, recovery: 1.28 },
    elite: { range: 195, windup: 0.74, speed: 334, length: 220, radius: 43, recovery: 1.16, pursuit: 156 },
    warden: { range: 385, windup: .72, speed: 370, length: 249, radius: 42, recovery: 1.1, pursuit: 124 },
    beam: { windup:.85, speed:0, length:545, radius:21, recovery:1.25 },
    eelBeam: { windup:.70, speed:0, length:343, radius:17, recovery:1.18 },
  };

  const separation = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function recover(enemy, duration) {
    enemy.mode = 'recover';
    enemy.time = duration;
    enemy.attack = null;
  }

  function distanceToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }

  function planTravel(enemy, dx, dy, pattern, kind, move, exit) {
    const origin = { x: enemy.x, y: enemy.y };
    const probe = { ...origin };
    let length = 0;
    // Test straight-line footing up front. A stopped charge should advertise the
    // rail in front of it, even when normal movement can slide along that rail.
    while (length < pattern.length) {
      const advance = Math.min(6, pattern.length - length);
      const x = probe.x + advance * dx;
      const y = probe.y + advance * dy;
      if (Math.hypot(x - exit.x, y - exit.y) < safeExitRadius + pattern.radius) break;
      move(probe, advance * dx, advance * dy, footRadius);
      if (Math.hypot(probe.x - x, probe.y - y) > 0.01) break;
      length += advance;
    }
    return {
      ...origin, dx, dy, length, endX: origin.x + dx * length, endY: origin.y + dy * length,
      radius: pattern.radius, speed: pattern.speed, recovery: pattern.recovery,
      travelled: 0, hit: false, kind,
    };
  }

  function startEvade(enemy, direction, pattern, move, exit) {
    const side = Math.sin(enemy.baseX) > 0 ? 1 : -1;
    for (const bend of [side, -side, 0]) {
      const x = -direction.x - 0.58 * bend * direction.y;
      const y = -direction.y + 0.58 * bend * direction.x;
      const size = Math.hypot(x, y) || 1;
      const attack = planTravel(enemy, x / size, y / size, pattern, 'evade', move, exit);
      if (attack.length < 18) continue;
      enemy.attack = attack;
      enemy.dx = attack.dx;
      enemy.dy = attack.dy;
      enemy.mode = 'charge';
      enemy.time = attack.length / attack.speed;
      return;
    }
    recover(enemy, pattern.recovery);
  }

  function startWindup(enemy, direction, pattern, move, exit, cue, kind='lunge') {
    const attack = planTravel(enemy, direction.x, direction.y, pattern, kind, move, exit);
    if (attack.length < 20) {
      recover(enemy, 0.43);
      return;
    }
    enemy.attack = attack;
    attack.windup=pattern.windup;
    enemy.dx = attack.dx;
    enemy.dy = attack.dy;
    enemy.mode = 'windup';
    enemy.time = pattern.windup;
    enemy.strikes++;
    cue?.('windup',enemy);
  }

  function startStomp(enemy,direction,steps,radius,move,exit,cue) {
    const target=planTravel(enemy,direction.x,direction.y,{
      length:steps, speed:0, radius, recovery:1.02,
    },'stomp',move,exit);
    const windup=enemy.kind==='boar'?.72:.86;
    enemy.attack={x:target.endX,y:target.endY,
      radius,windup,duration:.40,hit:false,dx:direction.x,dy:direction.y};
    enemy.dx=direction.x;
    enemy.dy=direction.y;
    enemy.mode='stomp';
    enemy.time=windup;
    enemy.strikes++;
    cue?.('windup',enemy);
  }

  function landStomp(enemy,player,hurt,burst,cue) {
    const attack=enemy.attack;
    enemy.mode='shock';
    enemy.time=attack.duration;
    enemy.x=attack.x;
    enemy.y=attack.y;
    burst?.(enemy.x,enemy.y,'#f5b17e',25);
    cue?.('stomp',enemy);
    updateShock(enemy,player,hurt);
  }

  function shockRadius(attack,time) {
    const progress=Math.max(0,Math.min(1,1-time/attack.duration));
    return attack.radius*(.18+.82*progress);
  }

  function updateShock(enemy, player, hurt) {
    const attack=enemy.attack;
    if(!attack.hit) {
      const dx=player.x-attack.x,dy=player.y-attack.y;
      const gap=Math.hypot(dx,dy);
      if(gap<shockRadius(attack,enemy.time)){
        attack.hit=true;
        hurt(dx/(gap||1),dy/(gap||1),46);
      }
    }
  }

  function updateBeam(enemy,player,hurt) {
    const attack=enemy.attack;
    if(!attack.hit && distanceToSegment(player.x,player.y,attack.x,attack.y,attack.endX,attack.endY)<attack.radius) {
      attack.hit=true;
      hurt(attack.dx,attack.dy,40);
    }
  }

  function updateCharge(enemy, delta, player, hurt) {
    const attack = enemy.attack;
    if (!attack) {
      recover(enemy, 0.6);
      return;
    }
    const oldX = enemy.x;
    const oldY = enemy.y;
    attack.travelled = Math.min(attack.length, attack.travelled + attack.speed * delta);
    enemy.x = attack.x + attack.dx * attack.travelled;
    enemy.y = attack.y + attack.dy * attack.travelled;
    enemy.time = (attack.length - attack.travelled) / attack.speed;
    if (attack.kind === 'lunge' && !attack.hit &&
      distanceToSegment(player.x, player.y, oldX, oldY, enemy.x, enemy.y) < attack.radius) {
      attack.hit = true;
      hurt(attack.dx, attack.dy, enemy.boss ? 42 : 29);
    }
    if (attack.travelled >= attack.length) recover(enemy, attack.recovery);
  }

  function driftHome(enemy, elapsed, delta, move) {
    const routine=elapsed*.19+enemy.baseX*.011+enemy.baseY*.013;
    if(routine-Math.floor(routine)<.39)return;
    const radius=enemy.kind==='rabbit'?48:33;
    const x=enemy.baseX+Math.sin(elapsed*.62+enemy.baseX)*radius;
    const y=enemy.baseY+Math.cos(elapsed*.86+enemy.baseY)*22;
    const dx=x-enemy.x,dy=y-enemy.y;
    if(Math.abs(dx)>3)enemy.dx=dx<0?-1:1;
    move(enemy,dx*delta*.72,dy*delta*.72,footRadius);
  }

  function pursue(enemy, direction, gap, speed, delta, move) {
    let { x, y } = direction;
    if (enemy.kind === 'eel' && gap < 182) {
      const side = Math.cos(enemy.baseY) > 0 ? 1 : -1;
      const toward = gap < 110 ? -0.28 : 0.42;
      x = direction.x * toward - direction.y * side;
      y = direction.y * toward + direction.x * side;
    }
    enemy.dx = x;
    enemy.dy = y;
    move(enemy, x * speed * delta, y * speed * delta, footRadius);
  }

  function update(enemy, delta, { player, exit, elapsed, data, stompRadius, move, hurt, burst, cue, canAttack }) {
    if (enemy.hp <= 0) return;
    const pattern = attacks[enemy.kind==='warden' ? 'warden' : enemy.boss ? 'elite' : enemy.kind];
    enemy.flash = Math.max(0, enemy.flash - delta);
    enemy.time -= delta;

    if (enemy.mode === 'recover') {
      if (enemy.time <= 0) {
        enemy.mode = 'wander';
        enemy.attack = null;
        enemy.time = 0.20;
      }
      return;
    }
    if (enemy.mode === 'charge') {
      updateCharge(enemy, delta, player, hurt);
      return;
    }
    if (enemy.mode === 'windup') {
      if (enemy.time <= 0) {
        const attack=enemy.attack;
        const beam=attack.kind==='beam';
        enemy.mode=beam?'beam':'charge';
        attack.duration=beam?(enemy.kind==='warden'?.54:.39):0;
        enemy.time=beam?attack.duration:attack.length/attack.speed;
        cue?.(beam?'beam':'charge',enemy);
      }
      return;
    }
    if (enemy.mode === 'shock') {
      updateShock(enemy,player,hurt);
      if (enemy.time <= 0) recover(enemy, pattern.recovery);
      return;
    }
    if(enemy.mode==='beam'){
      updateBeam(enemy,player,hurt);
      if(enemy.time<=0)recover(enemy,enemy.attack.recovery);
      return;
    }

    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const gap = Math.hypot(dx, dy);
    const direction = gap > 0 ? { x: dx / gap, y: dy / gap } : { x: enemy.dx < 0 ? -1 : 1, y: 0 };
    if (enemy.mode === 'stomp') {
      if (enemy.time <= 0) landStomp(enemy,player,hurt,burst,cue);
      return;
    }

    const nearExit=separation(player,exit)<=alertDistanceFromExit;
    const noticeDistance=pattern.range+100;
    if(enemy.boss && !nearExit && gap<noticeDistance)enemy.pursueUntil=elapsed+1.6;
    const following=enemy.boss && elapsed<(enemy.pursueUntil??0) && gap<noticeDistance+125 &&
      Math.hypot(enemy.x-enemy.baseX,enemy.y-enemy.baseY)<510;
    if (nearExit || (gap>=noticeDistance && !following)) {
      driftHome(enemy, elapsed, delta, move);
      return;
    }
    if (enemy.kind === 'rabbit' && !enemy.boss) {
      if (gap < pattern.range && enemy.time <= 0) {
        enemy.hops=(enemy.hops || 0)+1;
        if(enemy.hops%3===0 && (!canAttack || canAttack(enemy)))
          startWindup(enemy,direction,{...pattern,windup:.35,radius:24,length:105},move,exit,cue);
        else startEvade(enemy, direction, pattern, move, exit);
      }
      else if (gap >= pattern.range + 20) driftHome(enemy, elapsed, delta, move);
      return;
    }

    if (gap < pattern.range && enemy.time <= 0 && (!canAttack || canAttack(enemy))) {
      if(enemy.kind==='warden'){
        if(enemy.strikes%3===0 || gap>260)
          startWindup(enemy,direction,attacks.beam,move,exit,cue,'beam');
        else if(enemy.strikes%3===1)
          startStomp(enemy,direction,Math.max(0,Math.min(gap-5,141)),123,move,exit,cue);
        else startWindup(enemy,direction,pattern,move,exit,cue);
        return;
      }
      if(enemy.boss && enemy.kind==='eel' && enemy.strikes%2===1){
        startWindup(enemy,direction,attacks.eelBeam,move,exit,cue,'beam');
        return;
      }
      if (enemy.boss && gap < 169 && enemy.strikes % 2 === 1) {
        startStomp(enemy,direction,enemy.kind==='boar'?Math.min(96,gap*.65):42,stompRadius,move,exit,cue);
        return;
      }
      startWindup(enemy, direction, pattern, move, exit, cue);
      return;
    }
    if (gap > 47 || enemy.kind === 'eel') pursue(enemy, direction, gap, pattern.pursuit??data.speed, delta, move);
  }

  window.HuntEncounters = { update, shockRadius };
})();
