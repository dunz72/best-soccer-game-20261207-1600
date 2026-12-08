// LUMEN CUP — ball.js: the ball itself — loose-ball physics, the stick
// to a carrier's feet, and the two moments that change a match: a goal
// and a loose ball nobody owns.
(function () {
  'use strict';
  var L = (window.LUMEN = window.LUMEN || {});

  L.makeBall = function (x, y) {
    return {
      x: x,
      y: y,
      z: 0, // height above the turf; shots arc through it
      vz: 0,
      vx: 0,
      vy: 0,
      r: L.CFG.ballRadius,
      owner: null,
      lastTouch: 0,
      passTarget: null,
      shot: false,
    };
  };

  // One tick of ball physics. Returns 'left' / 'right' when a goal is scored.
  L.updateBall = function (state) {
    var ball = state.ball;
    var g = L.pitch.geom();
    if (ball.owner) {
      // Glued a step ahead of the carrier, in the direction they face.
      var o = ball.owner;
      ball.x = o.x + Math.cos(o.face) * 20;
      ball.y = o.y + Math.sin(o.face) * 20;
      ball.z = 0;
      ball.vx = 0;
      ball.vy = 0;
      return null;
    }
    ball.x += ball.vx;
    ball.y += ball.vy;
    ball.vx *= L.CFG.ballFriction;
    ball.vy *= L.CFG.ballFriction;
    if (Math.hypot(ball.vx, ball.vy) < 0.12) {
      ball.vx = 0;
      ball.vy = 0;
    }
    // Height: a shot climbs, gravity pulls it back to the turf.
    if (ball.z > 0 || ball.vz !== 0) {
      ball.z += ball.vz;
      ball.vz -= 0.32;
      if (ball.z <= 0) {
        ball.z = 0;
        ball.vz = 0;
      }
    }
    // A pass that reaches its target is trapped.
    if (ball.passTarget) {
      var t = ball.passTarget;
      if (Math.hypot(ball.x - t.x, ball.y - t.y) < 22) {
        ball.passTarget = null;
        ball.vx = 0;
        ball.vy = 0;
        ball.owner = t;
        t.hasBall = true;
        return null;
      }
    }
    // Goal first: crossing the line inside the mouth is a goal.
    var goal = L.pitch.crossedGoal(ball);
    if (goal) return goal;
    // Otherwise the lines play as walls and the ball stays in play.
    if (ball.x - ball.r < g.left) {
      ball.x = g.left + ball.r;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
    if (ball.x + ball.r > g.right) {
      ball.x = g.right - ball.r;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
    if (ball.y - ball.r < g.top) {
      ball.y = g.top + ball.r;
      ball.vy = Math.abs(ball.vy) * 0.55;
    }
    if (ball.y + ball.r > g.bottom) {
      ball.y = g.bottom - ball.r;
      ball.vy = -Math.abs(ball.vy) * 0.55;
    }
    ball.shot = false;
    return null;
  };

  // The nearest player to the ball, within reach, becomes its owner.
  L.claimLooseBall = function (state) {
    var ball = state.ball;
    if (ball.owner) return;
    if (Math.hypot(ball.vx, ball.vy) > 7) return; // too hot to trap
    var best = null;
    var bestD = 24;
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      var d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      ball.owner = best;
      best.hasBall = true;
      ball.lastTouch = best.team;
      ball.passTarget = null;
    }
  };
})();
