// LUMEN CUP — pitch.js: the geometry of the field — lines, boxes, goals
// and kickoff spots — plus the two questions the match keeps asking:
// "did the ball cross a goal line?" and "where do players line up?".
(function () {
  'use strict';
  var L = (window.LUMEN = window.LUMEN || {});

  function pitch() {
    var c = L.CFG.pitch;
    return {
      left: c.x,
      top: c.y,
      right: c.x + c.w,
      bottom: c.y + c.h,
      cx: c.x + c.w / 2,
      cy: c.y + c.h / 2,
      w: c.w,
      h: c.h,
      goalTop: c.y + c.h / 2 - L.CFG.goalMouth / 2,
      goalBottom: c.y + c.h / 2 + L.CFG.goalMouth / 2,
    };
  }

  L.pitch = {
    geom: pitch,
    clamp: function (p, r) {
      var g = pitch();
      p.x = Math.max(g.left + r, Math.min(g.right - r, p.x));
      p.y = Math.max(g.top + r, Math.min(g.bottom - r, p.y));
    },
    inside: function (x, y, r) {
      var g = pitch();
      return x > g.left - r && x < g.right + r && y > g.top - r && y < g.bottom + r;
    },
    // Which goal, if any, the ball has just crossed: 'left' / 'right' / null.
    // A goal counts only inside the mouth; outside it the line plays as a wall.
    crossedGoal: function (ball) {
      var g = pitch();
      if (ball.y < g.goalTop || ball.y > g.goalBottom) return null;
      if (ball.x - ball.r < g.left) return 'left';
      if (ball.x + ball.r > g.right) return 'right';
      return null;
    },
    // The centre x of the goal a team attacks (home attacks right).
    attackGoalX: function (teamIndex) {
      var g = pitch();
      return L.TEAMS[teamIndex].attacksRight ? g.right : g.left;
    },
    // The centre x of the goal a team defends.
    defendGoalX: function (teamIndex) {
      var g = pitch();
      return L.TEAMS[teamIndex].attacksRight ? g.left : g.right;
    },
    // Kickoff / reset spots for one team, from its formation.
    // mirror flips the formation so the away team faces the other way.
    lineup: function (teamIndex, kickingOff) {
      var g = pitch();
      var team = L.TEAMS[teamIndex];
      var dir = team.attacksRight ? 1 : -1;
      return L.FORMATION.map(function (slot, i) {
        var fx = team.attacksRight ? slot.fx : 1 - slot.fx;
        var x = g.left + fx * g.w;
        var y = g.top + slot.fy * g.h;
        // The kickoff taker starts on the ball at the centre spot.
        if (kickingOff && i === 4) {
          x = g.cx - dir * 26;
          y = g.cy + 30;
        }
        return { x: x, y: y, role: slot.role };
      });
    },
  };
})();
