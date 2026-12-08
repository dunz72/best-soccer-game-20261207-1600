// LUMEN CUP — main.js: the match itself. Owns the state machine
// (menu → countdown → play → goal → full time), the fixed-step loop,
// kickoffs, scoring, the crowd's mood, and the user's controlled Fox.
// Everything else in src/ is a helper; this file is the game.
(function () {
  'use strict';
  var L = (window.LUMEN = window.LUMEN || {});

  var TICK = 1000 / 60; // fixed 60 Hz simulation

  function freshState(ctx, seed) {
    var g = L.pitch.geom();
    var state = {
      ctx: ctx,
      rng: L.makeRng(seed),
      rngCrowd: L.makeRng(seed + 500),
      players: [],
      ball: L.makeBall(g.cx, g.cy),
      score: [0, 0],
      clock: L.CFG.matchSeconds,
      phase: 'menu', // menu | countdown | play | goal | fulltime
      countdown: L.CFG.kickoffSeconds,
      phaseTicks: 0,
      tick: 0,
      animT: 0,
      crowd: 0.25,
      confetti: [],
      lastScorer: 0,
      goalTicks: 0,
      controlled: null,
      frozen: false, // staging only: the loop stops after one frame
    };
    resetLineup(state, 0);
    return state;
  }

  // Line both teams up; the kicking-off team's forward takes the ball.
  function resetLineup(state, kickingOffTeam) {
    var g = L.pitch.geom();
    state.players = [];
    var numbers = [1, 2, 3, 4, 5];
    for (var t = 0; t < 2; t++) {
      var spots = L.pitch.lineup(t, t === kickingOffTeam);
      for (var i = 0; i < spots.length; i++) {
        var p = L.makePlayer(t, numbers[i], spots[i].role, spots[i].x, spots[i].y);
        p.homeX = spots[i].x;
        p.homeY = spots[i].y;
        p.tx = spots[i].x;
        p.ty = spots[i].y;
        p.sprint = false;
        state.players.push(p);
      }
    }
    var taker = null;
    for (var j = 0; j < state.players.length; j++) {
      if (state.players[j].team === kickingOffTeam && state.players[j].role === 'FW') taker = state.players[j];
    }
    state.ball = L.makeBall(g.cx, g.cy);
    state.ball.owner = taker;
    if (taker) taker.hasBall = true;
    state.controlled = null;
    pickControlled(state);
  }

  // The user plays the Fox nearest the ball (never the keeper).
  function pickControlled(state) {
    var ball = state.ball;
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (p.team !== 0 || p.role === 'GK') continue;
      var d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    state.controlled = best;
  }

  L.spawnConfetti = function (state, n) {
    var g = L.pitch.geom();
    var colors = ['#ffd166', '#ff7a1a', '#12a5a5', '#ffffff', '#ff6b6b'];
    for (var i = 0; i < n; i++) {
      state.confetti.push({
        x: g.cx + state.rng.range(-320, 320),
        y: state.rng.range(140, 300),
        vx: state.rng.range(-1.2, 1.2),
        vy: state.rng.range(0.6, 2.2),
        color: colors[i % colors.length],
        life: state.rng.int(90, 170),
      });
    }
  };

  function onGoal(state, side) {
    // side is the goal line the ball crossed. Home attacks right, so
    // crossing the right line is a Foxes goal and the left line is a
    // Herons goal. The ball drops dead in the net for the celebration.
    var scorer = side === 'right' ? 0 : 1;
    state.score[scorer]++;
    state.lastScorer = scorer;
    state.phase = 'goal';
    state.phaseTicks = 0;
    state.goalTicks = 0;
    state.crowd = 1;
    L.spawnConfetti(state, 130);
    if (state.ball.owner) state.ball.owner.hasBall = false;
    state.ball.owner = null;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.z = 0;
    state.ball.vz = 0;
    state.ball.shot = false;
  }

  // One simulation tick during play. Used by the live loop and by staging.
  // A tick outside play is a no-op: without this, a ball left sitting past
  // the goal line would score again on every tick that ran.
  L.tickMatch = function (state) {
    if (state.phase !== 'play') return;
    state.tick++;
    if (state.phase === 'play') {
      state.clock -= TICK / 1000;
      if (state.clock <= 0) {
        state.clock = 0;
        state.phase = 'fulltime';
        state.phaseTicks = 0;
        return;
      }
    }
    // The user's Fox: move, sprint, pass, shoot.
    var c = state.controlled;
    if (c && state.phase === 'play') {
      var mv = L.input.move();
      if (mv.x !== 0 || mv.y !== 0) {
        var sprinting = L.input.down('sprint') && c.stamina > 12;
        var speed = sprinting ? L.CFG.sprintSpeed : L.CFG.walkSpeed;
        c.vx = mv.x * speed;
        c.vy = mv.y * speed;
        c.face = Math.atan2(mv.y, mv.x);
        c.x += c.vx;
        c.y += c.vy;
        L.pitch.clamp(c, L.CFG.playerRadius);
        if (sprinting) c.stamina = Math.max(0, c.stamina - L.CFG.sprintDrain);
        else c.stamina = Math.min(L.CFG.maxStamina, c.stamina + L.CFG.staminaRegen);
      } else {
        L.idle(c);
      }
      if (c.hasBall) {
        if (L.input.wasPressed('shoot')) {
          L.shootBall(state, c, state.rng);
        } else if (L.input.wasPressed('pass')) {
          var mate = null;
          var bestD = Infinity;
          for (var i = 0; i < state.players.length; i++) {
            var q = state.players[i];
            if (q.team !== 0 || q === c || q.role === 'GK') continue;
            var d = Math.hypot(q.x - c.x, q.y - c.y);
            if (d < bestD) {
              bestD = d;
              mate = q;
            }
          }
          if (mate) L.passBall(state, c, mate);
        }
      }
    }
    // Everyone else thinks and moves.
    for (var j = 0; j < state.players.length; j++) {
      L.aiStep(state, state.players[j], state.tick);
    }
    // The ball, then who owns it, then the nearest Fox for the user.
    var goal = L.updateBall(state);
    if (goal) onGoal(state, goal);
    L.claimLooseBall(state);
    if (state.phase === 'play') pickControlled(state);
    // Crowd mood: a goal sends it to the roof, then it settles.
    state.crowd = Math.max(0.22, (state.crowd || 0.25) - 0.0022);
    // Confetti falls and fades.
    for (var k = state.confetti.length - 1; k >= 0; k--) {
      var cf = state.confetti[k];
      cf.x += cf.vx;
      cf.y += cf.vy;
      cf.vy += 0.03;
      cf.life--;
      if (cf.life <= 0 || cf.y > 640) state.confetti.splice(k, 1);
    }
    state.animT += 1;
  };

  function startMatch(state) {
    state.score = [0, 0];
    state.clock = L.CFG.matchSeconds;
    state.crowd = 0.3;
    state.confetti = [];
    resetLineup(state, 0);
    state.phase = 'countdown';
    state.phaseTicks = 0;
    state.countdown = L.CFG.kickoffSeconds;
  }

  function boot() {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    L.input.attachCanvas(canvas);
    var seed = (Date.now() % 2147483647) || 7;
    var state = freshState(ctx, seed);
    window.LUMEN_STATE = state; // handy for a quick console peek, nothing more

    // Staged screenshots render one frozen frame and stop.
    var staged = L.stageShot(state);
    if (staged) return;

    var last = performance.now();
    var acc = 0;
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(100, now - last);
      last = now;
      acc += dt;
      // Menus and overlays still read input every frame.
      if (state.phase === 'menu') {
        if (L.input.wasPressed('start') || L.input.takeClick()) startMatch(state);
      } else if (state.phase === 'fulltime') {
        if (L.input.wasPressed('restart')) startMatch(state);
      }
      while (acc >= TICK) {
        acc -= TICK;
        if (state.phase === 'countdown') {
          state.phaseTicks++;
          state.animT += 1;
          if (state.phaseTicks >= 60) {
            state.phaseTicks = 0;
            state.countdown--;
            if (state.countdown <= 0) state.phase = 'play';
          }
        } else if (state.phase === 'goal') {
          state.phaseTicks++;
          state.animT += 1;
          state.crowd = Math.max(0.4, state.crowd - 0.001);
          for (var k = state.confetti.length - 1; k >= 0; k--) {
            var cf = state.confetti[k];
            cf.x += cf.vx;
            cf.y += cf.vy;
            cf.vy += 0.03;
            cf.life--;
            if (cf.life <= 0 || cf.y > 640) state.confetti.splice(k, 1);
          }
          if (state.phaseTicks >= L.CFG.goalFreezeSeconds * 60) {
            resetLineup(state, 1 - state.lastScorer);
            state.phase = 'countdown';
            state.phaseTicks = 0;
            state.countdown = 2;
          }
        } else if (state.phase === 'play') {
          L.tickMatch(state);
        } else if (state.phase === 'fulltime') {
          state.animT += 1;
        }
      }
      L.render(ctx, state);
    }
    requestAnimationFrame(frame);
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
