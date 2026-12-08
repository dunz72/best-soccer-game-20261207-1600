// LUMEN CUP — config.js: every tunable number of the match in one place.
// Nothing here draws or decides; it only names the pitch, the teams and the rules.
(function () {
  'use strict';
  var L = (window.LUMEN = window.LUMEN || {});

  L.CFG = {
    canvasW: 1280,
    canvasH: 720,
    // The pitch: a green rectangle with room for stands around it.
    pitch: { x: 96, y: 118, w: 1088, h: 484 },
    goalMouth: 150, // height of the opening in the goal line, centred
    goalDepth: 26, // how deep the net pocket reads
    matchSeconds: 120, // a 2:00 match
    kickoffSeconds: 3, // 3-2-1 countdown before play
    goalFreezeSeconds: 2.6, // GOAL! banner hold before the next kickoff
    playerRadius: 13,
    ballRadius: 7,
    walkSpeed: 2.7,
    sprintSpeed: 4.1,
    ballFriction: 0.982,
    passSpeed: 9.5,
    shootSpeed: 13.5,
    maxStamina: 100,
    sprintDrain: 0.85,
    staminaRegen: 0.4,
    stealChance: 0.03, // per tick while a defender crowds the carrier
    stealCooldownTicks: 55,
    gkLine: 46, // how far the keeper wanders off the goal line
    aiThinkEvery: 6, // ticks between AI re-plans
  };

  // Original teams, invented for this game. No commercial names anywhere.
  L.TEAMS = [
    {
      key: 'ember',
      name: 'Ember Foxes',
      short: 'EMB',
      kit: '#ff7a1a',
      kitDark: '#c85a08',
      trim: '#ffd166',
      attacksRight: true, // home attacks the right-hand goal
    },
    {
      key: 'tide',
      name: 'Tide Herons',
      short: 'TID',
      kit: '#12a5a5',
      kitDark: '#0b6f6f',
      trim: '#bff3ef',
      attacksRight: false,
    },
  ];

  // Roles across the pitch, as fractions of pitch width/height from the
  // team's own goal line. Index 0 is the goalkeeper.
  L.FORMATION = [
    { role: 'GK', fx: 0.045, fy: 0.5 },
    { role: 'DF', fx: 0.24, fy: 0.22 },
    { role: 'DF', fx: 0.24, fy: 0.78 },
    { role: 'MF', fx: 0.48, fy: 0.38 },
    { role: 'FW', fx: 0.68, fy: 0.62 },
  ];
})();
