/* Tile art. Every tile face is an SVG symbol, 60 x 80, drawn in ink line with a muted wash. */
(function (root) {
  const INK = '#2c2a25', DOT = '#2f6480', BAM = '#4f7233', CRK = '#a53f26';
  const st = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`;
  const P = (d, f = 'none', w = 1, x = '') => `<path d="${d}" fill="${f}" ${st} stroke-width="${w}" ${x}/>`;
  const C = (x, y, r, f = 'none', w = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${st} stroke-width="${w}"/>`;
  const E = (x, y, a, b, f = 'none', w = 1, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${st} stroke-width="${w}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
  const at = (x, y, s, g, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''} scale(${s})">${g}</g>`;
  const mir = g => g + `<g transform="translate(60 0) scale(-1 1)">${g}</g>`;
  const num = (n, c) => `<text x="5" y="19" font-family="Alegreya Sans,Gill Sans,Trebuchet MS,sans-serif" font-weight="800" font-size="19" fill="${c}">${n}</text>`;

  // ----- dots: box turtle shells seen from above -----
  const shell = P('M-10 0C-10 -7 -6 -10.5 0 -10.5S10 -7 10 0 6 10.5 0 10.5 -10 7 -10 0Z', '#7fa7b5', 1.3)
    + P('M-3.6 -5.5L3.6 -5.5 5.4 0 3.6 5.5 -3.6 5.5 -5.4 0Z', '#e4c983', .9)
    + P('M-3.6 -5.5L-5.5 -8.8M3.6 -5.5L5.5 -8.8M-3.6 5.5L-5.5 8.8M3.6 5.5L5.5 8.8M-5.4 0H-10M5.4 0H10', 'none', .9);
  const turtle = P('M-3 -15C-4.5 -21 -2.5 -24 0 -24S4.5 -21 3 -15Z', '#c9a955', 1) + C(-1.7, -20.5, .6, INK, .3) + C(1.7, -20.5, .6, INK, .3)
    + [[-14, -10, -45], [14, -10, 45], [-14, 11, -130], [14, 11, 130]].map(([x, y, r]) => E(x, y, 3.4, 6.2, '#c9a955', 1, r)).join('') + P('M-1.4 16L0 22 1.4 16', '#c9a955', 1)
    + at(0, 0, 1.7, shell);
  const DP = { 2: [[30, 32], [30, 60]], 3: [[42, 24], [30, 44], [18, 64]], 4: [[18, 34], [42, 34], [18, 62], [42, 62]], 5: [[17, 32], [43, 32], [30, 48], [17, 65], [43, 65]], 6: [[18, 29], [42, 29], [18, 47], [42, 47], [18, 66], [42, 66]], 7: [[31, 17], [44, 26], [17, 30], [18, 49], [42, 49], [18, 67], [42, 67]], 8: [[27, 20], [46, 20], [20, 36], [42, 36], [20, 52], [42, 52], [20, 68], [42, 68]], 9: [[21, 27], [36, 20], [51, 27], [13, 47], [30, 45], [47, 47], [13, 67], [30, 65], [47, 67]] };
  const DS = { 2: 1.15, 3: .98, 4: 1, 5: .8, 6: .76, 7: .72, 8: .67, 9: .68 };

  // ----- bams: cattails, with a great blue heron for one -----
  const cattail = P('M0 13V-13', 'none', 1.3) + P('M0 12C-5 6 -5.5 0 -5 -5M0 12C4.5 7 5.5 2 5 -3', 'none', 1.1, `style="stroke:${BAM}"`)
    + `<rect x="-2.3" y="-11" width="4.6" height="11" rx="2.3" fill="#8a5a33" ${st} stroke-width=".9"/>`;
  const BP = { 2: [[20, 46], [41, 46]], 3: [[30, 27], [17, 60], [43, 60]], 4: [[21, 29], [44, 29], [18, 63], [44, 63]], 5: [[23, 27], [46, 27], [12, 62], [30, 62], [48, 62]], 6: [[24, 29], [37, 27], [50, 29], [13, 63], [30, 63], [47, 63]], 7: [[24, 22], [44, 22], [15, 45], [32, 45], [49, 45], [20, 67], [43, 67]], 8: [[24, 21], [37, 19], [50, 21], [20, 45], [42, 45], [13, 67], [30, 67], [47, 67]], 9: [[24, 21], [37, 21], [50, 21], [13, 45], [30, 45], [47, 45], [13, 68], [30, 68], [47, 68]] };
  const BS = { 2: 1.9, 3: 1.15, 4: 1.15, 5: 1.1, 6: 1.12, 7: .84, 8: .84, 9: .82 };
  const heron = P('M27 52L25 73M33 52L35 73M25 73H20M25 73L28 75M35 73H30M35 73L38 75', 'none', 1.2)
    + P('M38 17C33 16 31 20 33 25C35 31 27 32 21 37C14 43 11 51 7 58C15 58 24 57 32 53C40 49 40 41 36 36C34 32 41 29 40 21Z', '#8fa9b8', 1.2)
    + P('M21 41C26 46 31 47 36 44M17 47C22 52 28 52 33 50M12 53C16 55 21 56 26 55', 'none', .8)
    + P('M38 17C41 15 44 16 44 19L55 22 43.5 22.5C42 24 40.5 23.5 40 21', '#f1e3b8', 1.1) + P('M43 17C38 13 32 14 26 11C31 17 35 18 39 18Z', INK, .6) + C(41.7, 19, .9, INK, .3)
    + P('M46 74C46 62 47 55 50 47M50 74C51 65 53 60 56 55', 'none', 1.2, `style="stroke:${BAM}"`);

  // ----- cracks: a big numeral over cracked mud, each number with its own animal track -----
  const pad = (x, y, a, b, r = 0) => E(x, y, a, b, '#8c5a41', .9, r), claw = (x, y, X, Y) => P(`M${x} ${y}L${X} ${Y}`, 'none', 1.2);
  const T = [
    // 1 black bear
    pad(0, 5, 10, 6.5) + [[-9, -4], [-4.8, -7.5], [0, -8.6], [4.8, -7.5], [9, -4]].map(([x, y]) => pad(x, y, 2.2, 2.7) + claw(x, y - 4, x * 1.08, y - 6.8)).join(''),
    // 2 mule deer (two toes)
    P('M-1.4 10C-6.5 9 -7.5 0 -2.2 -11C-.4 -5 -.8 4 -1.4 10Z', '#8c5a41', .9) + P('M1.4 10C6.5 9 7.5 0 2.2 -11C.4 -5 .8 4 1.4 10Z', '#8c5a41', .9),
    // 3 wild turkey (three toes)
    [[0, -12], [-10, -6], [10, -6]].map(([x, y]) => P(`M0 5L${x} ${y}`, 'none', 4, 'style="stroke:#8c5a41"') + claw(x, y, x * 1.2, y * 1.25 - .6)).join('') + P('M0 5V12', 'none', 2.4, 'style="stroke:#8c5a41"'),
    // 4 gray wolf (four toes and claws)
    P('M-6.5 8C-7 3 -3 -1 0 -1S7 3 6.5 8C3 7 2 9.5 0 9.5S-3 7 -6.5 8Z', '#8c5a41', .9) + [[-8, -2, -12], [-3.3, -7, -4], [3.3, -7, 4], [8, -2, 12]].map(([x, y, r]) => pad(x, y, 2.4, 3.8, r) + claw(x, y - 5, x * 1.05, y - 7.5)).join(''),
    // 5 raccoon (five long fingers)
    pad(0, 6, 6.5, 5) + [[-10, 0], [-6, -8], [0, -10.5], [6, -8], [10, 0]].map(([x, y]) => P(`M${x * .5} ${4 + y * .12}L${x} ${y}`, 'none', 3, 'style="stroke:#8c5a41"')).join(''),
    // 6 mountain lion (round, no claws)
    P('M-8 8C-8.5 2 -3.5 -1.5 0 -1.5S8.5 2 8 8C5.5 10.5 4 8.5 2.4 10.5C1 9 -1 9 -2.4 10.5C-4 8.5 -5.5 10.5 -8 8Z', '#8c5a41', .9) + [[-9.5, -2.5, -25], [-3.8, -7.5, -6], [4.2, -7.8, 8], [9.8, -2.8, 26]].map(([x, y, r]) => pad(x, y, 2.9, 3.8, r)).join(''),
    // 7 snowshoe hare
    pad(-5.5, -5, 3, 7, -8) + pad(5.5, -5, 3, 7, 8) + pad(-1.5, 8, 1.9, 2.7) + pad(2.8, 11.5, 1.9, 2.7),
    // 8 river otter (webbed)
    P('M-10 -3C-8 -8 -6 -9 -5 -8L0 -11 5 -8C6 -9 8 -8 10 -3C9 2 6 8 0 9.5S-9 2 -10 -3Z', '#c79c7b', .8) + pad(0, 4, 4.6, 3.6) + [[-9, -3], [-4.8, -7.5], [0, -9.5], [4.8, -7.5], [9, -3]].map(([x, y]) => pad(x, y, 1.9, 2.4)).join(''),
    // 9 bald eagle (three toes and a hind talon)
    [[0, -12], [-10, -7], [10, -7], [0, 12]].map(([x, y]) => P(`M0 1L${x} ${y}`, 'none', 5, 'style="stroke:#8c5a41"') + P(`M${x} ${y}q${x ? x * .12 : 1.5} ${y < 0 ? -3 : 3} ${x ? x * .05 : 0} ${y < 0 ? -5 : 4}`, 'none', 1.5)).join('')
  ];
  const TRACK = ['Black bear', 'Mule deer', 'Wild turkey', 'Gray wolf', 'Raccoon', 'Mountain lion', 'Snowshoe hare', 'River otter', 'Bald eagle'];
  const mud = P('M3 68L13 65 20 70 31 66 41 70 50 65 57 68M13 65L10 57M20 70L18 77M31 66L34 77M41 70L45 77M50 65L54 57', 'none', .8, 'opacity=".55"');
  const crack = n => `<text x="15" y="33" text-anchor="middle" font-family="Alegreya,Georgia,serif" font-weight="800" font-size="39" fill="${CRK}">${n}</text>` + at(39, 47, 1.14, T[n - 1], 12) + mud;

  // ----- winds: an animal from each side of the country -----
  const big = (l, x = 5, y = 19) => `<text x="${x}" y="${y}" font-family="Alegreya,Georgia,serif" font-weight="800" font-size="19" fill="${INK}">${l}</text>`;
  const moose = mir(P('M25 37C20 37 17 33 13 32C7 31 4 25 6 18C8 21 9 23 11 24C10 19 11 16 13 14C14 18 15 21 17 23C17 19 18 17 20 15C20 21 21 28 27 33Z', '#d9bd8c', 1.1) + P('M23 38C18 36 14 37 12 40C16 43 20 43 24 42Z', '#7a5538', 1))
    + P('M22 36C24 33 36 33 38 36C39 44 38 49 39 55C41 62 38 68 30 68S19 62 21 55C22 49 21 44 22 36Z', '#7a5538', 1.2) + P('M21 56C24 52 36 52 39 56C41 63 37 68 30 68S19 63 21 56Z', '#a07a55', 1)
    + E(26, 61, 1.3, 2, INK, .4) + E(34, 61, 1.3, 2, INK, .4) + C(25.2, 43, 1.2, INK, .3) + C(34.8, 43, 1.2, INK, .3) + P('M28 68C27 72 29 76 30 76S33 72 32 68', '#7a5538', 1);
  const puffin = P('M22 68L19 73H27L25 68M33 68L32 73H40L37 68', '#d98032', 1) + P('M20 30C13 38 11 52 17 63C21 70 38 70 42 60C46 50 43 38 39 31Z', INK, 1.1) + P('M23 37C19 45 20 58 25 64C31 68 38 64 39 56C41 47 38 39 35 35Z', '#f7f2e4', .9)
    + P('M19 28C18 18 25 13 32 14C39 15 42 21 41 28C40 34 34 37 29 36S20 34 19 28Z', INK, 1.1) + P('M24 27C24 20 29 17 34 19C39 21 40 26 38 30C35 34 25 34 24 27Z', '#f7f2e4', .9)
    + P('M38 19C46 18 52 23 54 30C48 33 41 33 38 31C40 27 40 23 38 19Z', '#d98032', 1.1) + P('M43 19.5C45 24 45 28 43 32', 'none', 1) + P('M38 19C40 23 40 27 38 31', '#5f7d92', 1) + C(32.5, 24.5, 1.5, INK, .3) + P('M30 22L35 21.5', 'none', .9) + P('M15 40C11 47 11 55 15 61C18 55 18 47 19 41Z', '#46443c', .9);
  const bison = P('M14 66V73M20 67V74M42 63V73M47 61V73', 'none', 3) + P('M6 44C6 32 14 23 24 23C33 23 37 30 45 34C52 37 54 45 53 54C52 61 48 64 43 63C36 64 28 66 21 67C11 67 6 57 6 44Z', '#8a6242', 1.2)
    + P('M6 44C6 32 14 23 24 23C31 23 33 31 32 40C32 52 28 64 21 67C11 67 6 57 6 44Z', '#5d4030', 1.1) + P('M53 45C56 49 56 54 55 59', 'none', 1.3)
    + P('M4 47C3 41 8 37 14 38C20 39 22 45 20 52C18 60 13 66 9 65C5 62 5 54 4 47Z', '#47311f', 1.1) + P('M14 39C17 37 20 34 19 30C23 34 22 40 18 43', '#efe2c4', 1) + C(10.5, 48, 1.1, '#efe2c4', .5) + P('M9 65C9 69 10 72 12 74C13 71 14 68 14 64', '#47311f', 1) + P('M17 30C20 34 23 34 26 31M20 58C24 59 27 56 28 53', 'none', .8);
  const gator = P('M52 26C56 33 55 42 48 47C42 51 37 50 33 54C29 58 31 63 27 66C22 70 12 72 7 70C5 68 7 66 10 65C16 63 19 60 19 55C18 47 24 41 31 39C38 37 45 36 48 32C50 30 51 28 52 26Z', '#74895a', 1.2)
    + P('M50 30l3 1M49 34l4 2M46 37l3 4M42 39l2 4M37 40l1 4M32 41l1 4M27 44l2 4M23 48l3 3M21 53l4 1', 'none', 1.1) + P('M19 57C15 55 13 52 14 48M31 58C35 60 37 63 36 67M29 41C27 37 28 34 31 32M41 49C44 52 47 53 50 52', 'none', 2.6, 'style="stroke:#5b6e45"')
    + P('M8 70C12 69 17 67 20 63', 'none', .9) + P('M11 69l1 1.6M14 68l1 1.6M17 66.3l1.2 1.3', 'none', .8) + C(20.5, 60, 1.5, '#e4c983', .7) + C(20.7, 60, .5, INK, .2) + C(8.6, 67.2, .5, INK, .2)
    + P('M4 76C14 73 22 78 32 75S50 77 56 74', 'none', 1, `style="stroke:${DOT}"`);

  // ----- dragons -----
  const cardinalBird = P('M20 55L10 74C14 75 18 73 21 70L27 60Z', '#8e2f22', 1.1)
    + P('M27 9C27 17 23 20 21 25C15 33 13 46 18 55C23 63 36 62 41 53C46 44 44 34 40 28C39 20 35 14 27 9Z', '#c4452f', 1.2)
    + P('M20 36C17 44 18 53 24 58C29 53 31 44 28 38Z', '#8e2f22', 1) + P('M21 45L27 47M21 50L26 53', 'none', .8) + P('M33 25C38 23 42 25 42 29C41 33 36 34 33 32Z', INK, .8) + P('M39 25C44 24 48 26 50 29C46 32 42 32 39 31Z', '#e29a45', 1) + C(30.2, 25.2, 1.5, INK, .3) + P('M27 61V65M33 61V65', 'none', 1.3);
  const frogBody = P('M20 60C12 62 9 56 12 50C15 46 20 48 23 52M38 60C46 62 50 55 46 49', '#7fa650', 1.2) + P('M16 34C14 46 17 60 28 63C40 64 45 50 42 36Z', '#8db35a', 1.2) + P('M21 45C21 54 24 60 29 61C35 60 38 53 37 44Z', '#eef0cf', .9)
    + P('M12 30C10 23 14 17 20 18C25 17 34 17 39 18C45 17 49 23 46 30C44 39 36 41 29 41S14 39 12 30Z', '#8db35a', 1.2) + C(17.5, 21.5, 4.6, '#c8542f', 1) + C(41, 21.5, 4.6, '#c8542f', 1) + E(17.5, 21.5, 1.1, 3, INK, .3) + E(41, 21.5, 1.1, 3, INK, .3)
    + P('M16 32C23 36 36 36 43 32', 'none', 1.1) + C(27.5, 28, .5, INK, .2) + C(31, 28, .5, INK, .2) + [[14, 60], [11, 57], [18, 62], [47, 47], [50, 50], [50, 54]].map(([x, y]) => C(x, y, 1.7, '#8db35a', .8)).join('');
  const owlBird = P('M15 36C10 50 14 64 23 69H37C46 64 50 50 45 36Z', '#fbf8ee', 1.2) + P('M13 40C8 50 10 60 17 66C20 58 20 48 18 40ZM47 40C52 50 50 60 43 66C40 58 40 48 42 40Z', '#e9e4d4', 1)
    + P('M12 28C11 16 20 9 30 9S49 16 48 28C48 38 40 43 30 43S12 38 12 28Z', '#fbf8ee', 1.2) + P('M30 22C25 15 16 19 17 28C18 36 26 38 30 34C34 38 42 36 43 28C44 19 35 15 30 22Z', '#f1ecdc', .8)
    + C(23, 27, 4, '#e3b341', 1) + C(37, 27, 4, '#e3b341', 1) + C(23, 27, 1.9, INK, .3) + C(37, 27, 1.9, INK, .3) + P('M28.3 29.5H31.7L30 35Z', INK, .7)
    + P('M25 13l1.5 2M30 12v2M35 13l-1.5 2M25 49l2 2 2-2M32 49l2 2 2-2M22 55l2 2 2-2M29 55l2 2 2-2M35 55l2 2 2-2M26 61l2 2 2-2M32 61l2 2 2-2', 'none', .8) + P('M24 69v3M27 69v3M33 69v3M36 69v3', 'none', 1.4);

  // Each dragon sits on its own suit: owl on a turtle (Dots), frog on a cattail (Bams), cardinal on cracked mud (Cracks).
  const toes = (x, y, r) => at(x, y, 1, [[0, -5], [-3.6, -3.4], [3.6, -3.4], [0, 3.6]].map(([X, Y]) => P(`M0 0L${X} ${Y}`, 'none', 1.7, 'style="stroke:#8c5a41"')).join(''), r);
  const owl = P('M12 72C10 76 11 78 14 78H18L19 72ZM40 72L41 78H46C49 78 49 75 47 72Z', '#c9a955', 1) + P('M49 68C52 62 58 62 58.5 66.5C58.5 71 53 73 48 73Z', '#c9a955', 1) + C(55.6, 66, .8, INK, .3) + P('M8 71L3 74 9 74', '#c9a955', 1)
    + P('M7 73C7 60 17 53 29 53S51 60 51 73Z', '#7fa7b5', 1.3) + P('M22 57H36L40 65 35 73H23L18 65Z', '#e4c983', 1) + P('M22 57L19 55M36 57L39 55M18 65L8.5 66M40 65L49.5 66', 'none', 1) + P('M6 73H52', 'none', 1.6)
    + at(6.6, -4, .79, owlBird);
  const frog = P('M46 78C49 54 49 40 48 22', 'none', 3, `style="stroke:${BAM}"`) + P('M48 6V2', 'none', 1.4) + `<rect x="44" y="5" width="8" height="20" rx="4" fill="#8a5a33" ${st} stroke-width="1.1"/>`
    + P('M46 78C54 68 57 56 56 40M45 78C36 74 28 74 22 77', 'none', 2.2, `style="stroke:${BAM}"`) + at(1, 9, .9, frogBody);
  const cardinal = P('M3 66L12 63 21 68 32 64 43 68 51 63 57 66M12 63L9 56M21 68L18 77M32 64L35 76M43 68L47 77M51 63L55 55', 'none', 1, 'opacity=".7"') + toes(46, 57, 25) + toes(53, 72, 20) + toes(40, 74, -5)
    + at(3, 7, .86, cardinalBird);

  // ----- flowers: eight native wildflowers -----
  const stem = (d = 'M30 76C31 64 29 54 30 40') => P(d, 'none', 1.6, `style="stroke:${BAM}"`), leaf = (x, y, r, s = 1) => at(x, y, s, P('M0 0C4 -6 12 -6 16 0C12 5 4 5 0 0ZM0 0H12', '#8aa668', .9), r);
  const petals = (n, a, b, f, d, cx = 30, cy = 32, off = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${off + i * 360 / n} ${cx} ${cy})">${E(cx, cy - d, a, b, f, .9)}</g>`).join('');
  const FL = [
    ['Black-eyed Susan', stem() + leaf(30, 66, -25) + leaf(30, 62, 205) + petals(13, 3.3, 9.5, '#e2ae3a', 13) + C(30, 32, 6, '#5a3a26', 1.1) + C(28.4, 30.4, 1, '#8a6242', .3)],
    ['Bluebonnet', stem('M30 76V22') + leaf(30, 68, -20) + leaf(30, 66, 200) + leaf(30, 60, -40, .8) + [[30, 14, .75], [25, 20, .85], [35, 20, .85], [22, 28, 1], [30, 26, 1], [38, 28, 1], [20, 37, 1.1], [30, 35, 1.1], [40, 37, 1.1], [22, 46, 1.1], [30, 45, 1.1], [38, 46, 1.1]].map(([x, y, s], i) => at(x, y, s, P('M-4.5 1C-5 -5 5 -5 4.5 1C3 5 -3 5 -4.5 1Z', i < 1 ? '#f3efe2' : '#5a76ad', .9) + P('M-1.6 -2.4C0 -4 1.6 -2.4 1.6 -.8H-1.6Z', '#f3efe2', .5))).join('')],
    ['California poppy', stem() + leaf(30, 68, -30) + leaf(30, 64, 215) + P('M30 42C16 42 11 30 15 19C22 19 27 24 30 30C33 24 38 19 45 19C49 30 44 42 30 42Z', '#e2873a', 1.2) + P('M30 42C22 38 20 26 24 15C28 14 32 14 36 15C40 26 38 38 30 42Z', '#eda24f', 1.1) + P('M30 40V31M27 39L25 32M33 39L35 32', 'none', .9)],
    ['Columbine', stem('M30 76C32 66 26 56 30 48') + leaf(31, 68, -15) + leaf(30, 62, 195) + [[-26, 1], [0, 1], [26, 1]].map(([r]) => `<g transform="rotate(${r} 30 34)">${P('M26.5 32C27 22 28.5 15 30 9C31.5 15 33 22 33.5 32Z', '#8c6ba6', .9)}</g>`).join('') + petals(5, 4.4, 9, '#a98cc0', 9.5, 30, 36, 180) + C(30, 37, 5.6, '#f5f1e2', 1) + P('M30 38V46M28 38L27 45M32 38L33 45', 'none', .8) + C(30, 47, .9, '#e2ae3a', .4)],
    ['Purple coneflower', stem() + leaf(30, 66, -25) + leaf(30, 61, 205) + [-70, -48, -25, 0, 25, 48, 70].map(r => `<g transform="rotate(${r} 30 27)">${E(30, 41, 3.4, 11, '#b7739b', .9)}</g>`).join('') + P('M19 29C19 18 41 18 41 29C38 33 22 33 19 29Z', '#b0602b', 1.1) + P('M23 26l1-3M27 24l.6-3M31 24V21M35 25l-.6-3M38 27l-1-3', 'none', .9)],
    ['Indian paintbrush', stem('M30 76V46') + leaf(30, 68, -30) + leaf(30, 64, 212) + [[-52, 44], [52, 44], [-36, 38], [36, 38], [-18, 34], [18, 34], [0, 30]].map(([r, y]) => `<g transform="rotate(${r} 30 50)">${P(`M27 50C25 ${y} 27 ${y - 12} 30 ${y - 18}C33 ${y - 12} 35 ${y} 33 50Z`, '#cf5035', .9)}</g>`).join('') + P('M30 48V24M26 46L21 32M34 46L39 32', 'none', .7)],
    ['Prairie rose', stem() + leaf(30, 67, -25) + leaf(30, 62, 205) + petals(5, 8, 9.2, '#dc9aa2', 9.6) + C(30, 32, 4.6, '#e8c65a', .9) + [0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a} 30 32)">${P('M30 28V25.5', 'none', .8)}</g>`).join('')],
    ['Trillium', stem('M30 76V48') + [0, 120, 240].map(a => `<g transform="rotate(${a + 60} 30 36)">${P('M30 36C19 28 21 16 30 9C39 16 41 28 30 36ZM30 34V14', '#8aa668', 1)}</g>`).join('') + [0, 120, 240].map(a => `<g transform="rotate(${a} 30 36)">${P('M30 36C21 30 22 19 30 13C38 19 39 30 30 36ZM30 32V18', '#fbf8ee', 1)}</g>`).join('') + C(30, 36, 3.2, '#e2ae3a', .9)]
  ];
  // ----- joker: raccoon -----
  const raccoon = mir(P('M13 25C9 18 11 11 16 10C21 12 24 16 25 20Z', '#8b867b', 1.1) + P('M15 21C13 17 14 14 16 13C19 15 20 17 21 19Z', INK, .6))
    + P('M9 38C8 25 18 17 30 17S52 25 51 38C49 44 45 46 42 50C38 56 34 59 30 59S22 56 18 50C15 46 11 44 9 38Z', '#aaa496', 1.2)
    + mir(P('M27 33C22 27 13 29 10 38C13 45 20 46 26 41C28 39 28 36 27 33Z', INK, .8) + P('M12 32C15 26 22 25 27 29C22 27 16 28 12 32Z', '#f7f2e4', .8)) + P('M26 40C22 46 22 55 30 59C38 55 38 46 34 40C32 38 28 38 26 40Z', '#f7f2e4', 1) + P('M30 18V32', 'none', 2.6)
    + C(21, 37, 2.5, '#f7f2e4', .6) + C(39, 37, 2.5, '#f7f2e4', .6) + C(21.4, 37, 1.4, INK, .2) + C(38.6, 37, 1.4, INK, .2) + P('M26.5 47C27 44.5 33 44.5 33.5 47C33 50 27 50 26.5 47Z', INK, .6) + P('M30 50V53M30 53C27 56 25 54 25 53M30 53C33 56 35 54 35 53', 'none', 1)
    + `<text x="30" y="74" text-anchor="middle" font-family="Alegreya Sans,Gill Sans,sans-serif" font-weight="800" font-size="13" fill="${CRK}">Joker</text>`;

  const drg = (c, x = 4) => `<text x="${x}" y="${x > 3 ? 16 : 15}" font-family="Alegreya,Georgia,serif" font-weight="800" font-size="15" fill="${c}">D</text>`;
  // ----- blank: a single feather, left on the trail -----
  const blank = P('M18 66C22 52 27 40 36 24', 'none', 1.3) + P('M22 54C17 44 22 26 41 12C45 28 40 44 25 53Z', '#ebe4d0', 1.1) + P('M24 50C27 40 32 27 41 12M26 46L21 40M29 38L23 32M32 30L28 23M27 45L35 42M30 37L39 33M33 29L42 24', 'none', .8)
    + `<text x="30" y="77" text-anchor="middle" font-family="Alegreya Sans,Gill Sans,sans-serif" font-weight="700" font-size="11" fill="#655e4e">Blank</text>`;
  const F = []; // faces, by art index: types 0-33, then 8 flowers, then joker
  for (let n = 1; n <= 9; n++) F.push(num(n, DOT) + (n === 1 ? at(30, 45, 1.18, turtle) : DP[n].map(([x, y]) => at(x, y + (n > 5 ? 1 : 0), DS[n], shell)).join('')));
  for (let n = 1; n <= 9; n++) F.push((n === 1 ? heron : BP[n].map(([x, y]) => at(x, y, BS[n], cattail)).join('')) + num(n, BAM));
  for (let n = 1; n <= 9; n++) F.push(crack(n));
  F.push(moose + big('N', 23, 17), puffin + big('E'), bison + big('W'), gator + big('S'), owl + drg(DOT, 2) + `<text x="50" y="15" font-family="Alegreya,Georgia,serif" font-weight="800" font-size="15" fill="${DOT}">0</text>`, frog + drg(BAM), cardinal + drg(CRK));
  FL.forEach(f => F.push(f[1] + `<text x="4" y="17" font-family="Alegreya,Georgia,serif" font-weight="800" font-size="16" fill="${BAM}">F</text>`)); F.push(raccoon, blank);
  const face = id => { const t = root.MJ.TYPE[id]; return t < 34 ? t : t === 34 ? 34 + (id - 136) % 8 : t === 35 ? 42 : 43; }; // tile id -> art
  const defs = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${F.map((f, i) => `<symbol id="t${i}" viewBox="0 0 60 80">${f}</symbol>`).join('')}</svg>`;
  const svg = i => `<svg viewBox="0 0 60 80" aria-hidden="true"><use href="#t${i}"/></svg>`;
  const LORE = { 27: 'Moose, from the north woods', 28: 'Atlantic puffin, from the east coast', 29: 'Bison, from the western plains', 30: 'Alligator, from the southern swamps', 31: 'White dragon. Snowy owl on a box turtle', 32: 'Green dragon. Tree frog on a cattail', 33: 'Red dragon. Cardinal on cracked mud', 9: 'Great blue heron', 0: 'Box turtle' };
  root.MJTILES = { defs, svg, face, FLOWERS: FL.map(f => f[0]), TRACK, LORE, count: F.length };
})(window);
