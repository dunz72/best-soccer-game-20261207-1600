// LUMEN CUP — input.js: keyboard plus mouse, nothing else.
// The game reads keys by name; menus read clicks by canvas position.
(function () {
  'use strict';
  var L = (window.LUMEN = window.LUMEN || {});

  var keys = Object.create(null);
  var pressed = Object.create(null); // edge-triggered: true only on the tick it went down
  var click = null; // {x, y} of the latest mouse click, consumed by the menu

  var KEYMAP = {
    KeyW: 'up',
    ArrowUp: 'up',
    KeyS: 'down',
    ArrowDown: 'down',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    ShiftLeft: 'sprint',
    ShiftRight: 'sprint',
    Space: 'pass',
    KeyX: 'shoot',
    KeyR: 'restart',
    KeyP: 'pause',
    Enter: 'start',
  };

  function codeOf(e) {
    return KEYMAP[e.code] || null;
  }

  window.addEventListener('keydown', function (e) {
    var name = codeOf(e);
    if (name === null) return;
    if (!keys[name]) pressed[name] = true;
    keys[name] = true;
    if (name === 'pass' || name === 'shoot' || name === 'up' || name === 'down') e.preventDefault();
  });
  window.addEventListener('keyup', function (e) {
    var name = codeOf(e);
    if (name !== null) keys[name] = false;
  });
  window.addEventListener('blur', function () {
    for (var k in keys) keys[k] = false;
  });

  L.input = {
    down: function (name) {
      return !!keys[name];
    },
    // True once, on the tick the key went down; clears after the game reads it.
    wasPressed: function (name) {
      var v = !!pressed[name];
      if (v) pressed[name] = false;
      return v;
    },
    // Movement vector from WASD / arrows, normalised.
    move: function () {
      var x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      var y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (x !== 0 && y !== 0) {
        var s = Math.SQRT1_2;
        x *= s;
        y *= s;
      }
      return { x: x, y: y };
    },
    // The latest click, in canvas pixels; null after it is taken.
    takeClick: function () {
      var c = click;
      click = null;
      return c;
    },
    attachCanvas: function (canvas) {
      canvas.addEventListener('click', function (e) {
        var r = canvas.getBoundingClientRect();
        click = {
          x: ((e.clientX - r.left) / r.width) * canvas.width,
          y: ((e.clientY - r.top) / r.height) * canvas.height,
        };
      });
    },
  };
})();
