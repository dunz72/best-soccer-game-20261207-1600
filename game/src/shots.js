// LUMEN CUP — shots.js: deterministic staging for the four screenshots.
// ?shot=cover|attack|duel|goal&seed=N builds a frozen frame: a scripted
// setup, a fixed number of autopilot ticks, then the loop stops and the
// frame stays put for the screenshot. No user input, no wall clock — the
// same seed always renders the same picture.
(function () {
  'use strict';
  var L = (window.LUMEN = window.LUMEN || {});

  function query() {
    var out = {};
    var q = window.location.search.replace(/^\?/, '');
    if (!q) return out;
    var parts = q.split('&');
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split('=');
      out[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
    }
    return out;
  }

  // Put every outfield player near the ball for a busy mid-match frame.
  function packMidfield(state, rng) {
    var g = L.pitch.geom();
    var spots = [
      [g.cx - 150, g.cy - 60],
      [g.cx - 60, g.cy + 80],
      [g.cx + 40, g.cy - 90],
      [g.cx + 130, g.cy + 40],
      [g.cx - 220, g.cy + 110],
      [g.cx + 210, g.cy - 110],
      [g.cx - 40, g.cy - 150],
      [g.cx + 90, g.cy + 130],
    ];
    var n = 0;
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (p.role === 'GK') continue;
      var s = spots[n++ % spots.length];
      p.x = s[0] + rng.range(-25, 25);
      p.y = s[1] + rng.range(-20, 20);
      p.face = rng.range(0, Math.PI * 2);
    }
  }

  var STAGES = {
    // Cover: a busy mid-match scrum, Foxes 1-0 up, 1:24 on the clock.
    cover: function (state, rng) {
      state.score = [1, 0];
      state.clock = 84;
      packMidfield(state, rng);
      var ball = state.ball;
      ball.x = L.pitch.geom().cx - 30;
      ball.y = L.pitch.geom().cy + 10;
      ball.owner = null;
      ball.vx = 2;
      ball.vy = -1;
      return 40; // ticks of autopilot before the freeze
    },
    // Attack: a Fox forward has just shot; the Herons keeper dives.
    attack: function (state, rng) {
      state.score = [1, 0];
      state.clock = 61;
      var g = L.pitch.geom();
      var fw = null;
      var gk = null;
      for (var i = 0; i < state.players.length; i++) {
        var p = state.players[i];
        if (p.team === 0 && p.role === 'FW') fw = p;
        if (p.team === 1 && p.role === 'GK') gk = p;
      }
      fw.x = g.right - 300;
      fw.y = g.cy - 40;
      fw.face = 0;
      fw.hasBall = true;
      state.ball.owner = fw;
      state.ball.x = fw.x + 20;
      state.ball.y = fw.y;
      gk.x = g.right - L.CFG.gkLine;
      gk.y = g.cy + 20;
      L.shootBall(state, fw, rng);
      state.controlled = fw;
      return 7; // freeze just after the shot leaves the boot
    },
    // Duel: a Fox and a Heron shoulder to shoulder over a loose ball.
    duel: function (state, rng) {
      state.score = [0, 0];
      state.clock = 103;
      var g = L.pitch.geom();
      var fox = null;
      var heron = null;
      for (var j = 0; j < state.players.length; j++) {
        var q = state.players[j];
        if (q.team === 0 && q.role === 'MF') fox = q;
        if (q.team === 1 && q.role === 'MF') heron = q;
      }
      state.ball.x = g.cx + 160;
      state.ball.y = g.top + 90;
      state.ball.owner = null;
      state.ball.vx = 0;
      state.ball.vy = 0;
      fox.x = state.ball.x - 22;
      fox.y = state.ball.y + 8;
      fox.face = 0;
      heron.x = state.ball.x + 20;
      heron.y = state.ball.y - 6;
      heron.face = Math.PI;
      packMidfield(state, rng);
      fox.x = state.ball.x - 22;
      fox.y = state.ball.y + 8;
      heron.x = state.ball.x + 20;
      heron.y = state.ball.y - 6;
      return 12;
    },
    // Goal: the ball is in the net, the crowd is up, GOAL! on the screen.
    goal: function (state, rng) {
      state.score = [2, 0];
      state.clock = 47;
      var g = L.pitch.geom();
      state.ball.x = g.right - 8;
      state.ball.y = g.cy - 12;
      state.ball.owner = null;
      state.ball.vx = 0;
      state.ball.vy = 0;
      state.phase = 'goal';
      state.lastScorer = 0;
      state.crowd = 1;
      state.goalTicks = 0;
      packMidfield(state, rng);
      L.spawnConfetti(state, 130);
      return 0; // already the moment; freeze at once
    },
  };

  // Run one staged shot: set it up, autopilot it, freeze the frame.
  // Returns the shot name, or null when no ?shot= was given.
  L.stageShot = function (state) {
    var q = query();
    var name = q.shot || null;
    if (!name || !STAGES[name]) return null;
    var seed = parseInt(q.seed || '7', 10);
    if (!Number.isFinite(seed)) seed = 7;
    state.rng = L.makeRng(seed);
    state.rngCrowd = L.makeRng(seed + 500);
    state.phase = 'play';
    state.frozen = true;
    var ticks = STAGES[name](state, state.rng);
    for (var i = 0; i < ticks; i++) {
      L.tickMatch(state);
      state.animT += 1;
    }
    // The goal frame keeps its banner; the others keep play running nowhere.
    if (name !== 'goal') state.phase = 'play';
    L.render(state.ctx, state);
    return name;
  };
})();
