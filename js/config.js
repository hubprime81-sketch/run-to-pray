/* RUN TO PRAY — config.js
   Every tunable number lives here so the game stays easy to scale and balance. */
window.RTP = window.RTP || {};

RTP.CONFIG = {
  lanes: [-2.2, 0, 2.2],
  laneChangeSpeed: 9,

  startSpeed: 11,
  maxSpeed: 26,
  accelPerMeter: 0.012,

  jumpVelocity: 7.6,
  gravity: 22,
  slideDuration: 0.72,

  spawnStartZ: -78,
  despawnZ: 14,
  patternMinGap: 15,
  patternMaxGap: 24,

  laneWidth: 2.2,
  playerHalfWidth: 0.42,
  playerHeight: 1.62,
  slideHeight: 0.72,
  jumpClearHeight: 0.85,

  cameraHeight: 3.35,
  cameraBack: 6.4,
  cameraLookAhead: 7.5,
  cameraLag: 6.5,

  fogNear: 40,
  fogFar: 150,
  maxPixelRatio: 1.6,

  dashSpeedBonus: 9,
  dashDuration: 0.9,
  dashCooldown: 3.2,
  swipeThreshold: 34,
  swipeMaxTime: 700
};

RTP.COLORS = {
  skyTop: 0x4f93d6,
  skyBottom: 0xffc48a,
  fog: 0xefc9a0,
  asphalt: 0x4a4744,
  line: 0xf0e6c8,
  curb: 0xcbbfa6,
  sand: 0xe2c391,
  player: { tunic: 0xf4efe2, pants: 0x2f3a52, skin: 0xd9a878, cap: 0xf9f5ea },
  obstacles: { low: 0xe0a33a, high: 0x9c5b3a, block: 0x2f6f8f, full: 0xb8452f }
};
