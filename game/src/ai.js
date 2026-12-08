// LUMEN CUP — ai.js: the brains of both teams. Decisions are re-made on a
// slow tick (staggered per player); movement runs every tick toward the
// last decided target, so play stays smooth. The carrier shapes a move
// (dribble, pass, shoot), the nearest defender presses, the rest hold
// shape, and the keeper guards the line. The home team is AI-driven too,
// except the one player the user controls.
(function () {
  'use strict';
  var L = (window.LUMEN = window.LUMEN || {});

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function nearestFoe(state, p) {
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < state.players.length; i++) {
      var q = state.players[i];
      if (q.team === p.team) continue;
      var d = dist(p, q);
      if (d < bestD) {
        bestD = d;
        best = q;
      }
    }
    return { player: best, d: bestD };
  }

  // The most open teammate to pass to: far from foes, ahead of the carrier.
  function bestPassTarget(state, p) {
    var gx = L.pitch.attackGoalX(p.team);
    var dir = gx > p.x ? 1 : -1;
    var best = null;
    var bestScore = -Infinity;
    for (var i = 0; i < state.players.length; i++) {
      var q = state.players[i];
      if (q.team !== p.team || q === p || q.role === 'GK') continue;
      var foe = nearestFoe(state, q);
      var ahead = (q.x - p.x) * dir;
      var score = foe.d * 1.4 + ahead * 0.9 - dist(p, q) * 0.25;
      if (score > bestScore) {
        bestScore = score;
        best = q;
      }
    }
    return best;
  }

  // The carrier's decision: shoot when close, pass when pressed or when a
  // mate is clearly better placed, else set a dribble target at the goal.
  function carrierDecide(state, p) {
    var g = L.pitch.geom();
    var gx = L.pitch.attackGoalX(p.team);
    var gy = g.cy;
    var goalD = Math.hypot(gx - p.x, gy - p.y);
    var foe = nearestFoe(state, p);
    if (goalD < 250 && Math.abs(p.y - gy) < 190) {
      L.shootBall(state, p, state.rng);
      return;
    }
    if (foe.d < 48) {
      var target = bestPassTarget(state, p);
      if (target) {
        L.passBall(state, p, target);
        return;
      }
    }
    // Dribble: toward goal, steering away from the nearest foe.
    var tx = gx;
    var ty = gy + (p.y > gy ? -70 : 70) * 0.4;
    if (foe.player && foe.d < 90) {
      ty = p.y + (p.y < foe.player.y ? -60 : 60);
      tx = p.x + (gx > p.x ? 60 : -60);
    }
    p.tx = tx;
    p.ty = ty;
    p.sprint = false;
  }

  // A defender's decision: the closest presses the carrier, the rest fall
  // back goal-side of the ball; with a loose ball the closest goes for it.
  function defendDecide(state, p) {
    var ball = state.ball;
    var carrier = ball.owner;
    var g = L.pitch.geom();
    var ownGoalX = L.pitch.defendGoalX(p.team);
    var mates = state.players.filter(function (q) {
      return q.team === p.team && q.role !== 'GK';
    });
    var goal = carrier && carrier.team !== p.team ? carrier : ball;
    var closest = mates[0];
    var cd = Infinity;
    for (var i = 0; i < mates.length; i++) {
      var d = dist(mates[i], goal);
      if (d < cd) {
        cd = d;
        closest = mates[i];
      }
    }
    if (closest === p) {
      p.tx = goal.x;
      p.ty = goal.y;
      p.sprint = p.stamina > 30;
    } else if (carrier && carrier.team !== p.team) {
      p.tx = (carrier.x + ownGoalX) / 2;
      p.ty = (carrier.y + g.cy) / 2;
      p.sprint = false;
    } else {
      p.tx = p.homeX;
      p.ty = p.homeY;
      p.sprint = false;
    }
  }

  // Attackers without the ball push into space ahead of it.
  function supportDecide(state, p) {
    var ball = state.ball;
    var g = L.pitch.geom();
    var gx = L.pitch.attackGoalX(p.team);
    var dir = gx > ball.x ? 1 : -1;
    var tx = ball.x + dir * (p.role === 'FW' ? 170 : 90) + (p.number % 2 === 0 ? 60 : -60);
    var ty = ball.y + (p.number % 2 === 0 ? -80 : 80);
    p.tx = Math.max(g.left + 40, Math.min(g.right - 40, tx));
    p.ty = Math.max(g.top + 40, Math.min(g.bottom - 40, ty));
    p.sprint = false;
  }

  // The keeper: shuffle along the line tracking the ball, and dive — a
  // burst of speed — when a shot is flying at the goal.
  function keeperStep(state, p, tick) {
    var ball = state.ball;
    var g = L.pitch.geom();
    var gx = L.pitch.defendGoalX(p.team);
    var dir = gx < g.cx ? 1 : -1; // facing into the pitch
    var guardX = gx + dir * L.CFG.gkLine;
    var guardY = g.cy + (ball.y - g.cy) * 0.35;
    guardY = Math.max(g.goalTop + 10, Math.min(g.goalBottom - 10, guardY));
    // A late, committed dive: only once the shot is close does the keeper
    // come off the line, and at walk pace — a well-placed shot to the
    // corner beats them, a tame central one does not.
    if (ball.shot && ball.lastTouch !== p.team && Math.abs(ball.x - gx) < 170 && Math.abs(ball.vx) > 6) {
      L.moveToward(p, ball.x, ball.y, false, tick);
      if (dist(p, ball) < 30) {
        ball.vx = -ball.vx * 0.4;
        ball.vy = ball.vy * 0.4 + (state.rng.next() - 0.5) * 4;
        ball.shot = false;
      }
      return;
    }
    L.moveToward(p, guardX, guardY, false, tick);
  }

  // One AI tick for one player. The user's controlled player is skipped.
  // Decisions refresh every few ticks (staggered); movement runs each tick.
  L.aiStep = function (state, p, tick) {
    if (state.controlled === p) return;
    if (p.role === 'GK') {
      keeperStep(state, p, tick);
      return;
    }
    if ((tick + p.id) % L.CFG.aiThinkEvery === 0) {
      var ball = state.ball;
      if (ball.owner === p) carrierDecide(state, p);
      else if (ball.owner && ball.owner.team === p.team) supportDecide(state, p);
      else defendDecide(state, p);
      // A decision may have given the ball away; only move if still on it.
      if (ball.owner === p) return;
    }
    if (p.tx === undefined) {
      p.tx = p.homeX;
      p.ty = p.homeY;
      p.sprint = false;
    }
    L.moveToward(p, p.tx, p.ty, !!p.sprint, tick);
    // The presser steals when it crowds the carrier.
    var ball2 = state.ball;
    if (ball2.owner && ball2.owner.team !== p.team && dist(p, ball2.owner) < 24) {
      L.tryTackle(state, p, ball2.owner, tick);
    }
  };
})();
