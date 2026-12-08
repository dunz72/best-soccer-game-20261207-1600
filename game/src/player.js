// LUMEN CUP — player.js: one footballer — position, stamina, the ball at
// their feet — and the small verbs every footballer shares: run, sprint,
// pass, shoot, tackle. Decisions live in ai.js; this file only moves bodies.
(function () {
  'use strict';
  var L = (window.LUMEN = window.LUMEN || {});

  var nextId = 1;

  L.makePlayer = function (teamIndex, number, role, x, y) {
    return {
      id: nextId++,
      team: teamIndex,
      number: number,
      role: role,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      face: L.TEAMS[teamIndex].attacksRight ? 0 : Math.PI, // radians, 0 = east
      stamina: L.CFG.maxStamina,
      hasBall: false,
      tackleAt: -999, // tick of the last steal attempt
      target: null, // ai.js writes where this player is heading
      speedMul: 1, // ai.js may slow a marker or hurry a presser
    };
  };

  // Move toward (tx, ty) at walk/sprint pace; returns true when arrived.
  L.moveToward = function (p, tx, ty, sprint, tick) {
    var dx = tx - p.x;
    var dy = ty - p.y;
    var d = Math.hypot(dx, dy);
    if (d < 3) {
      p.vx *= 0.7;
      p.vy *= 0.7;
      return true;
    }
    var wantSprint = sprint && p.stamina > 12;
    var speed = (wantSprint ? L.CFG.sprintSpeed : L.CFG.walkSpeed) * (p.speedMul || 1);
    p.vx = (dx / d) * speed;
    p.vy = (dy / d) * speed;
    p.face = Math.atan2(dy, dx);
    if (wantSprint) p.stamina = Math.max(0, p.stamina - L.CFG.sprintDrain);
    else p.stamina = Math.min(L.CFG.maxStamina, p.stamina + L.CFG.staminaRegen);
    p.x += p.vx;
    p.y += p.vy;
    L.pitch.clamp(p, L.CFG.playerRadius);
    return false;
  };

  // Drift to a stop (used by the keeper shuffling and by idle players).
  L.idle = function (p) {
    p.vx *= 0.6;
    p.vy *= 0.6;
    p.x += p.vx;
    p.y += p.vy;
    p.stamina = Math.min(L.CFG.maxStamina, p.stamina + L.CFG.staminaRegen);
    L.pitch.clamp(p, L.CFG.playerRadius);
  };

  // A pass: the ball leaves the carrier toward a teammate, on the ground.
  L.passBall = function (state, from, to) {
    var ball = state.ball;
    from.hasBall = false;
    ball.owner = null;
    ball.z = 0;
    ball.vz = 0;
    var dx = to.x - from.x;
    var dy = to.y - from.y;
    var d = Math.max(1, Math.hypot(dx, dy));
    ball.vx = (dx / d) * L.CFG.passSpeed;
    ball.vy = (dy / d) * L.CFG.passSpeed;
    ball.lastTouch = from.team;
    ball.passTarget = to;
  };

  // A shot: fast, rising (z arc), aimed at a corner of the attacked goal.
  L.shootBall = function (state, from, rng) {
    var ball = state.ball;
    var g = L.pitch.geom();
    var gx = L.pitch.attackGoalX(from.team);
    var corner = rng.pick([g.goalTop + 14, g.goalBottom - 14]);
    var jy = corner + rng.range(-8, 8);
    from.hasBall = false;
    ball.owner = null;
    ball.z = 0;
    ball.vz = 4.6; // the rise: the ball climbs, then drops into the net
    var dx = gx - from.x;
    var dy = jy - from.y;
    var d = Math.max(1, Math.hypot(dx, dy));
    ball.vx = (dx / d) * L.CFG.shootSpeed;
    ball.vy = (dy / d) * L.CFG.shootSpeed;
    ball.lastTouch = from.team;
    ball.passTarget = null;
    ball.shot = true;
  };

  // A defender crowding the carrier may win the ball; returns true on a steal.
  L.tryTackle = function (state, def, carrier, tick) {
    if (tick - def.tackleAt < L.CFG.stealCooldownTicks) return false;
    def.tackleAt = tick;
    if (state.rng.next() >= L.CFG.stealChance * 2.2) return false;
    carrier.hasBall = false;
    state.ball.owner = def;
    def.hasBall = true;
    state.ball.lastTouch = def.team;
    state.ball.vx = 0;
    state.ball.vy = 0;
    return true;
  };
})();
