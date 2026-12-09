/* RUN TO PRAY — levels.js
   The six levels as data: palette, street shape, props, speed and length.
   world.js reads these to build each environment; main.js reads them for the
   level select, the look (sky/fog) and the win condition. */
(function (RTP) {
  'use strict';

  RTP.LEVELS = [
    {
      id: 1, name: 'الحارة الشعبية', sub: 'حارة ضيقة وعمارة قديمة',
      skyTop: 0x4f93d6, skyBottom: 0xffc48a, fog: 0xefc9a0,
      ground: 0xe2c391, walk: 0xcbbfa6,
      hMin: 8, hMax: 21, xMin: 9.5, xMax: 19.5, brick: 0.6,
      props: { shops: true, lamps: true, cars: true, people: true, trees: false, stalls: false, arches: false },
      startSpeed: 11, maxSpeed: 26, gapScale: 1, length: 900
    },
    {
      id: 2, name: 'السوق المزدحم', sub: 'بسطات وزحمة وضيق',
      skyTop: 0x5a9ad8, skyBottom: 0xffd0a0, fog: 0xe9cba6,
      ground: 0xd8b98c, walk: 0xbfae92,
      hMin: 7, hMax: 14, xMin: 8, xMax: 12.5, brick: 0.3,
      props: { shops: true, lamps: true, cars: false, people: true, trees: false, stalls: true, arches: false },
      startSpeed: 12, maxSpeed: 27, gapScale: 0.85, length: 900
    },
    {
      id: 3, name: 'الطريق الرئيسي', sub: 'شارع واسع وعمارة عالية',
      skyTop: 0x3f86c9, skyBottom: 0xffd7b0, fog: 0xe4c8a8,
      ground: 0xd4bf9c, walk: 0xc0b49a,
      hMin: 14, hMax: 34, xMin: 11, xMax: 22, brick: 0.15,
      props: { shops: true, lamps: true, cars: true, people: true, trees: false, stalls: false, arches: false },
      startSpeed: 13, maxSpeed: 30, gapScale: 1.15, length: 900
    },
    {
      id: 4, name: 'الحديقة والطريق المفتوح', sub: 'شجر وسماء مفتوحة',
      skyTop: 0x63a9e0, skyBottom: 0xffe0b8, fog: 0xdfe8d0,
      ground: 0x9dbf6a, walk: 0xd8cba8,
      hMin: 6, hMax: 12, xMin: 13, xMax: 24, brick: 0,
      props: { shops: false, lamps: true, cars: true, people: true, trees: true, stalls: false, arches: false },
      startSpeed: 12, maxSpeed: 28, gapScale: 1.05, length: 900
    },
    {
      id: 5, name: 'الأزقة القديمة', sub: 'حجر قديم وأقواس',
      skyTop: 0x6f8fb5, skyBottom: 0xf0c9a0, fog: 0xd9c3a4,
      ground: 0xc9b18c, walk: 0xb9a686,
      hMin: 9, hMax: 16, xMin: 7, xMax: 10.5, brick: 0.9,
      props: { shops: true, lamps: true, cars: false, people: true, trees: false, stalls: false, arches: true },
      startSpeed: 12, maxSpeed: 27, gapScale: 0.9, length: 900
    },
    {
      id: 6, name: 'الوصول إلى المسجد', sub: 'آخر الطريق — المسجد قدامك',
      skyTop: 0x76b3e4, skyBottom: 0xffe3bb, fog: 0xf3dcbc,
      ground: 0xe6d3b0, walk: 0xd8c9ab,
      hMin: 7, hMax: 13, xMin: 12, xMax: 22, brick: 0.2,
      props: { shops: true, lamps: true, cars: true, people: true, trees: true, stalls: false, arches: false },
      startSpeed: 10, maxSpeed: 10, gapScale: 1, length: 240,
      noObstacles: true, noCoins: true, arrival: true
    }
  ];
})(window.RTP);
