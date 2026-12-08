// LUMEN CUP — render.js: everything the eye sees — stands and crowd,
// the marked pitch, goals and nets, players and the ball, the scoreboard
// and clock, and the overlays (menu, countdown, GOAL!, full time).
// It reads state and draws it; it never changes state.
(function () {
  'use strict';
  var L = (window.LUMEN = window.LUMEN || {});

  // The crowd, fixed at load so a staged frame is identical every run.
  var crowd = null;
  function crowdDots(rng) {
    if (crowd) return crowd;
    crowd = [];
    var g = L.pitch.geom();
    var spots = [];
    for (var x = 30; x < 1250; x += 26) {
      spots.push({ x: x, y: 34 });
      spots.push({ x: x, y: 62 });
      spots.push({ x: x, y: 668 });
      spots.push({ x: x, y: 694 });
    }
    for (var y = 140; y < 600; y += 26) {
      spots.push({ x: 34, y: y });
      spots.push({ x: 62, y: y });
      spots.push({ x: 1218, y: y });
      spots.push({ x: 1246, y: y });
    }
    var palette = ['#ff9d5c', '#ffd166', '#7dd3d3', '#f4f1e6', '#ff6b6b', '#9db8ff', '#b5e48c'];
    for (var i = 0; i < spots.length; i++) {
      crowd.push({
        x: spots[i].x + rng.range(-5, 5),
        y: spots[i].y + rng.range(-4, 4),
        c: palette[i % palette.length],
        ph: rng.range(0, Math.PI * 2),
        sp: rng.range(0.14, 0.3),
      });
    }
    return crowd;
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStands(ctx, state) {
    var g = L.pitch.geom();
    ctx.fillStyle = '#20242e';
    ctx.fillRect(0, 0, 1280, 720);
    // Stand terraces: a darker band around the pitch.
    ctx.fillStyle = '#2c3140';
    ctx.fillRect(16, 16, 1248, 84);
    ctx.fillRect(16, 620, 1248, 84);
    ctx.fillRect(16, 100, 64, 520);
    ctx.fillRect(1200, 100, 64, 520);
    // Crowd dots, bouncing with the excitement of the match.
    var dots = crowdDots(state.rngCrowd);
    var ex = state.crowd || 0;
    var t = state.animT;
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var bounce = Math.abs(Math.sin(t * d.sp + d.ph)) * (1.5 + 11 * ex);
      ctx.fillStyle = d.c;
      ctx.beginPath();
      ctx.arc(d.x, d.y - bounce, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Advertising boards between stands and pitch.
    ctx.fillStyle = '#f4f1e6';
    ctx.fillRect(g.left - 14, g.top - 12, g.w + 28, 6);
    ctx.fillRect(g.left - 14, g.bottom + 6, g.w + 28, 6);
    ctx.fillStyle = '#e4572e';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBER FOXES  ·  TIDE HERONS', g.cx, g.bottom + 11 + 8);
  }

  function drawPitch(ctx) {
    var g = L.pitch.geom();
    // Mowing stripes.
    for (var i = 0; i < 11; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#379145';
      ctx.fillRect(g.left + (i * g.w) / 11, g.top, g.w / 11 + 1, g.h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(g.left, g.top, g.w, g.h);
    // Halfway line and centre circle + spot.
    ctx.beginPath();
    ctx.moveTo(g.cx, g.top);
    ctx.lineTo(g.cx, g.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, six-yard boxes, spots and arcs, both ends.
    var ends = [g.left, g.right];
    for (var e = 0; e < 2; e++) {
      var dir = e === 0 ? 1 : -1;
      var x0 = ends[e];
      ctx.strokeRect(Math.min(x0, x0 + dir * 148), g.cy - 128, 148, 256);
      ctx.strokeRect(Math.min(x0, x0 + dir * 62), g.cy - 78, 62, 156);
      ctx.beginPath();
      ctx.arc(x0 + dir * 104, g.cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x0 + dir * 148, g.cy, 56, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9);
      ctx.stroke();
    }
    // Corner arcs.
    var corners = [
      [g.left, g.top, 0],
      [g.right, g.top, Math.PI / 2],
      [g.right, g.bottom, Math.PI],
      [g.left, g.bottom, -Math.PI / 2],
    ];
    for (var c = 0; c < 4; c++) {
      ctx.beginPath();
      ctx.arc(corners[c][0], corners[c][1], 14, corners[c][2], corners[c][2] + Math.PI / 2);
      ctx.stroke();
    }
  }

  function drawGoals(ctx) {
    var g = L.pitch.geom();
    var d = L.CFG.goalDepth;
    var ends = [
      { x: g.left, dir: -1 },
      { x: g.right, dir: 1 },
    ];
    for (var e = 0; e < 2; e++) {
      var gx = ends[e].x;
      var dir = ends[e].dir;
      var nx = gx + dir * d;
      // Net pocket behind the line.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(Math.min(gx, nx), g.goalTop, d, g.goalBottom - g.goalTop);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (var y = g.goalTop; y <= g.goalBottom; y += 12) {
        ctx.beginPath();
        ctx.moveTo(Math.min(gx, nx), y);
        ctx.lineTo(Math.max(gx, nx), y);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(gx, g.goalTop);
      ctx.lineTo(gx, g.goalBottom);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(gx, g.goalTop, 5, 0, Math.PI * 2);
      ctx.arc(gx, g.goalBottom, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayers(ctx, state) {
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      var team = L.TEAMS[p.team];
      var r = L.CFG.playerRadius;
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(p.x + 3, p.y + 5, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      // Controlled player: a bright ring so the eye finds them instantly.
      if (state.controlled === p && state.phase === 'play') {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - r - 14);
        ctx.lineTo(p.x - 6, p.y - r - 24);
        ctx.lineTo(p.x + 6, p.y - r - 24);
        ctx.closePath();
        ctx.fill();
      }
      // Kit: a filled disc, dark trim, facing tick, shirt number.
      ctx.fillStyle = team.kit;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = team.kitDark;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = team.trim;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(p.face) * (r + 2), p.y + Math.sin(p.face) * (r + 2));
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.number), p.x, p.y + 0.5);
    }
    ctx.textBaseline = 'alphabetic';
  }

  function drawBall(ctx, state) {
    var b = state.ball;
    var lift = b.z * 1.6; // height reads as a shadow gap plus a smaller shadow
    // Shadow stays on the turf; the ball rises above it.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x + 2, b.y + 4, Math.max(3, b.r - b.z * 0.12), Math.max(2, b.r * 0.55), 0, 0, Math.PI * 2);
    ctx.fill();
    // Motion trail, so the ball reads at speed.
    if (Math.hypot(b.vx, b.vy) > 4) {
      for (var i = 1; i <= 3; i++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.22 - i * 0.05) + ')';
        ctx.beginPath();
        ctx.arc(b.x - b.vx * i * 1.6, b.y - lift - b.vy * i * 1.6, b.r - i, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    var by = b.y - lift;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, by, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(b.x, by, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawConfetti(ctx, state) {
    for (var i = 0; i < state.confetti.length; i++) {
      var c = state.confetti[i];
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, 7, 4);
    }
  }

  function fmtClock(seconds) {
    var s = Math.max(0, Math.ceil(seconds));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function drawHud(ctx, state) {
    var g = L.pitch.geom();
    // Scoreboard: a dark board centred above the pitch.
    ctx.fillStyle = 'rgba(12,14,20,0.92)';
    rr(ctx, g.cx - 190, 22, 380, 52, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = L.TEAMS[0].kit;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('EMB', g.cx - 148, 48);
    ctx.fillStyle = L.TEAMS[1].kit;
    ctx.fillText('TID', g.cx + 148, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(state.score[0] + '  -  ' + state.score[1], g.cx, 48);
    // Clock as its own chip under the score, so it reads at a glance.
    ctx.fillStyle = 'rgba(12,14,20,0.85)';
    rr(ctx, g.cx - 52, 78, 104, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(fmtClock(state.clock), g.cx, 92);
    // Possession chip, top left.
    var poss = state.ball.owner ? L.TEAMS[state.ball.owner.team].short : 'LOOSE';
    ctx.fillStyle = 'rgba(12,14,20,0.85)';
    rr(ctx, 22, 22, 150, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#cfd6e4';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BALL  ' + poss, 34, 42);
    // Stamina bar for the controlled player, bottom left.
    if (state.controlled) {
      var p = state.controlled;
      var w = 136;
      ctx.fillStyle = 'rgba(12,14,20,0.85)';
      rr(ctx, 22, 676, w + 78, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#3a4152';
      ctx.fillRect(88, 685, w, 9);
      ctx.fillStyle = p.stamina > 30 ? '#7dd069' : '#ff9d5c';
      ctx.fillRect(88, 685, w * (p.stamina / L.CFG.maxStamina), 9);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText('SPRINT', 34, 684);
      ctx.textAlign = 'center';
    }
    // Controls reminder, bottom right.
    ctx.fillStyle = 'rgba(12,14,20,0.75)';
    rr(ctx, 1280 - 330, 676, 308, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD move · Shift sprint · Space pass · X shoot', 1280 - 176, 693);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
  }

  function banner(ctx, big, small, color) {
    ctx.fillStyle = 'rgba(10,12,18,0.55)';
    ctx.fillRect(0, 250, 1280, 170);
    ctx.textAlign = 'center';
    ctx.fillStyle = color || '#ffd166';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText(big, 640, 330);
    if (small) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText(small, 640, 385);
    }
  }

  function drawMenu(ctx, state) {
    ctx.fillStyle = 'rgba(10,12,18,0.62)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillText('LUMEN CUP', 640, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('Ember Foxes  vs  Tide Herons', 640, 305);
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('5-a-side under the lights · 2:00 match · first to the final whistle wins', 640, 345);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Click or press Enter to kick off', 640, 420);
    ctx.fillStyle = '#9aa3b5';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('WASD / arrows to move · Shift to sprint · Space to pass · X to shoot', 640, 460);
    ctx.fillText('You control the ringed Fox — the game auto-switches to the Fox nearest the ball.', 640, 488);
  }

  L.render = function (ctx, state) {
    drawStands(ctx, state);
    drawPitch(ctx);
    drawGoals(ctx);
    drawPlayers(ctx, state);
    drawBall(ctx, state);
    drawConfetti(ctx, state);
    drawHud(ctx, state);
    if (state.phase === 'menu') drawMenu(ctx, state);
    else if (state.phase === 'countdown') {
      banner(ctx, String(state.countdown), 'Kickoff in the Lumen Cup', '#ffffff');
    } else if (state.phase === 'goal') {
      var team = L.TEAMS[state.lastScorer];
      banner(ctx, 'GOAL!', team.name + ' score — ' + state.score[0] + ' - ' + state.score[1], team.kit);
    } else if (state.phase === 'fulltime') {
      var winner =
        state.score[0] > state.score[1]
          ? 'Ember Foxes win the Lumen Cup!'
          : state.score[1] > state.score[0]
            ? 'Tide Herons win the Lumen Cup!'
            : 'A draw under the lights — honours shared.';
      banner(ctx, 'FULL TIME', state.score[0] + ' - ' + state.score[1] + '   ·   ' + winner, '#ffd166');
      ctx.fillStyle = '#ffffff';
      ctx.font = '20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press R to play again', 640, 452);
    }
  };
})();
