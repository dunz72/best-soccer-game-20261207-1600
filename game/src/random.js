// LUMEN CUP — random.js: one small seeded generator, so a staged
// screenshot and a replayed match come out the same every time.
(function () {
  'use strict';
  var L = (window.LUMEN = window.LUMEN || {});

  // mulberry32: tiny, fast, deterministic for a 32-bit seed.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  L.makeRng = function (seed) {
    var next = mulberry32(seed || 1);
    return {
      next: next,
      range: function (lo, hi) {
        return lo + (hi - lo) * next();
      },
      int: function (lo, hi) {
        return Math.floor(lo + (hi - lo + 1) * next());
      },
      pick: function (arr) {
        return arr[Math.floor(next() * arr.length)];
      },
    };
  };
})();
