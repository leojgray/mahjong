/* The built-in card: original hands written for this app.
   Notation: groups are separated by spaces. A run of the same symbol is one group.
   1-9 = numbers, F = flower, N E W S = winds, D = dragon that matches a suit, 0 = white dragon.
   a b c after a group = first, second, third suit (always three different suits).
   slide:1 = all numbers may move up together. c:1 = concealed (no calls until the last tile). */
(function (root) {
  const CATS = [
    ['years', 'Park years', 'Dates that made the national parks. 0 is the white dragon (owl).'],
    ['even', 'Even trail', '2, 4, 6 and 8.'],
    ['odd', 'Odd trail', '1, 3, 5, 7 and 9.'],
    ['run', 'Switchbacks', 'Consecutive numbers. The whole run can start anywhere it fits.'],
    ['like', 'Herds', 'The same number in different suits. Any number works.'],
    ['wind', 'Compass', 'Winds and dragons.'],
    ['thirds', 'Three, six, nine', '3, 6 and 9.'],
    ['quint', 'Big game', 'Five of a kind, so these need jokers (or lots of flowers).'],
    ['pairs', 'Quiet woods', 'Singles and pairs only. No jokers, always concealed.']
  ];
  const H = [
    // id, category, name, pattern, points, flags
    ['y1', 'years', 'Old Faithful, 1872', '1872a 1111b 222b 888b', 30],
    ['y2', 'years', 'Park Service, 1916', 'FFFF 1916a 111b 999b', 30],
    ['y3', 'years', 'Yosemite, 1890', 'FF 1890a 1111b 8888b', 30],
    ['y4', 'years', 'Rangers, 1916', '1916a 1111b 9999c 66b', 35],
    ['y5', 'years', 'Valley grant, 1864', '1864a 1864b NNNN SS', 60, 'c'],

    ['e1', 'even', 'Bison path', 'FF 222a 444a 666a 888a', 25],
    ['e2', 'even', 'Elk crossing', '222a 44a 6666b 888b DDc', 30],
    ['e3', 'even', 'Beaver dam', 'FFFF 2222a 44a 8888b', 30],
    ['e4', 'even', 'Otter slide', '22a 444a 66b 888b DDDDc', 30],
    ['e5', 'even', 'Moose wallow', '2468a 2222b 8888c FF', 35],
    ['e6', 'even', 'Marsh wren', '222a 4444b 666a DDDDb', 25],
    ['e7', 'even', 'Mule deer', 'FF 4444a 6666b 4444c', 25],
    ['e8', 'even', 'Heron stand', '2222a 44b 66b 8888c FF', 30],

    ['o1', 'odd', 'Lone wolf', '111a 33a 555b 77b DDDDc', 30],
    ['o2', 'odd', 'Red fox', 'FF 1111a 3333b 5555c', 25],
    ['o3', 'odd', 'Gray fox', 'FF 5555a 7777b 9999c', 25],
    ['o4', 'odd', 'Coyote chorus', '13579a 1111b 99b FFF', 35, 'c'],
    ['o5', 'odd', 'Bobcat', '333a 555a 7777b DDDDb', 25],
    ['o6', 'odd', 'Lynx', '1111a 555b 9999c DDDb', 25],
    ['o7', 'odd', 'Badger sett', '77a 99a 7777b 9999b FF', 30],

    ['r1', 'run', 'Ridge line', '111a 2222a 3333a DDDa', 25, 's'],
    ['r2', 'run', 'Three valleys', 'FF 1111a 2222b 3333c', 25, 's'],
    ['r3', 'run', 'Twin peaks', '111a 222a 333b 444b FF', 25, 's'],
    ['r4', 'run', 'Creek crossing', '1111a 22b 33b 4444a FF', 30, 's'],
    ['r5', 'run', 'Footbridge', '123a 1111b 2222b 333b', 30, 's'],
    ['r6', 'run', 'Wildflower climb', 'FF 123a 4444b 55b 666b', 30, 's'],
    ['r7', 'run', 'Long traverse', '11a 22a 333b 444b 5555c', 30, 's'],
    ['r8', 'run', 'Summit push', '1234a 111b 444b DDDDc', 35, 'sc'],
    ['r9', 'run', 'East to west', '1111a 2222a EEE WWW', 25, 's'],

    ['l1', 'like', 'Three herds', 'FFF 1111a 1111b 111c', 25, 's'],
    ['l2', 'like', 'Two dens', '111a DDDa 1111b DDDDb', 25, 's'],
    ['l3', 'like', 'Pairs at dawn', 'FF 11a 11b 11c NNN SSS', 35, 's'],
    ['l4', 'like', 'Meadow gathering', '1111a 1111b FFFF DDc', 30, 's'],

    ['w1', 'wind', 'North and south', 'NNNN EE WW SSSS FF', 30],
    ['w2', 'wind', 'All points', 'NNN EEE WWW SSS FF', 25],
    ['w3', 'wind', 'Weathervane', 'FF NEWS DDDDa DDDDb', 30],
    ['w4', 'wind', 'Trail compass', 'NEWS 111a 222a 3333a', 30, 's'],
    ['w5', 'wind', 'Cardinal, frog, owl', 'DDDDa DDDb DDDDc FFF', 30],
    ['w6', 'wind', 'Flyway', 'NNNN SSSS 11a 22a 33a', 35, 's'],
    ['w7', 'wind', 'Crosswind', 'EE WW 1111a 1111b DDc', 35, 's'],

    ['t1', 'thirds', 'Black bear', '333a 666a 999a FFF DDb', 25],
    ['t2', 'thirds', 'Grizzly', '3333a 66b 9999a FFFF', 30],
    ['t3', 'thirds', 'Mountain goat', '33a 666a 99b 666b DDDDc', 30],
    ['t4', 'thirds', 'Bighorn', '369a 3333b 6666b 999b', 30],
    ['t5', 'thirds', 'Pronghorn', 'FF 3333a 6666b 9999c', 25],

    ['q1', 'quint', 'Stampede', '11111a 2222a 33333a', 45, 's'],
    ['q2', 'quint', 'Superbloom', 'FFFFF 11111a DDDDa', 40, 's'],
    ['q3', 'quint', 'Rutting season', '11111a NNNN 11111b', 45, 's'],
    ['q4', 'quint', 'Pack hunt', 'FF 11111a 22b 33333a', 45, 's'],

    ['p1', 'pairs', 'Seven tracks', '11a 22a 33a 44a 55a 66a 77a', 60, 'sp'],
    ['p2', 'pairs', 'Night compass', 'NN EE WW SS FF 11a 11b', 50, 'sp'],
    ['p3', 'pairs', 'Quiet evens', 'FF 22a 44a 66a 22b 44b 66b', 50, 'p'],
    ['p4', 'pairs', 'Mirror lake', '1234a 1234b 11c 44c FF', 60, 'sp'],
    ['p5', 'pairs', 'First snow', 'DDa DDb DDc 33a 66b 99c FF', 50, 'p'],
    ['p6', 'pairs', 'Odd echo', '13579a 13579b 55c FF', 60, 'p']
  ].map(([id, cat, name, pat, pts, f = '']) => ({
    id, cat, name, pat, pts, slide: f.includes('s') ? 1 : 0, c: /[cp]/.test(f) ? 1 : 0, sp: f.includes('p') ? 1 : 0
  }));
  const api = { CATS, HANDS: H };
  if (typeof module !== 'undefined') module.exports = api; else root.MJCARD = api;
})(typeof window !== 'undefined' ? window : globalThis);
