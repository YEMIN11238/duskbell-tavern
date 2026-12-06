(() => {
  'use strict';

  const width = 1280;
  const height = 720;
  const artWidth = 900;
  const artHeight = 506;
  const traceX = (value,scale=1) => value * width * scale / artWidth;
  const traceY = (value,scale=1) => value * height * scale / artHeight;
  const trace = (points,scale) => points.map(([x, y]) => [traceX(x,scale), traceY(y,scale)]);
  function polygonBounds(polygon) {
    const xs=polygon.map(([x])=>x);
    const ys=polygon.map(([,y])=>y);
    const x=Math.min(...xs),y=Math.min(...ys);
    return [x,y,Math.max(...xs)-x,Math.max(...ys)-y];
  }
  const originalZones = [
    {
      plate: 'hunt-painted-bridge.jpg',
      // Footprints were traced against the final art to keep every actor inside the boards.
      walk: [[57, 284], [92, 238], [137, 218], [174, 192], [217, 167], [321, 179],
        [391, 204], [483, 225], [591, 199], [626, 176], [656, 130], [720, 75],
        [783, 10], [882, 10], [870, 48], [835, 110], [789, 171], [755, 226],
        [792, 237], [884, 269], [882, 344], [818, 329], [703, 284], [602, 309],
        [503, 360], [383, 393], [255, 442], [204, 462], [127, 415], [77, 366], [54, 334]],
      exit: [130, 259], spawn: [143, 284],
      ore: [[190, 344], [546, 245]],
      lamps: [[40, 162, .92], [231, 61, .82], [433, 178, .76], [695, 42, .76], [860, 308, .95]],
      wind: 'ravine',
      target: ['boar', 766, 134, '铁鬃角猪'],
      spawns: [
        ['boar', 301, 281], ['rabbit', 253, 365], ['boar', 439, 274],
        ['boar', 505, 320], ['rabbit', 607, 249], ['boar', 698, 202],
        ['rabbit', 825, 292],
      ],
    },
    {
      plate: 'hunt-painted-marsh.jpg',
      walk: [[50, 285], [75, 232], [124, 227], [142, 218], [232, 225], [274, 171],
        [312, 147], [369, 138], [493, 151], [577, 152], [648, 165], [708, 177],
        [765, 215], [823, 237], [864, 270], [817, 291], [743, 398], [699, 416],
        [615, 458], [475, 457], [344, 453], [250, 434], [176, 402], [151, 353], [86, 335]],
      exit: [186, 222], spawn: [224, 245],
      ore: [[268, 222], [598, 384]],
      lamps: [[108, 114, .82], [802, 365, 1.03]],
      wind: 'forest',
      target: ['eel', 707, 270, '灯冠鳗'],
      spawns: [
        ['eel', 397, 251], ['rabbit', 300, 290], ['boar', 532, 242],
        ['eel', 622, 355], ['rabbit', 532, 367],
        ['rabbit', 359, 369], ['eel', 682, 293],
      ],
    },
    {
      plate: 'hunt-painted-bell.jpg',
      walk: [[33, 262], [86, 244], [138, 231], [204, 231], [257, 207], [325, 196],
        [452, 188], [589, 188], [710, 203], [795, 218], [862, 248], [877, 283],
        [864, 341], [819, 423], [735, 458], [624, 480], [507, 486], [379, 473],
        [261, 458], [151, 432], [81, 387], [43, 331]],
      exit: [175, 238], spawn: [215, 255],
      ore: [[266, 235], [660, 385]],
      lamps: [[103, 124, .88], [403, 139, .83], [674, 140, .83]],
      wind: 'ruins',
      target: ['rabbit', 639, 304, '负钟石兔'],
      spawns: [
        ['boar', 347, 300], ['eel', 455, 242], ['rabbit', 526, 302],
        ['eel', 411, 391], ['boar', 670, 255],
        ['rabbit', 254, 382], ['eel', 765, 274], ['boar', 752, 368],
      ],
    },
  ];
  const zones = (window.HuntMaps || originalZones).map(zone => {
    const scale=Math.max(1,zone.scale || (window.HuntMaps?1.55:1));
    const positions=points=>trace(points,scale);
    const layout=(zone.tiles?.length?zone.tiles:[{plate:zone.plate}]).map(({plate,x=0,y=0})=>({plate,x,y}));
    const [worldWidth,worldHeight]=zone.bounds||[
      Math.max(...layout.map(tile=>tile.x+artWidth)),
      Math.max(...layout.map(tile=>tile.y+artHeight)),
    ];
    const walk=positions(zone.walk||[]);
    return {
      ...zone,scale,width:Math.max(width,traceX(worldWidth,scale)),height:Math.max(height,traceY(worldHeight,scale)),
      tiles:layout.map(tile=>({...tile,x:traceX(tile.x,scale),y:traceY(tile.y,scale),width:width*scale,height:height*scale})),
      walk,walkAreas:[walk,...(zone.walkAreas||[]).map(positions)],solids:(zone.solids||[]).map(positions),
      foreground:(zone.foreground||[]).map(layer=>{
        const polygon=positions(layer.polygon);
        return {y:traceY(layer.y,scale),polygon,bounds:polygonBounds(polygon)};
      }),
      tracks:(zone.tracks||[]).flatMap(trail=>positions(trail.points).map(([x,y],i,points)=>{
        const from=points[Math.max(0,i-1)],to=points[Math.min(points.length-1,i+1)];
        return {kind:trail.kind,x,y,angle:Math.atan2(to[1]-from[1],to[0]-from[0]),side:i%2?1:-1};
      })),
      exit:positions([zone.exit])[0],spawn:positions([zone.spawn])[0],
    };
  });

  function loadImage(path) {
    const image = new Image();
    image.src = 'art/' + path;
    return image;
  }

  const backgrounds=zones.map(zone=>{
    const terrain=zone.tiles.map(tile=>({...tile,image:loadImage(tile.plate)}));
    for(let i=1;i<terrain.length;i++)terrain[i].west=terrain[i-1];
    return terrain;
  });
  const actors = Object.fromEntries([
    'boar', 'boar-run', 'boar-hit', 'rabbit', 'rabbit-run', 'rabbit-hit', 'eel', 'eel-run', 'eel-hit',
  ].map(name => [name, loadImage('actors/' + name + '.png')]));
  const bestiary = Object.fromEntries(['boar','rabbit','eel','warden'].map(kind=>[
    kind,Object.fromEntries(['idle','stride1','stride2','windup','strike','hit'].map(pose=>[
      pose,loadImage('actors-v11/' + kind + '-' + pose + '.png'),
    ]))
  ]));
  const beastPoses=['idle','breathe','walk1','walk2','walk3','windup','brace','strike','follow','hit','fall','down'];
  const beastArt=Object.fromEntries(['boar','rabbit','eel','warden'].map(kind=>[
    kind,Object.fromEntries(beastPoses.map(pose=>[pose,loadImage('beasts-v12/'+kind+'-'+pose+'.png')]))
  ]));
  const eliteBoarArt=Object.fromEntries(beastPoses.map(pose=>[
    pose,loadImage('beasts-v13/boar-elite-'+pose+'.png')
  ]));
  const runPoses=['run1','run2','run3','run4','run5','run6'];
  const hunterPoses=['idle','breathe','walk1','walk2','walk3','ready','swing','follow','stagger','roll','drink','down',...runPoses];
  const hunterArt=Object.fromEntries(hunterPoses.map(pose=>[pose,loadImage('hunter-v12/'+pose+'.png')]));
  const walkPoses=['walk1','walk2','walk3','walk2'];
  const knownHunter=()=>hunterArt.idle;
  const kinds = {
    boar: { color:'#d9825a', hp:5, speed:57, size:37, height:108 },
    rabbit: { color:'#b0b97e', hp:3, speed:64, size:24, height:85 },
    eel: { color:'#99cdc2', hp:4, speed:64, size:32, height:96 },
    warden: { color:'#da9bf4', hp:19, speed:75, size:46, height:152 },
  };
  const materials = {
    bone: { color: '#f2dcc0' },
    ore: { color: '#96caca' },
    herb: { color: '#a3c078' },
    horn: { color: '#d7a370' },
    bellShard: { color: '#f4c275' },
  };
  const stompRadius = 110;
  const lightCombo = [
    {kind:'light', reach:96, halfAngle:1.05, windup:.065, contact:.085, recovery:.102, damage:1, force:7, power:1, step:12},
    {kind:'light', reach:104, halfAngle:1.22, reversed:true, windup:.08, contact:.102, recovery:.128, damage:1, force:10, power:1, step:12},
    {kind:'light', reach:119, halfAngle:1.33, windup:.125, contact:.122, recovery:.184, damage:3, force:34, power:2, step:16},
  ];
  const skills = {
    whirlwind: {kind: 'whirlwind', reach: 146, halfAngle: Math.PI, windup: .117, contact: .26, recovery: .10,
      damage: 3, force: 28, power: 2, cooldown: 4.4, step:8},
    cleave: {kind: 'cleave', reach: 187, halfAngle: .54, windup: .159, contact: .235, recovery: .13,
      damage: 5, force: 42, power: 3, cooldown: 5.8, step:29},
  };
  const twinSpecial = {...skills.whirlwind, kind:'crosscut', reach:123, halfAngle:1.67,
    windup:.075, contact:.215, recovery:.10, damage:4, force:18, step:53, cooldown:3.6};
  const skilletSpecial = {...skills.whirlwind, kind:'parry', reach:109, halfAngle:1.5,
    windup:.075, contact:.39, recovery:.17, damage:5, force:47, step:0, cooldown:4.6};
  const dodge = {time: .18, speed: 625, cooldown: .72};
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

  const roundRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    const corner = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + corner, y);
    ctx.arcTo(x + w, y, x + w, y + h, corner);
    ctx.arcTo(x + w, y + h, x, y + h, corner);
    ctx.arcTo(x, y + h, x, y, corner);
    ctx.arcTo(x, y, x + w, y, corner);
    ctx.closePath();
  };
  function panel(ctx, x, y, w, h, color = '#17111ded') {
    roundRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#c090633d';
    ctx.stroke();
  }
  function tracePolygon(ctx, points) {
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.closePath();
  }

  function poly(ctx, color, points) {
    ctx.beginPath();
    tracePolygon(ctx, points);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function circle(ctx, color, x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function ellipse(ctx, color, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function line(ctx, color, size, points) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  function label(ctx, value, x, y, size, color = '#ffe9c2', weight = 600, align = 'left') {
    ctx.font = weight + ' ' + size + 'px -apple-system, "PingFang SC", sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
  const isInside = (x, y, polygon) => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, yi] = polygon[i];
      const [xj, yj] = polygon[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  function insideFloor(zone, x, y, radius) {
    return [[x,y],[x+radius,y],[x-radius,y],[x,y+radius],[x,y-radius]].every(([px,py])=>
      px>=0 && py>=0 && px<zone.width && py<zone.height &&
      zone.walkAreas.some(area=>isInside(px,py,area)) && !zone.solids.some(solid=>isInside(px,py,solid)));
  }
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function strikeTouches(dx, dy, aimX, aimY, reach, halfAngle, radius) {
    const forward = dx * aimX + dy * aimY;
    const across = Math.abs(dx * aimY - dy * aimX);
    if (Math.atan2(across, forward) <= halfAngle) {
      return Math.hypot(dx, dy) <= reach + radius;
    }
    const edgeX = Math.cos(halfAngle);
    const edgeY = Math.sin(halfAngle);
    const projection = Math.max(0, Math.min(reach, forward * edgeX + across * edgeY));
    return Math.hypot(forward - projection * edgeX, across - projection * edgeY) <= radius;
  }

  function bladeAngle(swing, portion) {
    const {spec,direction}=swing;
    return direction + (spec.reversed ? 1 : -1)*spec.halfAngle*(1-portion*2);
  }

  function contactReach(spec, reach, progress) {
    return spec.kind === 'cleave' ? reach*(.26+.74*Math.min(1,progress*1.55)) : reach;
  }

  function depth(y) {
    return 0.78 + Math.max(0, Math.min(1, (y - 100) / 520)) * 0.29;
  }

  function drawSprite(ctx, image, x, y, spriteHeight, facing) {
    const sourceWidth=image?.naturalWidth??image?.width;
    const sourceHeight=image?.naturalHeight??image?.height;
    if (!sourceWidth || !sourceHeight) return;
    const w = sourceWidth * spriteHeight / sourceHeight;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    ctx.drawImage(image, -w / 2, -spriteHeight, w, spriteHeight);
    ctx.restore();
  }

  function ease(value) {
    const t=clamp(value);
    return t*t*(3-2*t);
  }

  function posePair(from,to,progress) {
    return {[progress<.5?from:to]:1};
  }

  function gaitPoses(sequence,cycle) {
    const position=cycle*sequence.length;
    const frame=Math.floor(position);
    return {[sequence[frame%sequence.length]]:1};
  }

  function setMotionPose(actor,key,sample) {
    actor.motionKey=key;
    actor.motionSample=sample;
    return sample;
  }

  function facingDirection(actor,desired) {
    if(actor.turnTo==null)actor.turnTo=desired;
    if(actor.turnTo!==desired){
      actor.turnFrom=actor.turnTo;
      actor.turnTo=desired;
    }
    return desired;
  }

  function drawPose(ctx,poses,bank,x,y,height,facing) {
    const [pose]=Object.entries(poses).reduce((best,entry)=>entry[1]>best[1]?entry:best,['idle',0]);
    drawSprite(ctx,bank[pose],x,y,height,facing);
  }

  const windPaths = {
    ravine: [[485, 180, 116, -49], [530, 190, 106, -55], [778, 391, 121, -33],
      [635, 424, 119, -48], [726, 488, 166, -56], [455, 123, 70, -43]],
    forest: [[301, 70, 104, 57], [159, 250, 164, 68], [37, 298, 183, 96],
      [672, 209, 122, 62], [706, 314, 96, 71], [210, 368, 155, 58], [721, 62, 134, 110]],
    ruins: [[470, 178, 74, -37], [582, 188, -94, -48], [242, 207, 110, -36],
      [707, 226, -101, -56], [435, 262, 153, -54], [352, 306, -92, -65]],
  };

  function drawHuntLantern(ctx, x, y, size, time) {
    const flicker = Math.sin(time * 7.3) * .22 + Math.sin(time * 13.5) * .12 + Math.sin(time * 2.65) * .17;
    const radius = (43 + flicker * 11) * size;
    const light = ctx.createRadialGradient(x, y - 8 * size, 2, x, y - 8 * size, radius);
    light.addColorStop(0, '#ffbd6359');
    light.addColorStop(.38, '#fc933122');
    light.addColorStop(1, '#ff963800');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = .43 + flicker * .54;
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - 8 * size - radius, radius * 2, radius * 2);
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    const lean = Math.sin(time * 8.7) * 2;
    const tip = -13 + flicker * 5;
    ctx.globalAlpha = .65 + flicker * .36;
    poly(ctx, '#ffbc52', [[-4, -1], [-5, -6], [-2, -11], [lean - 1, tip],
      [lean + 3, tip + 5], [4, -4], [2, 0]]);
    poly(ctx, '#fff0ae', [[-2, -2], [0, -8 + flicker * 3], [2, -4], [1, 0]]);
    ctx.restore();
  }

  function drawRavineBanner(ctx, background, time) {
    // Include the dark space behind the torn edges so each strip covers the painted flag as it moves.
    const x = 511, y = 31, w = 72, h = 117;
    const sx = background.naturalWidth / artWidth;
    const sy = background.naturalHeight / artHeight;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 16, y);
    ctx.lineTo(x + 19, y + 4);
    ctx.lineTo(x + 54, y - 2);
    ctx.lineTo(x + w, y - 2);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.clip();
    for (let row = 0; row < h; row += 6) {
      const amplitude = (row / h) ** 1.5;
      const sway = Math.sin(time * 2.85 - row * .038) * amplitude * 4.3;
      const strip = Math.min(7, h - row);
      ctx.drawImage(background, (x - 7) * sx, (y + row) * sy, (w + 14) * sx, strip * sy,
        x - 7 + sway, y + row, w + 14, strip);
    }
    ctx.restore();
  }

  function drawForestMist(ctx, time) {
    ctx.save();
    ctx.beginPath();
    tracePolygon(ctx, [[658, 129], [658, 99], [671, 77], [684, 69], [708, 68], [725, 92],
      [729, 134], [718, 142], [681, 141]]);
    ctx.clip();
    for (let i = 0; i < 3; i++) {
      const phase = (time * (.11 + i * .013) + i / 3) % 1;
      const x = 639 + phase * 129;
      const y = 112 + i * 5;
      const mist = ctx.createRadialGradient(0, 0, 1, 0, 0, 24 + i * 4);
      mist.addColorStop(0, '#a4c6bd');
      mist.addColorStop(1, '#a4c6bd00');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.3, .19);
      ctx.globalAlpha = .14 * Math.sin(phase * Math.PI);
      ctx.fillStyle = mist;
      ctx.fillRect(-34, -34, 68, 68);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawHuntWind(ctx, zone, time) {
    const leaves = zone.wind === 'forest';
    const trails = windPaths[zone.wind] || [];
    ctx.save();
    for (let i = 0; i < trails.length; i++) {
      const [startX, startY, distanceX, distanceY] = trails[i];
      const t = (time * (.16 + (i % 3) * .025) + i * .347) % 1;
      const sway = Math.sin(t * 12 + i) * Math.sin(t * Math.PI);
      const x = startX + distanceX * t + sway * 8;
      const y = startY + distanceY * t + sway * (leaves ? 13 : 6);
      ctx.globalAlpha = Math.sin(t * Math.PI) * (leaves ? .72 : .5);
      if (leaves) {
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(t * 5.4 + i * 1.3);
        const tilt = .35 + .65 * Math.abs(Math.sin(t * 8 + i));
        ctx.scale(1,tilt);
        poly(ctx, i % 2 ? '#d8a450' : '#c27c3f', [[-5, 2], [-3, -2], [3, -3], [5, -1], [1, 2]]);
        poly(ctx, '#8b6236', [[-5, 2], [3, -2], [1, .6], [-2, 2.5]]);
        ctx.restore();
      } else {
        poly(ctx, zone.wind === 'ravine' ? '#d27246' : '#dcad76',
          [[x - 2.4, y + .8], [x + .2, y - 1.4], [x + 2.3, y - .4], [x + 1, y + 1.4]]);
      }
    }
    ctx.restore();
  }

  function drawHuntAmbience(ctx, zone, firstTile, camera, time) {
    ctx.save();
    ctx.scale(traceX(1,zone.scale),traceY(1,zone.scale));
    if(firstTile){
      ctx.save();
      ctx.translate(firstTile.x/traceX(1,zone.scale),firstTile.y/traceY(1,zone.scale));
      if (firstTile.plate === 'hunt-painted-bridge.jpg') drawRavineBanner(ctx, firstTile.image, time);
      if (firstTile.plate === 'hunt-painted-marsh.jpg') drawForestMist(ctx, time);
      drawHuntWind(ctx, zone, time);
      ctx.restore();
    }
    (zone.lamps||[]).forEach(([x,y,size],i)=>{
      if(!overlapsView(camera,traceX(x-50,zone.scale),traceY(y-60,zone.scale),traceX(100,zone.scale),traceY(110,zone.scale)))return;
      drawHuntLantern(ctx, x, y, size, time + i * .61);
    });
    ctx.restore();
  }

  function overlapsView(camera,x,y,w,h) {
    const margin=16;
    return x+w>camera.x-margin && y+h>camera.y-margin &&
      x<camera.x+width+margin && y<camera.y+height+margin;
  }

  function terrainSurface(tile) {
    const west=tile.west;
    if(tile.surface || !west?.image.naturalWidth || tile.x<=west.x || typeof document==='undefined')return tile.surface||tile.image;
    const overlap=Math.min(tile.width,west.x+west.width-tile.x);
    const top=Math.max(tile.y,west.y);
    const bottom=Math.min(tile.y+tile.height,west.y+west.height);
    if(overlap<=0 || bottom<=top)return tile.image;

    // Mask the overlapping edge once, then reuse the same surface for both terrain and depth layers.
    const surface=document.createElement('canvas');
    surface.width=tile.image.naturalWidth;
    surface.height=tile.image.naturalHeight;
    const ctx=surface.getContext('2d');
    const end=overlap*surface.width/tile.width;
    const fade=ctx.createLinearGradient(0,0,end,0);
    fade.addColorStop(0,'#000');
    fade.addColorStop(.24,'#000e');
    fade.addColorStop(.75,'#0002');
    fade.addColorStop(1,'#0000');
    ctx.drawImage(tile.image,0,0);
    ctx.globalCompositeOperation='destination-out';
    ctx.fillStyle=fade;
    ctx.fillRect(0,(top-tile.y)*surface.height/tile.height,end,(bottom-top)*surface.height/tile.height);
    tile.surface=surface;
    return surface;
  }

  function drawTerrain(ctx, tiles) {
    for(const tile of tiles)ctx.drawImage(terrainSurface(tile),tile.x,tile.y,tile.width,tile.height);
  }

  function drawExit(ctx, exit, nearby, time) {
    const pulse = 0.52 + Math.sin(time * 3.4) * 0.21;
    ctx.save();
    ctx.globalAlpha = nearby ? 0.95 : 0.38;
    ellipse(ctx, '#f5ba6734', exit.x, exit.y, 27 + pulse * 7, 8 + pulse * 2);
    poly(ctx, '#ffd287', [[exit.x, exit.y - 14], [exit.x + 8, exit.y - 6], [exit.x, exit.y + 2], [exit.x - 8, exit.y - 6]]);
    ctx.restore();
    if (nearby) drawUseKey(ctx, exit.x, exit.y + 19);
  }

  function drawUseKey(ctx, x, y) {
    panel(ctx, x - 10, y - 10, 20, 21, '#1b141ced');
    label(ctx, 'E', x, y + 1, 12, '#ffe4b1', 680, 'center');
  }

  function drawOre(ctx, node, nearby, time) {
    const { x, y } = node;
    const taken=node.amount===0;
    ellipse(ctx, '#100c17aa', x + 2, y + 4, 27, 9);
    poly(ctx, '#241f2c', [[x - 29, y + 2], [x - 20, y - 15], [x + 5, y - 24], [x + 24, y - 12], [x + 31, y + 4], [x + 9, y + 9]]);
    poly(ctx, taken ? '#5d555d' : '#75828a', [[x - 23, y - 1], [x - 16, y - 13], [x + 4, y - 20], [x + 20, y - 11], [x + 9, y + 4], [x - 17, y + 4]]);
    if (taken) return;
    poly(ctx, '#365764', [[x - 12, y - 9], [x - 7, y - 30], [x - 2, y - 35], [x + 3, y - 23], [x + 1, y - 5]]);
    poly(ctx, '#add9cf', [[x - 12, y - 9], [x - 7, y - 30], [x - 2, y - 35], [x - 2, y - 18]]);
    poly(ctx, '#aadfd3', [[x + 4, y - 10], [x + 11, y - 25], [x + 18, y - 25], [x + 17, y - 15], [x + 10, y - 6]]);
    ctx.globalAlpha = 0.65 + Math.sin(time * 5) * 0.3;
    poly(ctx, '#dcffe2', [[x + 3, y - 49], [x + 5, y - 43], [x + 11, y - 40], [x + 5, y - 37], [x + 3, y - 30], [x + 1, y - 37], [x - 5, y - 40], [x + 1, y - 43]]);
    ctx.globalAlpha = 1;
    if (nearby) drawUseKey(ctx, x, y + 19);
  }

  function drawHerbs(ctx,node,nearby,time) {
    if(!node.amount)return;
    const {x,y}=node;
    ellipse(ctx,'#15222cd0',x,y+3,19,7);
    const bend=Math.sin(time*3+x)*2.4;
    const tip=[x+3+bend,y-30];
    line(ctx,'#44623e',3,[[x,y+1],[x-3,y-13],tip]);
    poly(ctx,'#b9c76c',[tip,[x+12+bend,y-38],[x+15,y-26],[x+3,y-17]]);
    poly(ctx,'#8ba555',[[x-2,y-14],[x-15,y-23],[x-20,y-16],[x-10,y-9]]);
    poly(ctx,'#c6b956',[[x,y-9],[x+17,y-19],[x+13,y-10],[x+6,y-4]]);
    if(nearby)drawUseKey(ctx,x,y+19);
  }

  function drawTrack(ctx, track, alpha) {
    const {kind,angle,side,x,y}=track;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.globalAlpha=alpha;
    if(kind==='eel'){
      line(ctx,'#8aa4a8',1.8,[[-11,-4],[-6,-1],[-2,0],[-6,2],[-10,6]]);
    }else if(kind==='rabbit'){
      ellipse(ctx,'#3c2923',-4,side*5,4.2,2.8);
      ellipse(ctx,'#3c2923',6,side*7,3.3,2.2);
      ellipse(ctx,'#a58c69',8,side*7-1,1.9,1.1);
    }else{
      const y=side*4;
      poly(ctx,'#38291f',[[-6,y-3],[2,y-4],[8,y-2],[4,y+.3],[-6,y]]);
      poly(ctx,'#38291f',[[-6,y+1],[4,y+1],[8,y+3],[2,y+5],[-5,y+4]]);
      line(ctx,'#957959',1.2,[[3,y-4],[8,y-2],[7,y-1]]);
    }
    ctx.restore();
  }

  function drawStrike(ctx, swing, player) {
    if (!swing) return;
    const {spec,age,reflected,direction,reach}=swing;
    if (spec.kind==='parry' && !reflected) {
      const brightness=age>spec.windup && age<spec.windup+spec.contact ? .92 : .30;
      ctx.save();
      ctx.translate(player.x,player.y-12);
      ctx.rotate(direction);
      ctx.globalAlpha=brightness;
      ctx.beginPath();
      ctx.arc(0,0,47,-1.21,1.21);
      ctx.strokeStyle='#f1af76';
      ctx.lineWidth=3;
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (age<spec.windup) {
      if (spec.kind==='whirlwind' || spec.kind==='cleave') window.HuntEffects[spec.kind](ctx,{
        x:player.x,y:player.y,angle:direction,radius:reach,halfAngle:spec.halfAngle,
        progress:clamp(age/spec.windup),active:false,
      });
      return;
    }
    const progress = clamp((age-spec.windup)/spec.contact);
    const opacity = 1-clamp((age-spec.windup-spec.contact)/Math.min(.14,spec.recovery));
    if (opacity <= 0) return;
    const fromAngle=bladeAngle(swing,Math.max(0,progress-.43));
    const toAngle=bladeAngle(swing,progress);
    const from=Math.min(fromAngle,toAngle);
    const to=Math.max(fromAngle,toAngle);
    if(to-from<.045)return;
    const radius=contactReach(spec,reach,progress);
    ctx.save();
    ctx.translate(player.x, player.y - 12);
    ctx.globalAlpha = opacity * 0.79;
    ctx.beginPath();
    ctx.arc(0,0,radius,from,to);
    for (let i=12; i>=0; i--) {
      const t=i/12;
      const angle=from+(to-from)*t;
      const inner=radius*(1-Math.sin(t*Math.PI)*(spec.power>1 ? .3 : .22));
      ctx.lineTo(Math.cos(angle)*inner, Math.sin(angle)*inner);
    }
    ctx.closePath();
    ctx.fillStyle = reflected || spec.power>1 ? '#f3ab61' : '#ecd489';
    ctx.fill();
    ctx.globalAlpha=opacity;
    ctx.beginPath();
    ctx.arc(0,0,radius,from+.03,to-.01);
    ctx.strokeStyle='#fff6cc';
    ctx.lineWidth=spec.power>1 ? 3.6 : 2.6;
    ctx.stroke();
    if(spec.kind==='crosscut'){
      ctx.beginPath();
      ctx.arc(0,0,radius*.84,from-.11,to-.1);
      ctx.strokeStyle='#ef8854';
      ctx.lineWidth=2.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  const hunterGrips={
    idle:[25,-54],breathe:[24,-55],walk1:[26,-55],walk2:[29,-56],walk3:[41,-80],
    ready:[28,-76],swing:[30,-77],follow:[55,-92],stagger:[14,-98],roll:[45,-15],
    drink:[13,-108],down:[29,-21],run1:[4,-56],run2:[6,-59],run3:[3,-63],
    run4:[4,-58],run5:[7,-58],run6:[9,-65],
  };
  const hunterHeadOffsets={
    idle:[11,1],breathe:[10,0],walk1:[19,6],walk2:[22,6],walk3:[33,10],
    ready:[21,9],swing:[20,9],follow:[14,8],stagger:[-17,3],roll:[40,40],
    drink:[-2,3],down:[25,49],run1:[8,6],run2:[14,6],run3:[24,5],
    run4:[9,7],run5:[15,6],run6:[18,3],
  };
  // Correct the authored forward lean around the planted feet, keeping the neck
  // on the same travel line without compositing two different silhouettes.
  const hunterRunShear={run1:-.05,run2:0,run3:.083,run4:-.042,run5:.008,run6:.033};

  function poseAnchor(anchors, poses) {
    let x=0,y=0,total=0;
    for(const [pose,amount] of Object.entries(poses)){
      const anchor=anchors[pose];
      x+=anchor[0]*amount;
      y+=anchor[1]*amount;
      total+=amount;
    }
    return [x/total,y/total];
  }

  function drawLoadout(ctx, player, scale, bounce, poses, facing=player.facing) {
    const {head,coat,arms,boots,belt,weapon}=player.loadout;
    if (!poses && !head && !coat && !arms && !boots && !belt && weapon==='cleaver') return;
    const [gripX,gripY]=poses?poseAnchor(hunterGrips,poses):[15,-54];
    const roll=poses?.roll||0, down=poses?.down||0;
    ctx.save();
    ctx.translate(player.x,player.y+bounce);
    ctx.scale(scale*facing,scale);
    ctx.save();
    ctx.translate(9*roll+7*down,-3*roll+4*down);
    ctx.scale(1,1-.43*roll-.58*down);
    if(coat) {
      poly(ctx,'#603c43',[[-18,-73],[17,-76],[26,-42],[13,-34],[-2,-40],[-19,-34],[-24,-42]]);
      poly(ctx,'#ad7755',[[-16,-69],[13,-71],[15,-61],[-16,-58]]);
      line(ctx,'#e7b37c',2.1,[[-18,-70],[-23,-43],[-13,-41]]);
    }
    if(belt){
      line(ctx,'#643f43',5.5,[[-19,-40],[14,-43]]);
      poly(ctx,'#d69c65',[[0,-45],[8,-45],[10,-38],[1,-35]]);
      polygonSatchel(ctx,-21,-33);
    }
    if(boots){
      poly(ctx,'#85606b',[[-17,-18],[-9,-17],[-8,-6],[-17,-2],[-25,-4],[-23,-10]]);
      poly(ctx,'#a28583',[[12,-20],[19,-19],[22,-7],[30,-5],[31,0],[19,1],[11,-2]]);
    }
    ctx.restore();
    if(head) {
      ctx.save();
      if(poses)ctx.translate(...poseAnchor(hunterHeadOffsets,poses));
      poly(ctx,'#30232f',[[-27,-104],[-22,-125],[-6,-134],[13,-130],[25,-111],[19,-99],[-1,-104],[-17,-98]]);
      poly(ctx,'#927070',[[-24,-106],[-19,-123],[-6,-130],[11,-127],[22,-111],[17,-102],[-1,-108],[-16,-101]]);
      poly(ctx,'#624651',[[-21,-110],[-6,-122],[16,-119],[22,-111],[17,-102],[-1,-108],[-16,-101]]);
      poly(ctx,'#29202a',[[-5,-117],[21,-116],[22,-111],[4,-111],[-4,-106]]);
      poly(ctx,'#efc491',[[8,-115],[17,-115],[15,-112],[7,-112]]);
      poly(ctx,'#ebbe91',[[-23,-110],[-37,-122],[-40,-135],[-32,-131],[-25,-121],[-17,-117]]);
      poly(ctx,'#c39378',[[12,-118],[27,-125],[32,-137],[36,-129],[29,-116],[21,-108]]);
      line(ctx,'#e2af84',2,[[-17,-118],[-5,-127],[9,-125]]);
      ctx.restore();
    }
    if(arms){
      const x=gripX-(poses?16:3),y=gripY-(poses?6:1);
      poly(ctx,'#af8a70',[[x,y-1],[x+12,y-5],[x+22,y-6],[x+23,y+6],[x+8,y+12],[x,y+10]]);
      line(ctx,'#f4cc94',2.1,[[x+7,y],[x+11,y+7]]);
    }
    const held=1-(poses?.drink||0);
    if(held>.025 && (poses || weapon!=='cleaver')){
      const swing=player.swing;
      const progress=swing ? clamp((swing.age-swing.spec.windup)/swing.spec.contact) : 0;
      const side=Math.sign(facing);
      const swingAngle=swing ? bladeAngle(swing,progress) : side===1 ? -.29 : Math.PI+.29;
      ctx.globalAlpha*=held;
      ctx.translate(gripX,gripY);
      ctx.scale(side,1);
      ctx.rotate(swingAngle+.35);
      if(weapon==='skillet') {
        line(ctx,'#402533',7,[[0,0],[20,0],[30,0]]);
        ellipse(ctx,'#2b2434',35,0,25,17);
        ellipse(ctx,'#896d69',36,-2,22,14);
        ellipse(ctx,'#51404b',39,1,17,10);
        line(ctx,'#d1b19b',2,[[17,-9],[24,-14],[37,-15],[48,-11]]);
      }else if(weapon==='twin' || weapon==='bellTwin'){
        for(const side of [-1,1]){
          const y=side*9;
          line(ctx,'#713e36',5,[[0,y],[13,y]]);
          poly(ctx,'#332531',[[8,y+4],[12,y-6],[39,y-9],[49,y-4],[39,y+4],[25,y+7]]);
          poly(ctx,weapon==='bellTwin'?'#e3bdf1':'#f1d7b5',[[13,y-4],[39,y-7],[44,y-4],[35,y+1],[14,y+4]]);
        }
      }else{
        line(ctx,'#2a202c',7,[[-7,0],[14,0],[28,0]]);
        line(ctx,'#8f613d',3.5,[[-3,-1],[14,-1]]);
        poly(ctx,'#292430',[[10,-6],[14,-17],[46,-17],[55,-10],[51,5],[19,7],[10,2]]);
        poly(ctx,'#9aa0a9',[[16,-15],[45,-15],[52,-9],[49,1],[19,4],[13,0]]);
        poly(ctx,'#d8cebd',[[16,-1],[46,-4],[52,-9],[49,1],[19,4]]);
        ellipse(ctx,'#554c51',45,-9,2.4,2.2);
      }
    }
    ctx.restore();
  }

  function polygonSatchel(ctx,x,y) {
    poly(ctx,'#754d50',[[x-7,y-3],[x+10,y-5],[x+11,y+8],[x+7,y+13],[x-6,y+12],[x-9,y+4]]);
    line(ctx,'#ce9369',2,[[x-5,y-1],[x+7,y-2],[x+7,y+4]]);
  }

  function drawFlask(ctx,x,y,scale,full,angle=0) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    if(angle)ctx.rotate(angle);
    poly(ctx,'#242333',[[-6,-16],[7,-16],[7,-7],[13,4],[9,12],[-7,13],[-12,5],[-6,-7]]);
    poly(ctx,full?'#87bc6e':'#565760',[[-4,-12],[4,-12],[5,-4],[9,4],[6,9],[-6,10],[-9,4],[-4,-4]]);
    poly(ctx,full?'#cee9a4':'#847f83',[[-4,-10],[-1,-10],[-1,-3],[-5,3],[-7,3]]);
    line(ctx,'#deb079',3,[[-6,-16],[7,-16]]);
    ctx.restore();
  }

  function hunterMotion(player, phase, running, cycle) {
    if(player.health<=0)return ['down',{down:1}];
    if(player.drinking>0)return ['drink',{drink:1}];
    if(player.dash)return [player.dash,{roll:1}];
    if(player.swing){
      const {age,spec}=player.swing;
      if(age<spec.windup)return [player.swing,{ready:1}];
      const contact=(age-spec.windup)/spec.contact;
      const frames=contact<.35?posePair('ready','swing',ease(contact/.35)):
        posePair('swing','follow',ease((contact-.60)/.48));
      return [player.swing,frames];
    }
    if(player.stagger>0)return ['stagger',{stagger:1}];
    if(running){
      const sequence=runPoses.every(pose=>hunterArt[pose].naturalWidth)?runPoses:walkPoses;
      return ['travel',gaitPoses(sequence,cycle)];
    }
    return ['idle',posePair('idle','breathe',ease((Math.sin(phase*2.75)-.05)/.6))];
  }

  function drawNewHunter(ctx,player,phase,scale) {
    const cycle=player.stride/6.75;
    const running=phase-(player.lastStepAt??-Infinity)<.058;
    const [key,sample]=hunterMotion(player,phase,running,cycle);
    const poses=setMotionPose(player,key,sample);
    const pose=Object.keys(poses)[0];
    const facing=facingDirection(player,player.facing);
    const contact=Math.cos(cycle*Math.PI*4)*.5+.5;
    const travel=Object.entries(poses).reduce((sum,[pose,weight])=>sum+(/^(walk|run)/.test(pose)?weight:0),0);
    const dashLift=player.dash?Math.sin(player.dash.age/dodge.time*Math.PI)*6:0;
    const shift=-contact*travel*2.8-dashLift;
    const lean=(travel*.028+(.08*(poses.roll||0))+(.035*(poses.follow||0))-(.025*(poses.ready||0)))*Math.sign(facing);
    ctx.save();
    ctx.translate(player.x,player.y);
    ctx.transform(1,0,(hunterRunShear[pose]||0)*Math.sign(facing),1,0,0);
    ctx.rotate(lean);
    ctx.translate(-player.x,-player.y);
    ctx.save();
    ctx.shadowBlur=2.5*scale;
    ctx.shadowColor='#f2c08370';
    drawPose(ctx,poses,hunterArt,player.x,player.y+shift,131*scale,facing);
    ctx.restore();
    drawLoadout(ctx,player,scale,shift,poses,facing);
    if(poses.drink){
      const [x,y]=poseAnchor(hunterGrips,poses);
      ctx.globalAlpha*=poses.drink;
      drawFlask(ctx,player.x+facing*(x+5)*scale,player.y+shift+(y+2)*scale,.57*scale,true,-.72*Math.sign(facing));
    }
    ctx.restore();
  }

  function drawPlayer(ctx, player, phase, worldScale) {
    if(!hunterArt.idle.naturalWidth)return;
    const scale = depth(player.y/worldScale);
    ellipse(ctx,'#0b0917a6',player.x+4,player.y+2,30*scale,9*scale);
    ctx.save();
    if(player.health>0 && player.invulnerable>0)ctx.globalAlpha=.88+.12*Math.sin(phase*34);
    drawNewHunter(ctx,player,phase,scale);
    ctx.restore();
  }

  function drawWarning(ctx, enemy) {
    const attack=enemy.attack;
    if (enemy.mode==='stomp') {
      const target=attack || enemy;
      const radius=attack?.radius || stompRadius;
      const t=clamp(1-enemy.time/(attack?.windup || .83));
      circle(ctx,'#a8313840',target.x,target.y,radius);
      circle(ctx,'#f4754440',target.x,target.y,radius*t);
      ctx.beginPath();
      ctx.arc(target.x,target.y,radius,0,Math.PI*2);
      ctx.lineWidth=2.6;
      ctx.strokeStyle='#f9a279';
      ctx.stroke();
      return;
    }
    if(enemy.mode==='shock' && attack) {
      const target=attack;
      const t=clamp(1-enemy.time/attack.duration);
      const radius=window.HuntEncounters.shockRadius(attack,enemy.time);
      circle(ctx,'#d75d3430',target.x,target.y,radius);
      ctx.save();
      ctx.globalAlpha=1-t*.65;
      ctx.beginPath();
      ctx.arc(target.x,target.y,radius,0,Math.PI*2);
      ctx.lineWidth=6-3*t;
      ctx.strokeStyle='#ffe0a7';
      ctx.stroke();
      ctx.restore();
      return;
    }
    if(enemy.mode==='beam' && attack){
      const start=[attack.x,attack.y-18];
      const end=[attack.endX,attack.endY-18];
      const glow=Math.sin(clamp(1-enemy.time/attack.duration)*Math.PI);
      line(ctx,'#75234a82',attack.radius*2+9,[start,end]);
      line(ctx,'#dc6395cf',7+glow*7,[start,end]);
      line(ctx,'#fff0cc',2.5+glow*4,[start,end]);
      for(let i=1;i<6;i++){
        const p=i/6;
        const x=start[0]+(end[0]-start[0])*p;
        const y=start[1]+(end[1]-start[1])*p;
        const spark=5+13*glow;
        line(ctx,'#f9b6cf',1.6,[[x-8,y-spark],[x+1,y-2],[x+9,y+spark]]);
      }
      return;
    }
    if (enemy.mode === 'windup') {
      if (attack?.kind !== 'evade' && attack?.length > 0) {
        const ray=[[attack.x,attack.y],[attack.endX,attack.endY]];
        const urgency=clamp(1-enemy.time/attack.windup);
        ctx.save();
        ctx.globalAlpha=.68+.32*urgency;
        line(ctx,'#421a2788',attack.radius*2,ray);
        line(ctx,attack.kind==='beam' ? '#ce70ad78' : '#e35b4f64',attack.radius*2-4,ray);
        line(ctx,'#ffc493be',2.2+urgency*1.4,ray);
        ctx.restore();
      }
    }
  }

  function beastMotion(enemy,phase,prime,flight,armoured) {
    const {kind,mode,modeAge,moving,stride,attack}=enemy;
    if(enemy.hp<=0)return ['dead',posePair('fall','down',ease((phase-enemy.deadAt-.12)/.24))];
    if(enemy.flash>.095 && !armoured)return ['hit',{hit:1}];
    if(mode==='stomp' && flight>.24)return [mode,posePair('brace','strike',ease((flight-.24)/.3))];
    if(mode==='windup' || mode==='stomp')return [mode,posePair('windup','brace',ease((prime-.39)/.38))];
    if(mode==='charge'){
      const progress=attack?.length?attack.travelled/attack.length:0;
      return [mode,posePair('strike','follow',ease((progress-.62)/.36))];
    }
    if(mode==='shock' || mode==='beam'){
      const hold=mode==='beam'?.26:.045;
      return [mode,posePair('strike','follow',ease((modeAge-hold)/.15))];
    }
    if(mode==='recover')return [mode,posePair('follow','idle',ease((modeAge-.045)/.24))];
    if(moving)return ['travel',gaitPoses(walkPoses,stride/(kind==='rabbit'?8.1:11))];
    return ['idle',posePair('idle','breathe',ease((Math.sin(phase*2.8+enemy.baseX)-.07)/.62))];
  }

  function drawAnimal(ctx, enemy, phase, worldScale) {
    const {kind,boss,mode,moving,stride,modeAge}=enemy;
    const model = kinds[kind];
    const scale=depth(enemy.y/worldScale)*(boss && kind!=='warden'?1.41:1);
    const spriteHeight=model.height*scale;
    const charging=mode==='charge';
    const winding=mode==='windup'||mode==='stomp';
    const striking=mode==='shock'||mode==='beam';
    const step=Math.sin(stride);
    const legFrame=step>.26?'stride1':step<-.26?'stride2':'idle';
    const armoured=boss && (winding || charging || striking);
    const prime=winding ? clamp(1-enemy.time/(enemy.attack?.windup || .78)) : 0;
    const dead=enemy.hp<=0;
    const flight=mode==='stomp'?clamp((prime-.31)/.69):0;
    const [key,sample]=beastMotion(enemy,phase,prime,flight,armoured);
    const poses=setMotionPose(enemy,key,sample);
    const pose=Object.entries(poses).reduce((best,entry)=>entry[1]>best[1]?entry:best,['idle',0])[0];
    const oldPose=dead||pose==='hit'?'hit':pose==='windup'||pose==='brace'?'windup':
      pose==='strike'||striking?'strike':moving||charging?legFrame:'idle';
    const fallback=kind==='warden'?'boar':kind;
    const fallbackFrame=oldPose==='hit'?fallback+'-hit':oldPose.startsWith('stride')||oldPose==='strike'?fallback+'-run':fallback;
    const bank=kind==='boar'&&boss&&eliteBoarArt.idle.naturalWidth?eliteBoarArt:beastArt[kind];
    const art=bank[pose];
    const image=art?.naturalWidth?art:bestiary[kind][oldPose]?.naturalWidth?bestiary[kind][oldPose]:actors[fallbackFrame];
    const look=Math.abs(enemy.dx)>.13?Math.sign(enemy.dx):enemy.turnTo||1;
    const facing=facingDirection(enemy,look);
    const gait=(poses.walk1||0)+(poses.walk2||0)+(poses.walk3||0);
    const bob=(1-gait)*(poses.breathe||0)*1.4+gait*Math.abs(step)*2.8;
    const rushLift=charging?Math.sin(clamp(modeAge/.29)*Math.PI)*(kind==='rabbit'?20:kind==='eel'?8:10):0;
    const lift=rushLift+Math.sin(flight*Math.PI)*(kind==='warden'?48:kind==='boar'?36:25);
    const flyingX=ease(flight)*(enemy.attack?.x-enemy.x || 0);
    const flyingY=ease(flight)*(enemy.attack?.y-enemy.y || 0);
    const settle=mode==='recover'?Math.max(0,1-modeAge*5):0;
    const sink=dead?clamp((phase-enemy.deadAt)*4):0;
    ctx.save();
    ctx.globalAlpha=enemy.reveal;
    ellipse(ctx,'#0b0917a6',enemy.x+flyingX+2,enemy.y+flyingY+4,(model.size+4)*scale*(1-lift*.006),9*scale);
    if(!dead && charging && kind==='eel'){
      ctx.save();
      ctx.globalAlpha=.56+.18*Math.sin(stride);
      line(ctx,'#90cad2',2.8,[[enemy.x-enemy.dx*64,enemy.y-enemy.dy*64],
        [enemy.x-enemy.dx*38+enemy.dy*9,enemy.y-enemy.dy*38-enemy.dx*9],[enemy.x,enemy.y]]);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(enemy.x+flyingX,enemy.y+flyingY-bob-lift);
    const tilt=.09*(poses.strike||0)-.085*(poses.windup||0)-.036*(poses.brace||0)-.05*settle+sink*.17;
    ctx.rotate(tilt*Math.sign(facing));
    ctx.scale(1+(settle*.06+sink*.12+prime*.08),1-(settle*.08+sink*.29+prime*.05));
    if(dead)ctx.globalAlpha=.8;
    if(art?.naturalWidth)drawPose(ctx,poses,bank,0,0,spriteHeight,facing);
    else drawSprite(ctx,image,0,0,spriteHeight,facing);
    if(armoured && enemy.flash>.10){
      ctx.globalAlpha*=Math.min(.48,(enemy.flash-.10)*5);
      ctx.globalCompositeOperation='screen';
      if(art?.naturalWidth)drawPose(ctx,poses,bank,0,0,spriteHeight,facing);
      else drawSprite(ctx,image,0,0,spriteHeight,facing);
    }
    ctx.restore();
    if (boss && !dead && (enemy.alerted || enemy.flash>0)) {
      const barWidth=118;
      const y=enemy.y-spriteHeight-24;
      ctx.fillStyle='#1b1422';
      ctx.fillRect(enemy.x-barWidth/2,y,barWidth,5);
      ctx.fillStyle=winding?'#ffba62':'#f27364';
      ctx.fillRect(enemy.x-barWidth/2,y,barWidth*enemy.hp/enemy.maxHp,5);
      label(ctx,enemy.name,enemy.x,y-12,13,'#ffe2b4',650,'center');
    }
    ctx.restore();
  }

  const lootImages = Object.fromEntries(Object.entries({
    boar: "boar-meat.svg", rabbit: "loot-rabbit.svg", eel: "loot-eel.svg"
  }).map(([kind, file]) => {
    const image = typeof Image === 'function' ? new Image() : null;
    if (image) image.src = 'art/' + file;
    return [kind, image];
  }));

  function drawLoot(ctx, item, time) {
    const y = item.y - 8 - Math.sin(time * 5 + item.x) * 4;
    const model = kinds[item.kind] ?? materials[item.kind];
    ellipse(ctx, '#181221ba', item.x, item.y + 5, 20, 7);
    poly(ctx, '#170f1d', [[item.x - 19, y], [item.x - 11, y - 10], [item.x + 5, y - 12], [item.x + 18, y - 4], [item.x + 17, y + 5], [item.x - 5, y + 9]]);
    const icon = lootImages[item.kind];
    if (item.kind === 'bone') {
      line(ctx, '#5b3d34', 12, [[item.x - 12, y + 4], [item.x + 10, y - 8]]);
      line(ctx, model.color, 6, [[item.x - 12, y + 4], [item.x + 10, y - 8]]);
      for (const [x, by] of [[-13, 1], [-11, 7], [9, -11], [12, -6]]) circle(ctx, model.color, item.x + x, y + by, 4);
    } else if (icon?.complete && icon.naturalWidth) ctx.drawImage(icon, item.x - 21, y - 12, 42, 27);
    else poly(ctx, model?.color || '#d9af7e', [[item.x - 15, y - 1], [item.x - 8, y - 8], [item.x + 5, y - 8], [item.x + 14, y - 3], [item.x + 11, y + 3], [item.x - 6, y + 5]]);
    poly(ctx, '#ffe19e', [[item.x, y - 19], [item.x + 2, y - 15], [item.x + 6, y - 13], [item.x + 2, y - 11], [item.x, y - 7], [item.x - 2, y - 11], [item.x - 6, y - 13], [item.x - 2, y - 15]]);
  }

  function drawGauge(ctx, health, readiness) {
    ctx.save();
    ctx.translate(width / 2, 670);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      poly(ctx, '#140d1b', [[28, -20], [174, -20], [184, -10], [194, -1], [184, 9], [174, 19], [28, 19]]);
      poly(ctx, '#f2c37e', [[29, -17], [169, -17], [184, -3], [182, 4], [169, 17], [29, 17]]);
      poly(ctx, '#492b31', [[31, -13], [165, -13], [176, 0], [165, 13], [31, 13]]);
      const capacity = side < 0 ? health : readiness;
      const fill = side < 0 ? '#ae203e' : '#79ae48';
      const low = side < 0 ? '#391324' : '#233623';
      poly(ctx, low, [[33, -10], [160, -10], [170, 0], [160, 10], [33, 10]]);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = fill;
      const fillWidth = 139 * Math.max(0, Math.min(1, capacity));
      ctx.fillRect(side < 0 ? 172 - fillWidth : 31, -10, fillWidth, 20);
      ctx.globalAlpha = Math.min(0.37, capacity);
      poly(ctx, side < 0 ? '#e74b54' : '#a9cd60', [[35, -10], [165, -10], [168, -7], [104, -7], [81, -1], [64, -3]]);
      poly(ctx, side < 0 ? '#4e0d24' : '#379359', [[36, -9], [48, -10], [72, 10], [36, 10]]);
      ctx.restore();
      poly(ctx, '#f7c985', [[181, -11], [191, 0], [181, 11], [171, 0]]);
      poly(ctx, '#1c1522', [[181, -5], [186, 0], [181, 5], [176, 0]]);
      ctx.restore();
    }

    const portrait = knownHunter();
    poly(ctx, '#171120', [[-46, -1], [-33, -31], [12, -40], [34, -29], [44, 0], [31, 25], [1, 43], [-28, 28]]);
    poly(ctx, '#e4a669', [[-43, 0], [-31, -28], [12, -37], [32, -26], [40, 1], [27, 22], [0, 39], [-26, 25]]);
    poly(ctx, '#261622', [[-39, 1], [-28, -25], [11, -33], [28, -23], [36, 1], [24, 19], [0, 35], [-22, 22]]);
    if (portrait?.naturalWidth) {
      ctx.save();
      poly(ctx, '#26162200', [[-45, -34], [-48, -60], [-31, -73], [9, -74], [36, -62],
        [46, -46], [35, -25], [36, 1], [24, 19], [0, 35], [-22, 22], [-39, 1]]);
      ctx.clip();
      const cropHeight=portrait.naturalHeight*.41;
      const cropWidth=cropHeight*87/102;
      const cropLeft=portrait.naturalWidth*.55-cropWidth/2;
      ctx.drawImage(portrait,cropLeft,0,cropWidth,cropHeight,-45,-70,87,102);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSkillBadge(ctx,x,y,capacity,kind) {
    const ready = capacity >= .999;
    const gold = ready ? '#ffd28d' : '#876245';
    ctx.save();
    ctx.translate(x,y);
    poly(ctx,'#201825',[[-23,-14],[-13,-23],[13,-23],[23,-14],[23,14],[13,23],[-13,23],[-23,14]]);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = ready ? '#ffd99b' : '#9d795b';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    if(kind==='parry'){
      poly(ctx,gold,[[-12,-10],[10,-10],[15,-6],[14,3],[6,12],[-4,11],[-12,4]]);
      line(ctx,'#382333',2.7,[[-8,-7],[7,-7],[10,0],[3,7]]);
    }else if (kind === 'whirlwind') {
      ctx.beginPath();
      ctx.ellipse(0,0,13,9,-.34,.2,Math.PI*1.87);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0,0,7,5,-.34,Math.PI*.72,Math.PI*2.38);
      ctx.stroke();
    }else if(kind==='crosscut'){
      line(ctx,gold,3,[[-13,8],[10,-13]]);
      line(ctx,gold,3,[[13,8],[-10,-13]]);
    }else {
      poly(ctx,gold,[[-10,8],[-13,5],[7,-15],[13,-13],[13,-7],[-7,12]]);
      line(ctx,gold,3,[[-13,1],[0,14]]);
    }
    ctx.fillStyle='#3d2a35';
    ctx.fillRect(-13,16,26,2);
    ctx.fillStyle=gold;
    ctx.fillRect(-13,16,26*capacity,2);
    ctx.restore();
  }

  function playTone(audio, from, to, duration, gain, type = 'triangle') {
    if (!audio || audio.state !== 'running') return;
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    const start = audio.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    volume.gain.setValueAtTime(gain, start);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
    oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
  }

  function start(canvas, {
    zone:zoneIndex=0, weapon=0, loadout={}, hunterRank=1, onLoot, onInventory, onOpenBag, onReturn, onProgress, muted=false, isPaused=()=>false,
  } = {}) {
    zoneIndex = Math.min(zones.length - 1, Math.max(0, Math.floor(Number(zoneIndex)) || 0));
    const zone = zones[zoneIndex];
    const resolution=window.CanvasResolution.mount(canvas,width,height);
    const ctx=resolution.ctx;
    const terrain = backgrounds[zoneIndex];
    const exit = { x: zone.exit[0], y: zone.exit[1] };
    const selectedWeapon=['twin','skillet','bellTwin'].includes(loadout.weapon)?loadout.weapon:'cleaver';
    const paired=selectedWeapon==='twin'||selectedWeapon==='bellTwin';
    const growthRank=Math.min(5,Math.max(1,Math.floor(Number(hunterRank))||1));
    const rankSkill=spec=>({...spec,cooldown:spec.cooldown*(growthRank>=4?.9:1),
      damage:spec.damage+Number(growthRank>=5)});
    const rankedSkills=Object.fromEntries(Object.entries(skills).map(([id,spec])=>[id,rankSkill(spec)]));
    const weaponSpecial=selectedWeapon==='bellTwin' ? {...twinSpecial,damage:twinSpecial.damage+1} :
      paired ? twinSpecial : selectedWeapon==='skillet' ? skilletSpecial : skills.whirlwind;
    const primary=rankSkill(weaponSpecial);
    const healthMax=5+Number(loadout.coat==='ashcoat')+Number(growthRank>=3);
    const dodgeCooldown=loadout.boots==='greaves'?.60:dodge.cooldown;
    const player = {
      x: zone.spawn[0], y: zone.spawn[1], aimX: 1, aimY: 0, facing: 1, health:healthMax, moving: false,
      swing: null, dash: null, invulnerable: 0, counter: 0, helmGuard:loadout.head==='hornhelm',
      loadout:{...loadout,weapon:selectedWeapon},drinking:0,stride:0,stagger:0,
    };
    const camera = {
      x:clamp(player.x-width*.5,0,zone.width-width),
      y:clamp(player.y-height*.5,0,zone.height-height),lookX:0,lookY:0,
      previousX:player.x,previousY:player.y,
    };
    const minimap={x:width-200,y:26,width:180,height:122,overview:false};
    function updateMinimap(){
      const availableWidth=minimap.width-18,availableHeight=minimap.height-18;
      const viewWidth=minimap.overview?zone.width:Math.min(zone.width,width*1.5);
      const viewHeight=minimap.overview?zone.height:viewWidth*availableHeight/availableWidth;
      minimap.worldX=minimap.overview?0:clamp(player.x-viewWidth/2,0,Math.max(0,zone.width-viewWidth));
      minimap.worldY=minimap.overview?0:clamp(player.y-viewHeight/2,0,Math.max(0,zone.height-viewHeight));
      minimap.worldWidth=viewWidth;minimap.worldHeight=viewHeight;
      minimap.scale=Math.min(availableWidth/viewWidth,availableHeight/viewHeight);
      minimap.mapWidth=viewWidth*minimap.scale;
      minimap.mapHeight=viewHeight*minimap.scale;
      minimap.left=minimap.x+(minimap.width-minimap.mapWidth)/2;
      minimap.top=minimap.y+(minimap.height-minimap.mapHeight)/2;
    }
    updateMinimap();
    const mapPoint=(x,y,padding=0)=>({
      x:minimap.left+clamp((x-minimap.worldX)*minimap.scale,padding,minimap.mapWidth-padding),
      y:minimap.top+clamp((y-minimap.worldY)*minimap.scale,padding,minimap.mapHeight-padding),
    });
    const onLocalMap=point=>point.x>=minimap.worldX&&point.x<=minimap.worldX+minimap.worldWidth&&
      point.y>=minimap.worldY&&point.y<=minimap.worldY+minimap.worldHeight;
    const knownMapEnemies=new Map(),knownMapResources=new Set();
    const bagHUD={x:width/2+324,y:650,width:104,height:40};
    const level = Number(weapon);
    const bladeLevel = Number.isFinite(level) ? Math.max(0, level) : 0;
    const collected = { boar:0,rabbit:0,eel:0,bone:0,ore:0,herb:0,horn:0,bellShard:0,boss:false };
    const capacity=loadout.belt==='forageBelt'?24:18;
    const packing=window.GearPacking?.create(capacity);
    let tonics=1+Number(loadout.belt==='forageBelt')+Number(growthRank>=2);
    const resources = [
      ...trace(zone.ore||[],zone.scale).map(([x,y],i)=>({x,y,kind:'ore',amount:i===0?1:2})),
      ...trace(zone.herbs||[],zone.scale).map(([x,y])=>({x,y,kind:'herb',amount:1})),
    ];
    const enemies = [...zone.spawns, zone.target].map(([kind, x, y, name, traits], i) => {
      x = traceX(x,zone.scale);
      y = traceY(y,zone.scale);
      const boss = Boolean(name);
      const concealed=traits?.cover===true;
      const maxHp = boss ? (zoneIndex===0 ? 16 : 12+zoneIndex*3) : kinds[kind].hp;
      return { kind, boss, name, x, y, baseX: x, baseY: y, dx: i % 2 ? -1 : 1,
        dy:0,mode:'wander',time:i/7,hp:maxHp,maxHp,flash:0,strikes:0,stride:0,modeAge:0,moving:false,loot:[],
        reveal:concealed?0:1,discovered:!concealed,trackDistance:0,trackLeft:false };
    });
    const keys = new Set();
    const particles = [];
    const freshTracks=[];
    const hitEffects = [];
    const cooldowns = {dash: 0, whirlwind: 0, cleave: 0};
    const attackKeys = {Space:'light', KeyJ:'light', KeyQ:'whirlwind', KeyR:'cleave'};
    const boundKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyF', 'KeyM', 'ShiftLeft', 'ShiftRight', ...Object.keys(attackKeys)]);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let frame;
    let audio;
    const soundUntil=new Map();
    let combatUntil=0,lastMusicState='';
    let stopped = false;
    let fallen = false;
    let attackInput = null;
    let dodgeInput = 0;
    let comboStep = 0;
    let comboUntil = 0;
    let hitStop = 0;
    let shake = 0;
    let fallTime = 0;
    let elapsed = 0;
    let progressDistance=0;
    let nextItemId=1;
    let fieldFeedback=null;
    let lastTime = performance.now();
    const previousCursor = canvas.style.cursor;

    function unlockAudio() {
      if(window.GameAudio){window.GameAudio.unlock?.();return;}
      if (muted || audio?.state === 'running') return;
      if (!audio && (window.AudioContext || window.webkitAudioContext)) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        audio = new Audio();
      }
      if (audio?.state === 'suspended') audio.resume().catch(() => {});
    }

    function combatSound(name,options={},source=player) {
      if(stopped || isPaused()&&!['pickup','loot'].includes(name))return;
      const remote=source!==player;
      if(remote && distance(player,source)>570)return;
      const gap={hitFlesh:.045,hitArmor:.045,critical:.09,monsterAttack:.12,monsterDeath:.07,eliteDeath:.25,pickup:.075}[name]||0;
      if((soundUntil.get(name)??-Infinity)>elapsed)return;
      soundUntil.set(name,elapsed+gap);
      const pan=clamp((source.x-player.x)/460,-.8,.8);
      const intensity=(remote?clamp(1-distance(player,source)/900,.45,1):1)*(options.intensity??1);
      if(window.GameAudio?.sfx){
        window.GameAudio.sfx(name,{...options,pan,intensity});return;
      }
      // Older packaged shells can still play a single fallback voice.
      const legacy={swingLight:[225,156,.11,.026],swingHeavy:[170,65,.17,.045],
        skillWhirl:[406,650,.18,.043],skillDash:[470,150,.16,.043],parry:[360,833,.14,.075],
        hitFlesh:[147,43,.16,.079],hitArmor:[480,142,.10,.063],critical:[170,43,.20,.089],
        dodge:[265,720,.09,.042],playerHurt:[121,46,.27,.09,'sawtooth'],
        monsterAttack:[108,47,.22,.045],monsterDeath:[125,43,.20,.045],eliteDeath:[240,536,.28,.055],
        pickup:[440,820,.15,.05],loot:[360,600,.12,.035],potion:[492,628,.22,.062]};
      if(!muted && legacy[name])playTone(audio,...legacy[name]);
    }
    function updateCombatMusic() {
      const threat=enemies.filter(enemy=>enemy.hp>0&&enemy.discovered&&distance(player,enemy)<430&&
        (['windup','charge','stomp','shock','beam'].includes(enemy.mode)||
          enemy.boss&&enemy.alerted&&distance(player,enemy)<340));
      if(threat.length)combatUntil=Math.max(combatUntil,elapsed+4);
      const combat=!fallen&&elapsed<combatUntil;
      const boss=combat&&enemies.some(enemy=>enemy.boss&&enemy.hp>0&&enemy.discovered&&
        distance(player,enemy)<540&&(enemy.alerted||threat.includes(enemy)));
      const key=String(combat)+':'+String(boss);
      if(key===lastMusicState)return;
      lastMusicState=key;window.GameAudio?.setScene?.('hunt',{combat,boss});
    }
    function swingSound(attack) {
      const kind=attack.spec.kind;
      const name=kind==='whirlwind'?'skillWhirl':kind==='crosscut'?'skillDash':
        kind==='parry'?'parry':kind==='cleave'||attack.spec.power>1||selectedWeapon==='skillet'?'swingHeavy':'swingLight';
      combatSound(name,{intensity:attack.spec.power>1?1.18:1,variant:selectedWeapon});
    }

    function move(actor, dx, dy, radius) {
      if (insideFloor(zone, actor.x + dx, actor.y, radius)) actor.x += dx;
      if (insideFloor(zone, actor.x, actor.y + dy, radius)) actor.y += dy;
    }

    function burst(x, y, color, count = 8) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 35 + Math.random() * 122;
        particles.push({ x, y, color, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed, life: 0.32 + Math.random() * 0.28 });
      }
    }

    const inPickupRange=target=>distance(player,target)<72;
    const nearbyResources=()=>[...resources.filter(node=>node.amount>0),
      ...enemies.filter(enemy=>enemy.loot.length)].filter(inPickupRange)
        .sort((a,b)=>distance(player,a)-distance(player,b));
    const lootAt=node=>node.loot || [node];
    const fieldInventory=()=>({...collected,capacity,tonic:tonics,tonics,
      packing:packing&&window.GearPacking.snapshot(packing)});
    function arrangePack(id,index,turns){
      if(!packing||!isPaused()||fallen||stopped)return null;
      return window.GearPacking.place(packing,id,index,turns)?fieldInventory():null;
    }
    function packCount() {
      return Object.entries(collected).reduce((sum,[kind,amount])=>sum+(kind==='boss'?0:amount),0);
    }
    function transfer(node,id,placement) {
      const available=lootAt(node);
      if(!fallen && !stopped && inPickupRange(node)){
        let room=packing?Infinity:capacity-packCount();
        let received=false;
        for(const item of available) {
          if(room<=0)break;
          if(item.id!==id && id!=='all')continue;
          const amount=Math.min(room,item.amount);
          const count=packing
            ? placement
              ? window.GearPacking.insertAt(packing,item.kind,amount,placement.index,placement.turns)
              : window.GearPacking.insert(packing,item.kind,amount)
            : amount;
          collected[item.kind]+=count;
          item.amount-=count;
          room-=count;
          received ||= count>0;
        }
        if(node.loot)node.loot=available.filter(item=>item.amount>0);
        if(received){
          burst(node.x,node.y-10,'#ffd28b',7);
          combatSound('pickup',{variant:node.kind||'loot'},node);
        }
        onInventory?.(fieldInventory());
      }
      return {items:lootAt(node).filter(item=>item.amount>0).map(item=>({...item})),fieldInventory:fieldInventory()};
    }

    function openLoot(node) {
      if(onLoot){
        blur();
        const items=lootAt(node).map(item=>({...item}));
        const place=packing?(id,index,turns)=>transfer(node,id,{index,turns}):null;
        combatSound('loot',{intensity:.65},node);
        onLoot(items,id=>transfer(node,id),fieldInventory(),place);
      } else {
        transfer(node,'all');
      }
    }

    function interact() {
      if (fallen) return;
      if(distance(player,exit)<=52){attemptExit();return;}
      const target=nearbyResources()[0];
      if(target)openLoot(target);
      else attemptExit();
    }
    resources.forEach(node=>node.id=nextItemId++);

    function startStrike(kind, targetDirection) {
      attackInput = null;
      if (targetDirection) setAim(targetDirection.x,targetDirection.y);
      const inCombo = kind === 'light';
      if (elapsed > comboUntil || !inCombo) comboStep = 0;
      let spec = inCombo ? lightCombo[comboStep] : kind==='whirlwind' ? primary : rankedSkills[kind];
      if(inCombo && paired){
        spec={...spec,windup:spec.windup*.79,contact:spec.contact*.9,
          reach:spec.reach-9,halfAngle:spec.halfAngle+.17,step:spec.step+9};
      }else if(inCombo && selectedWeapon==='skillet'){
        spec={...spec,windup:spec.windup+.045,recovery:spec.recovery+.034,
          reach:spec.reach-16,force:spec.force+8,damage:spec.damage+1};
      }
      if (inCombo) {
        comboStep = (comboStep + 1) % lightCombo.length;
        comboUntil = elapsed + .58;
      } else {
        cooldowns[kind] = spec.cooldown;
      }
      const counter = inCombo && player.counter > 0;
      if (counter) player.counter = 0;
      player.swing = {
        age:0,spec,reach:spec.reach+bladeLevel*(inCombo?5:3)+(kind==='cleave'&&loadout.arms==='grip'?8:0),
        active:false, hit:new Set(), lastProgress:0, reflected:false,soundPlayed:false,
        aimX: player.aimX, aimY: player.aimY, facing: player.facing,
        direction: Math.atan2(player.aimY,player.aimX), counter,
      };
      if(kind==='whirlwind')onProgress?.('skill',{kind});
      if(spec.kind==='parry'){swingSound(player.swing);player.swing.soundPlayed=true;}
    }

    function landStrike(swing, progress) {
      const { x, y } = player;
      const {spec,reach,counter}=swing;
      const angleFrom=bladeAngle(swing,swing.lastProgress);
      const angleTo=bladeAngle(swing,progress);
      const direction=(angleFrom+angleTo)/2;
      const aimX=Math.cos(direction),aimY=Math.sin(direction);
      const halfAngle=Math.max(.024,Math.abs(angleFrom-angleTo)*.5);
      const radius=contactReach(spec,reach,progress);
      swing.lastProgress=progress;
      const power = Math.min(3,spec.power + Number(counter));
      let landed = 0,armouredHits=0,contactEnemy=null;
      const damage = spec.damage + Math.floor(bladeLevel / 2) + Number(counter);
      for (const enemy of enemies) {
        if (enemy.hp <= 0 || !enemy.discovered || swing.hit.has(enemy)) continue;
        const dx = enemy.x - x;
        const dy = enemy.y - y;
        if (!strikeTouches(dx,dy,aimX,aimY,radius,halfAngle,enemy.boss?27:15)) continue;
        const checks=Math.ceil(Math.hypot(dx,dy)/13);
        let blocked=false;
        for(let i=1;i<checks && !blocked;i++){
          blocked=zone.solids.some(solid=>isInside(x+dx*i/checks,y+dy*i/checks,solid));
        }
        if(blocked)continue;
        swing.hit.add(enemy);
        landed++;
        if(enemy.kind==='warden'||enemy.kind==='rabbit'||enemy.boss&&enemy.kind==='boar')armouredHits++;
        contactEnemy??=enemy;
        combatUntil=Math.max(combatUntil,elapsed+4);
        const length = Math.hypot(dx,dy) || 1;
        enemy.hp -= damage;
        enemy.flash = .19;
        const bossMayFlinch=enemy.boss && enemy.mode!=='recover' && (swing.reflected ||
          (enemy.mode==='wander' && power>=2 && elapsed>=(enemy.balanceUntil??0)));
        if (!enemy.boss || bossMayFlinch || enemy.mode==='recover') {
          const force = spec.force * (enemy.boss ? .28 : 1);
          enemy.recoil={dx:dx/length,dy:dy/length,force,age:0};
        }
        const contactY=enemy.y-18-(kinds[enemy.kind].height-85)*.2;
        // The hit effect draws its center 23 pixels above its supplied origin.
        hitEffects.push({x:enemy.x-dx/length*8,y:contactY+23,power,age:0});
        burst(enemy.x,contactY,power > 1 ? '#f9c578' : kinds[enemy.kind].color, 5+3*power);
        if (enemy.hp <= 0) {
          dropEnemy(enemy);
        } else if (!enemy.boss || bossMayFlinch) {
          enemy.mode = 'recover';
          enemy.modeAge=0;
          enemy.time = enemy.boss ? .19+power*.04 : .28+power*.13;
          if(enemy.boss)enemy.balanceUntil=elapsed+.9;
          enemy.attack = null;
        }
      }
      if (!landed) return;
      onProgress?.('attack-hit',{enemyKind:contactEnemy?.kind});
      hitStop = .010 + power*.010;
      shake = Math.min(6,1.6*power+landed*.45);
      combatSound(armouredHits>landed/2?'hitArmor':'hitFlesh',{intensity:.8+power*.18,variant:selectedWeapon,material:armouredHits>landed/2?'shell':'flesh'},contactEnemy);
      if(counter)combatSound('critical',{intensity:1.18},contactEnemy);
    }

    function dropEnemy(enemy) {
      const first = !enemies.some(other => other !== enemy && !other.boss && other.kind === enemy.kind && other.deadAt!=null);
      const ingredient=enemy.kind==='warden'?'rabbit':enemy.kind;
      enemy.deadAt=elapsed;
      enemy.mode='recover';
      enemy.modeAge=0;
      enemy.attack=null;
      enemy.moving=false;
      combatSound(enemy.boss?'eliteDeath':'monsterDeath',{intensity:enemy.boss?1.25:.8,variant:enemy.kind},enemy);
      enemy.loot.push({id:nextItemId++,kind:ingredient,amount:enemy.boss?3:first?2:1});
      if (first || enemy.boss) {
        enemy.loot.push({id:nextItemId++,kind:'bone',amount:enemy.boss?2:1});
      }
      if (enemy.boss) {
        enemy.loot.push({id:nextItemId++,kind:'horn',amount:1});
        if(enemy.kind==='warden')enemy.loot.push({id:nextItemId++,kind:'bellShard',amount:1});
        collected.boss = true;
        fieldFeedback={text:enemy.name+' 已倒下',until:elapsed+2.8};
        onInventory?.(fieldInventory());
        burst(enemy.x,enemy.y-22,materials.bone.color,24);
        // The elite death cue already carries the loot reward accent.
      }
    }

    function setAim(x,y) {
      const length = Math.hypot(x,y);
      if (length < .0001) return;
      player.aimX = x/length;
      player.aimY = y/length;
      if (Math.abs(x) > .05) player.facing = Math.sign(x);
    }

    function startDodge(dx,dy) {
      dodgeInput = 0;
      cooldowns.dash = dodgeCooldown;
      player.swing = null;
      setAim(dx,dy);
      player.dash = {x:player.aimX,y:player.aimY,angle:Math.atan2(player.aimY,player.aimX),age:0,evaded:false};
      onProgress?.('dodge');
      burst(player.x,player.y,'#d3ad87',8);
      combatSound('dodge',{variant:selectedWeapon});
    }

    function finish() {
      if (stopped) return;
      cleanup();
      onReturn?.({ ...collected });
    }

    function attemptExit() {
      if (fallen) return;
      if (distance(player, exit) <= 128) finish();
    }

    function startTonic() {
      if(tonics<1 || player.health>=healthMax || player.drinking || player.swing || player.dash || fallen)return;
      player.drinking=.45;
      attackInput=null;
      dodgeInput=0;
      // Cork and swallow resolve only when the tonic actually completes.
    }

    function keydown(event) {
      if (event.defaultPrevented || isPaused() || fallen || !boundKeys.has(event.code)) return;
      event.preventDefault();
      unlockAudio();
      if (!event.repeat && !keys.has(event.code)) {
        const kind = attackKeys[event.code];
        if (kind && (kind === 'light' || cooldowns[kind] <= .23)) attackInput = {kind,until:elapsed+.23};
        if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') dodgeInput = elapsed+.15;
        if (event.code === 'KeyE') interact();
        if (event.code === 'KeyF') startTonic();
        if (event.code === 'KeyM') minimap.overview=!minimap.overview;
      }
      keys.add(event.code);
    }

    const keyup = event => keys.delete(event.code);
    const blur = () => {
      keys.clear();
      attackInput = null;
      dodgeInput = 0;
    };

    function canvasPoint(event) {
      const box = canvas.getBoundingClientRect();
      const x=(event.clientX-box.left)*width/box.width;
      const y=(event.clientY-box.top)*height/box.height;
      return {
        screenX:x,screenY:y,
        x:x+camera.x,y:y+camera.y,
      };
    }

    function pointerTarget(pointer) {
      if(pointer.screenX>=minimap.x&&pointer.screenX<=minimap.x+minimap.width&&
        pointer.screenY>=minimap.y&&pointer.screenY<=minimap.y+minimap.height)return 'minimap';
      if(onOpenBag&&pointer.screenX>=bagHUD.x&&pointer.screenX<=bagHUD.x+bagHUD.width&&
        pointer.screenY>=bagHUD.y&&pointer.screenY<=bagHUD.y+bagHUD.height)return 'bag';
      if(Math.abs(pointer.screenX-(width/2+274))<24 && Math.abs(pointer.screenY-670)<24)return 'tonic';
      if (distance(player,exit) <= 128 && distance(pointer,exit) < 30) return 'exit';
      const bait=nearbyResources().find(target=>{
        const dx=pointer.x-target.x-(target.loot?14:0);
        const dy=pointer.y-target.y+(target.loot?5:13);
        return Math.hypot(dx,dy)<31;
      });
      if(!bait)return '';
      const living=enemies.some(enemy=>{
        if(enemy.hp<=0 || !enemy.discovered)return false;
        const model=kinds[enemy.kind];
        return Math.hypot(pointer.x-enemy.x,(pointer.y-enemy.y+model.height*.29)*.9)<
          model.size*.72+(enemy.boss?9:0);
      });
      return living?'':bait;
    }

    function moveCursor(event) {
      const target=pointerTarget(canvasPoint(event));
      canvas.style.cursor = !isPaused() && target ? 'pointer' : previousCursor;
    }

    const leave = () => { canvas.style.cursor = previousCursor; };
    function click(event) {
      if (isPaused() || fallen || (event.button != null && event.button !== 0)) return;
      const pointer = canvasPoint(event);
      const target = pointerTarget(pointer);
      unlockAudio();
      if(target==='minimap'){minimap.overview=!minimap.overview;return;}
      if(target==='bag'){blur();onOpenBag?.();return;}
      if (target === 'exit') attemptExit();
      else if (target === 'tonic') startTonic();
      else if (target) openLoot(target);
      else attackInput = {kind:'light',until:elapsed+.23,direction:{x:pointer.x-player.x,y:pointer.y-player.y}};
    }

    function hurtPlayer(dx,dy,knockback) {
      if (player.dash) {
        if (!player.dash.evaded) {
          player.dash.evaded = true;
          player.counter = .95;
          hitEffects.push({x:player.x,y:player.y-16,power:1,age:0});
          combatSound('parry',{intensity:.72,variant:'evade'});
        }
        return false;
      }
      if (player.invulnerable > 0) return false;
      const guard=player.swing;
      if(guard?.spec.kind==='parry' && !guard.reflected &&
        guard.age>=guard.spec.windup && guard.age<guard.spec.windup+guard.spec.contact &&
        dx*guard.aimX+dy*guard.aimY<.25) {
        setAim(-dx,-dy);
        guard.direction=Math.atan2(player.aimY,player.aimX);
        guard.facing=player.facing;
        guard.aimX=player.aimX;
        guard.aimY=player.aimY;
        guard.reflected=true;
        guard.spec={...guard.spec,contact:.125};
        guard.age=guard.spec.windup;
        player.invulnerable=.24;
        hitEffects.push({x:player.x,y:player.y-12,power:2,age:0});
        combatSound('parry',{intensity:1.2,variant:'counter'});
        hitStop=.036;
        return false;
      }
      if(player.helmGuard){
        player.helmGuard=false;
        player.invulnerable=.48;
        burst(player.x,player.y-58,'#f8d49c',12);
        combatSound('hitArmor',{intensity:.92,variant:'helmet'});
        return false;
      }
      player.health -= 1;
      player.invulnerable = .86;
      player.stagger=.16;
      player.swing = null;
      player.drinking=0;
      attackInput = null;
      move(player,dx*knockback,dy*knockback,14);
      burst(player.x,player.y-18,'#e55d55',13);
      combatUntil=Math.max(combatUntil,elapsed+4);
      combatSound('playerHurt',{intensity:1.1});
      shake = Math.max(shake,3);
      if (player.health <= 0) {
        fallen = true;
        fallTime = .92;
        blur();
      }
      return true;
    }

    function enemyCue(kind,enemy=player) {
      if(kind!=='windup')combatUntil=Math.max(combatUntil,elapsed+4);
      combatSound('monsterAttack',{variant:kind,intensity:kind==='stomp'?1.25:kind==='windup'?.6:1,
        material:enemy.kind||'beast'},enemy);
    }

    const encounter = {
      player,exit,stompRadius,move,hurt:hurtPlayer,burst,cue:enemyCue,elapsed:0,data:null,
      canAttack(candidate) {
        const alreadyAttacking = enemies.filter(enemy=>enemy!==candidate && enemy.hp>0 &&
          ['windup','charge','stomp','shock','beam'].includes(enemy.mode) && enemy.attack?.kind!=='evade');
        return alreadyAttacking.length < 2;
      }
    };

    function updatePlayer(delta) {
      const oldX = player.x;
      const oldY = player.y;
      const rawX = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'));
      const rawY = Number(keys.has('ArrowDown') || keys.has('KeyS')) - Number(keys.has('ArrowUp') || keys.has('KeyW'));
      const length = Math.hypot(rawX,rawY) || 1;
      const dx = rawX / length;
      const dy = rawY / length;
      player.invulnerable = Math.max(0,player.invulnerable-delta);
      player.stagger=Math.max(0,player.stagger-delta);
      player.counter = Math.max(0,player.counter-delta);
      if (attackInput && attackInput.until < elapsed) attackInput = null;
      if (player.drinking>0){
        player.drinking=Math.max(0,player.drinking-delta);
        player.moving=false;
        if(player.drinking===0){
          player.health=Math.min(healthMax,player.health+2);
          tonics--;
          burst(player.x,player.y-42,'#b1d68a',17);
          combatSound('potion',{intensity:.85});
          onInventory?.(fieldInventory());
        }
        return;
      }

      const current = player.swing;
      if (!player.dash && dodgeInput > elapsed && cooldowns.dash <= 0 && (!current || current.spec.kind === 'light')) {
        startDodge(dx,dy);
      }
      if (player.dash) {
        const dashState = player.dash;
        const used = Math.min(delta,dodge.time-dashState.age);
        const speed = dodge.speed * (1 - dashState.age / dodge.time * .54);
        move(player,dashState.x*speed*used,dashState.y*speed*used,14);
        dashState.age += used;
        if (dashState.age >= dodge.time) player.dash = null;
        return;
      }

      const swing = player.swing;
      const mayChain = swing?.active && swing.spec.kind === 'light' &&
        swing.age >= swing.spec.windup+swing.spec.contact+(swing.hit.size ? 0 : swing.spec.recovery*.64);
      if (!swing || mayChain) {
        setAim(dx,dy);
        const queued = attackInput;
        if (queued && (queued.kind === 'light' || cooldowns[queued.kind] <= 0)) {
          startStrike(queued.kind,queued.direction);
        } else if (!queued && (keys.has('Space') || keys.has('KeyJ'))) {
          startStrike('light');
        }
      }

      const attack = player.swing;
      const speed = attack ? (attack.spec.kind === 'light' ? 170 : 111) : 271;
      move(player,dx*delta*speed,dy*delta*speed,14);
      if (attack) {
        const {spec} = attack;
        const before=attack.age;
        attack.age += delta;
        if(attack.age>=spec.windup && before<spec.windup+spec.contact &&
          (spec.kind!=='parry' || attack.reflected)){
          const progress=clamp((attack.age-spec.windup)/spec.contact);
          const previous=attack.lastProgress;
          const step=spec.step*((1-(1-progress)**2)-(1-(1-previous)**2));
          move(player,attack.aimX*step,attack.aimY*step,14);
          if(!attack.soundPlayed){swingSound(attack);attack.soundPlayed=true;}
          attack.active=true;
          landStrike(attack,progress);
        }
        if (attack.age >= spec.windup + spec.contact + spec.recovery) player.swing = null;
      }
      const moved=Math.hypot(player.x-oldX,player.y-oldY);
      if(moved>.02&&!document.hidden){
        progressDistance+=moved;
        if(progressDistance>=40){onProgress?.('move',{room:'hunt',distance:progressDistance});progressDistance=0;}
      }
      player.moving=moved>.12;
      if(player.moving && !attack){
        if(elapsed-(player.lastStepAt??-Infinity)>.27)player.stride=0;
        player.lastStepAt=elapsed;
        player.stride+=moved/16;
        player.stepDistance=(player.stepDistance||0)+moved;
        if(player.stepDistance>=62&&elapsed-(player.lastFootstepAt??-Infinity)>=.2){
          combatSound('footstepStone',{intensity:.65,material:zone.wind==='ruins'?'stone':'gravel'});
          player.stepDistance%=62;player.lastFootstepAt=elapsed;
        }
      }else if(!player.moving)player.stepDistance=0;
    }

    function update(delta) {
      shake = Math.max(0,shake-delta*41);
      for (const key of Object.keys(cooldowns)) cooldowns[key] = Math.max(0,cooldowns[key]-delta);
      if (fallen) {
        fallTime -= delta;
        if (fallTime <= 0) finish();
        return;
      }
      updateCombatMusic();
      if (hitStop > 0) {
        hitStop = Math.max(0,hitStop-delta);
        return;
      }
      updatePlayer(delta);
      encounter.elapsed = elapsed;
      for (const enemy of enemies) {
        if(enemy.recoil){
          const recoil=enemy.recoil;
          const before=clamp(recoil.age/.12);
          recoil.age+=delta;
          const after=clamp(recoil.age/.12);
          const push=recoil.force*((1-before)**2-(1-after)**2);
          move(enemy,recoil.dx*push,recoil.dy*push,18);
          if(after>=1)enemy.recoil=null;
        }
        if (fallen || enemy.hp <= 0) continue;
        if(!enemy.discovered){
          if(distance(player,enemy)>202)continue;
          enemy.discovered=true;
        }
        enemy.reveal=Math.min(1,enemy.reveal+delta*5);
        encounter.data = kinds[enemy.kind];
        const oldMode=enemy.mode;
        const oldX=enemy.x,oldY=enemy.y;
        window.HuntEncounters.update(enemy,delta,encounter);
        const moved=Math.hypot(enemy.x-oldX,enemy.y-oldY);
        enemy.modeAge=enemy.mode===oldMode ? enemy.modeAge+delta : 0;
        enemy.moving=moved>.12;
        enemy.stride+=moved/(enemy.kind==='rabbit'?5.9:8.2);
        enemy.trackDistance+=moved;
        if(zone.scale>1 && enemy.trackDistance>=40){
          enemy.trackDistance=0;
          enemy.trackLeft=!enemy.trackLeft;
          freshTracks.push({kind:enemy.kind,x:oldX,y:oldY,angle:Math.atan2(enemy.y-oldY,enemy.x-oldX),
            side:enemy.trackLeft?-1:1,age:0});
        }
        if(enemy.boss && distance(player,enemy)<(enemy.kind==='warden'?465:350))enemy.alerted=true;
      }
      for(let i=freshTracks.length-1;i>=0;i--){
        freshTracks[i].age+=delta;
        if(freshTracks[i].age>8)freshTracks.splice(i,1);
      }
      if(!onLoot)for(const enemy of enemies) {
        if(enemy.hp<=0 && enemy.loot.length && distance(player,enemy)<39)transfer(enemy,'all');
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.dx*delta;
        p.y += p.dy*delta;
        p.dy += 105*delta;
        p.life -= delta;
        if (p.life <= 0) particles.splice(i,1);
      }
      for (let i = hitEffects.length - 1; i >= 0; i--) {
        hitEffects[i].age += delta;
        if (hitEffects[i].age >= .25) hitEffects.splice(i,1);
      }
    }

    function drawMinimap() {
      updateMinimap();
      const inView=point=>point.x>=camera.x&&point.x<=camera.x+width&&
        point.y>=camera.y&&point.y<=camera.y+height;
      for(const node of resources)if(node.amount>0&&inView(node))knownMapResources.add(node);
      for(const enemy of enemies)if(enemy.discovered&&inView(enemy))
        knownMapEnemies.set(enemy,{x:enemy.x,y:enemy.y});
      const {left,top,mapWidth,mapHeight,scale}=minimap;
      ctx.save();
      panel(ctx,minimap.x,minimap.y,minimap.width,minimap.height,'#160e1bef');
      ctx.beginPath();
      ctx.rect(left,top,mapWidth,mapHeight);
      ctx.clip();
      ctx.fillStyle='#0a0810';
      ctx.fillRect(left,top,mapWidth,mapHeight);
      const mapPolygon=polygon=>polygon.map(([x,y])=>[left+(x-minimap.worldX)*scale,top+(y-minimap.worldY)*scale]);
      for(const polygon of zone.walkAreas){
        poly(ctx,'#6b3042',mapPolygon(polygon));
        ctx.strokeStyle='#b26159';ctx.lineWidth=.65;ctx.stroke();
      }
      for(const polygon of zone.solids){
        poly(ctx,'#201625',mapPolygon(polygon));
        ctx.strokeStyle='#9b5962';ctx.lineWidth=.65;ctx.stroke();
      }
      ctx.strokeStyle='#edc79070';ctx.lineWidth=.9;
      ctx.strokeRect(left+(camera.x-minimap.worldX)*scale,top+(camera.y-minimap.worldY)*scale,
        Math.min(width,zone.width-camera.x)*scale,Math.min(height,zone.height-camera.y)*scale);
      for(const node of knownMapResources){
        if(node.amount<=0||!onLocalMap(node))continue;
        const p=mapPoint(node.x,node.y,2);
        poly(ctx,node.kind==='herb'?'#a7bc75':'#96bec1',
          [[p.x-1.8,p.y],[p.x,p.y-2],[p.x+1.8,p.y],[p.x,p.y+2]]);
      }
      for(const [enemy,lastSeen] of knownMapEnemies){
        if(!enemy.discovered||enemy.hp<=0&&!enemy.loot.length||!onLocalMap(lastSeen))continue;
        const p=mapPoint(lastSeen.x,lastSeen.y,4);
        const radius=enemy.boss?3.6:2;
        poly(ctx,enemy.hp<=0?'#d4a469':'#ed6b78',
          [[p.x-radius,p.y],[p.x,p.y-radius],[p.x+radius,p.y],[p.x,p.y+radius]]);
        if(enemy.boss&&enemy.hp>0){
          ctx.strokeStyle='#ffd496';ctx.lineWidth=.9;ctx.stroke();
        }
      }
      const home=mapPoint(exit.x,exit.y,4);
      if(onLocalMap(exit)){
        poly(ctx,'#ffce84',[[home.x-3,home.y+3],[home.x-3,home.y-1],
          [home.x,home.y-4],[home.x+3,home.y-1],[home.x+3,home.y+3]]);
        ctx.fillStyle='#291825';ctx.fillRect(home.x-1,home.y,2,3);
      }else{
        ctx.save();ctx.translate(home.x,home.y);ctx.rotate(Math.atan2(exit.y-player.y,exit.x-player.x));
        poly(ctx,'#ffce84',[[4,0],[-3,-3],[-1,0],[-3,3]]);ctx.restore();
      }
      const me=mapPoint(player.x,player.y,5);
      const angle=Math.atan2(player.aimY,player.aimX);
      ctx.translate(me.x,me.y);ctx.rotate(angle);
      poly(ctx,'#1a111d',[[6,0],[-4,-4],[-2,0],[-4,4]]);
      poly(ctx,'#fff0bd',[[4.5,0],[-3,-2.8],[-1,0],[-3,2.8]]);
      ctx.restore();
      label(ctx,'M',minimap.x+minimap.width-5,minimap.y+minimap.height-4,9,'#d7ad7c',650,'right');
    }

    function drawBagHUD() {
      const used=packing?packing.slots.reduce((sum,slot)=>sum+slot.cells.length,0):packCount();
      const {x,y,width:w,height:h}=bagHUD;
      const gold=used>=capacity?'#ec9379':'#e4bb86';
      panel(ctx,x,y,w,h,'#211927de');
      poly(ctx,'#3c2532',[[x+7,y+13],[x+11,y+7],[x+24,y+7],[x+29,y+13],
        [x+30,y+31],[x+7,y+31]]);
      ctx.strokeStyle=gold;ctx.lineWidth=1.3;ctx.stroke();
      line(ctx,gold,1.5,[[x+13,y+7],[x+13,y+3],[x+23,y+3],[x+23,y+7]]);
      line(ctx,gold,1.1,[[x+8,y+17],[x+28,y+17],[x+25,y+26],[x+11,y+26],[x+8,y+17]]);
      label(ctx,used+'/'+capacity,x+65,y+20,13,gold,650,'center');
      ctx.fillStyle='#442a36';ctx.fillRect(x+41,y+29,w-50,3);
      ctx.fillStyle=gold;ctx.fillRect(x+41,y+29,(w-50)*clamp(used/capacity),3);
      label(ctx,'I',x+18,706,11,'#e3bc8c',700,'center');
    }

    function overlay() {
      drawMinimap();
      drawGauge(ctx,player.health/healthMax,1-cooldowns.dash/dodgeCooldown);
      drawSkillBadge(ctx,width/2-218,670,1-cooldowns.whirlwind/primary.cooldown,primary.kind);
      drawSkillBadge(ctx,width/2+218,670,1-cooldowns.cleave/rankedSkills.cleave.cooldown,'cleave');
      const flask=width/2+274;
      panel(ctx,flask-19,650,38,40,'#211927de');
      drawFlask(ctx,flask-4,670,.82,tonics>0);
      label(ctx,String(tonics),flask+12,678,12,'#e6c18d',650,'center');
      label(ctx,'Q',width/2-217,706,11,'#e3bc8c',700,'center');
      label(ctx,'R',width/2+217,706,11,'#e3bc8c',700,'center');
      label(ctx,'F',flask,706,11,'#e3bc8c',700,'center');
      drawBagHUD();
      if(fieldFeedback?.until>elapsed) {
        panel(ctx,width/2-101,29,202,34);
        label(ctx,fieldFeedback.text,width/2,46,15,'#ffd799',670,'center');
      }
      if (fallen) {
        ctx.fillStyle = '#140c1bc4';
        ctx.fillRect(0, 0, width, height);
      }
    }

    function draw() {
      const visibleTiles=terrain.filter(tile=>tile.image.naturalWidth && overlapsView(camera,tile.x,tile.y,tile.width,tile.height));
      const potentialLayers=zone.foreground.filter(layer=>overlapsView(camera,...layer.bounds));
      const inScene=(actor,left,above,w,h)=>overlapsView(camera,actor.x-left,actor.y-above,w,h);
      ctx.fillStyle = '#15101b';
      ctx.fillRect(0,0,width,height);
      ctx.save();
      ctx.translate(-camera.x,-camera.y);
      if (shake > 0 && !reducedMotion) {
        ctx.translate(Math.sin(elapsed*132)*shake,Math.cos(elapsed*109)*shake*.57);
      }
      drawTerrain(ctx,visibleTiles);
      if (!reducedMotion && visibleTiles.length) {
        drawHuntAmbience(ctx,zone,visibleTiles.includes(terrain[0])?terrain[0]:null,camera,elapsed);
      }
      for(const track of zone.tracks)if(inScene(track,14,14,28,28))drawTrack(ctx,track,.61);
      for(const track of freshTracks)if(inScene(track,14,14,28,28))drawTrack(ctx,track,.45*(1-track.age/8));
      if(inScene(exit,35,35,70,75))drawExit(ctx, exit, distance(player, exit) <= 128, elapsed);
      const nearby=nearbyResources()[0];
      for (const node of resources) {
        if(!inScene(node,44,60,88,100))continue;
        if(node.kind==='ore')drawOre(ctx,node,nearby===node,elapsed);
        else drawHerbs(ctx,node,nearby===node,elapsed);
      }
      for(const enemy of enemies)if(enemy.hp>0 && enemy.discovered)drawWarning(ctx,enemy);
      if (player.dash) {
        window.HuntEffects.dash(ctx,{x:player.x,y:player.y,angle:player.dash.angle,progress:player.dash.age/dodge.time});
      }
      const groundActors=enemies.filter(enemy=>enemy.discovered&&
        (enemy.hp>0||enemy.loot.length||elapsed-enemy.deadAt<.42)&&inScene(enemy,230,300,460,500));
      const layers=groundActors.concat(player,potentialLayers).sort((a,b)=>a.y-b.y);
      for(const actor of layers) {
        if(actor===player)drawPlayer(ctx,player,elapsed,zone.scale);
        else if(!actor.polygon)drawAnimal(ctx,actor,elapsed,zone.scale);
        else if(visibleTiles.length){
          ctx.save();
          ctx.beginPath();
          tracePolygon(ctx,actor.polygon);
          ctx.clip();
          drawTerrain(ctx,visibleTiles);
          ctx.restore();
        }
      }
      for(const enemy of enemies) {
        if(!enemy.loot.length||!inScene(enemy,25,55,90,110))continue;
        drawLoot(ctx,{x:enemy.x+14,y:enemy.y+7,kind:enemy.loot[0].kind},elapsed);
        if(enemy===nearby)drawUseKey(ctx,enemy.x+14,enemy.y+23);
      }
      drawStrike(ctx,player.swing,player);
      for (const p of particles) {
        ctx.globalAlpha = Math.min(1, p.life * 3);
        poly(ctx, p.color, [[p.x - 4, p.y + 1], [p.x + 1, p.y - 5], [p.x + 5, p.y - 1], [p.x + 1, p.y + 4]]);
      }
      ctx.globalAlpha = 1;
      for (const fx of hitEffects) window.HuntEffects.hit(ctx,{...fx,age:fx.age/.25});
      if (player.counter > 0) ellipse(ctx,'#ffe59755',player.x,player.y+2,27,8);
      ctx.restore();
      overlay();
    }

    function followPlayer(delta) {
      const dx=player.x-camera.previousX;
      const dy=player.y-camera.previousY;
      camera.previousX=player.x;
      camera.previousY=player.y;
      const limit=reducedMotion?0:64;
      const smooth=1-Math.exp(-delta*5.4);
      const leadX=clamp(dx/Math.max(.001,delta)*.27,-limit,limit);
      const leadY=clamp(dy/Math.max(.001,delta)*.24,-limit,limit);
      camera.lookX+=(leadX-camera.lookX)*smooth;
      camera.lookY+=(leadY-camera.lookY)*smooth;
      const aimX=clamp(player.x-width*.50+camera.lookX,0,zone.width-width);
      const aimY=clamp(player.y-height*.51+camera.lookY,0,zone.height-height);
      const follow=1-Math.exp(-delta*9.5);
      camera.x+=(aimX-camera.x)*follow;
      camera.y+=(aimY-camera.y)*follow;
    }

    function loop(time) {
      if (stopped) return;
      const delta = Math.min((time - lastTime) / 1000, 0.052);
      lastTime = time;
      if (isPaused()) {
        blur();
      } else {
        elapsed += delta;
        update(delta);
        followPlayer(delta);
      }
      if (!stopped) draw();
      if (!stopped) frame = requestAnimationFrame(loop);
    }

    function cleanup() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      resolution.destroy();
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', blur);
      canvas.removeEventListener('pointermove', moveCursor);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('click', click);
      canvas.style.cursor = previousCursor;
      if (audio && audio.state !== 'closed') audio.close().catch(() => {});
    }

    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', blur);
    canvas.addEventListener('pointermove', moveCursor);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('click', click);
    updateCombatMusic();
    frame = requestAnimationFrame(loop);
    draw();
    onInventory?.(fieldInventory(),arrangePack);
    return cleanup;
  }

  function paintEquipment(canvas, loadout) {
    const draw=()=>{
      const ctx=canvas.getContext('2d');
      const x=canvas.width*.47,y=canvas.height*.91;
      const scale=canvas.height/166;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if(!hunterArt.idle.naturalWidth)return;
      ellipse(ctx,'#100c18a5',x,y+1,35*scale,8*scale);
      drawSprite(ctx,knownHunter(),x,y,131*scale,1);
      drawLoadout(ctx,{x,y,facing:1,loadout},scale,0,{idle:1});
    };
    draw();
    if(!hunterArt.idle.complete)hunterArt.idle.addEventListener?.('load',draw,{once:true});
  }

  window.Hunt = { start, paintEquipment };
})();
