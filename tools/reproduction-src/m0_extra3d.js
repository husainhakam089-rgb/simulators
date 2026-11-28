/* ═════════════════════════════════════════════════════════════════════════
   مجسّمات الشاشات الثلاث التي كانت مسطّحة فقط:
   • طرق التكاثر في النباتات (ص42): شجرة مجسّمة من منصّات، على كل منصة مجسّم موضوعها.
   • دورة حياة النبات الزهري (ص58): حلقة بسبع محطات مجسّمة، الحالية تكبر وتتوهج.
   • التكاثر العذري (ص122–124): نحل العسل والسحالي السوطية بخلاياهما وكروموسوماتها.
   بنفس أسماء أجزاء الرسوم المسطّحة.
   ═════════════════════════════════════════════════════════════════════════ */
(function(){
const { add, mul, norm, ellipsoid, capsule, tube, place, merge, spline } = G3;
const fx = (part, color, extra) => Object.assign({ part, color, rim: 0.8, rimColor: '#ffffff' }, extra || {});
const ball = (r, at, n) => place(ellipsoid({ r, rows: n || 10, cols: (n || 10) + 4 }), { at });
const ell = (r, at, dir) => place(ellipsoid({ r, rows: 10, cols: 14 }), dir ? { at, dir } : { at });
const T = (pts, r, s) => tube({ pts, r, sides: s || 6 });
const disc = (r, h, at, c) => [place(capsule({ r, len: 0.001, rows: 3, cols: 24 }), { rot: [0, 0, 0], at }), c];
const plate = (w, d, h, at) => place(G3.superEll({ h: [w, h, d], e: 0.25, rows: 6, cols: 16 }), { at });
const leaf = (base, dir, len, w) => { const d = norm(dir); return place(ellipsoid({ r: [w, len, w * 0.25], rows: 6, cols: 10 }), { at: add(base, mul(d, len * 0.9)), dir: d }); };
const xf = (m, s, at, a) => { const c = Math.cos(a || 0), sn = Math.sin(a || 0), p = new Array(m.p.length), nn = new Array(m.n.length);
  for (let k = 0; k < m.p.length; k += 3){ const x = m.p[k], z = m.p[k + 2]; p[k] = (x * c + z * sn) * s + at[0]; p[k + 1] = m.p[k + 1] * s + at[1]; p[k + 2] = (-x * sn + z * c) * s + at[2];
    const nx = m.n[k], nz = m.n[k + 2]; nn[k] = nx * c + nz * sn; nn[k + 1] = m.n[k + 1]; nn[k + 2] = -nx * sn + nz * c; }
  return { p, n: nn, l: m.l, i: m.i }; };

/* ───────── أدوات نباتية ───────── */
const sprout = (b, s) => merge([T([b, add(b, [0.02 * s, 0.5 * s, 0]), add(b, [0, 0.8 * s, 0])], 0.03 * s)].concat(
  [[-1, 0.6, 0.3, 0.35], [1, 0.75, -0.2, 0.38], [-0.3, 1.2, 0.1, 0.22]].map(([dx, y, dz, L]) => leaf(add(b, [0, y * 0.65 * s, 0]), [dx, 0.7, dz], L * s, 0.12 * s))));
const mossTuft = (b, s) => merge(Array.from({ length: 5 }, (_, j) => { const bb = add(b, [Math.cos(j * 1.3) * 0.12 * s, 0, Math.sin(j * 1.3) * 0.1 * s]), h = (0.45 + (j % 3) * 0.1) * s;
  return merge([T([bb, add(bb, [0, h, 0])], 0.012 * s)].concat(Array.from({ length: 10 }, (_, i) => { const a = i * 2.4, u = 0.15 + i / 11; return leaf(add(bb, [0, h * u, 0]), [Math.cos(a), 0.9, Math.sin(a)], 0.07 * s * (1.1 - u * 0.5), 0.02 * s); }))); }));
const fernPl = (b, s) => merge([[-0.5, 1], [0.1, 1.15], [0.6, 0.95]].map(([dx, h]) => { const tip = add(b, [dx * 0.4 * s, h * 0.9 * s, 0]);
  return merge([T([b, add(b, [dx * 0.2 * s, h * 0.5 * s, 0]), tip], 0.015 * s)].concat(Array.from({ length: 9 }, (_, i) => { const u = 0.15 + i / 10, p = add(b, [dx * 0.4 * s * u, h * 0.9 * s * u, 0]); return merge([-1, 1].map(sg => leaf(p, [sg, 0.25, 0.15], 0.14 * s * (1.1 - u * 0.7), 0.03 * s))); }))); }));
const flowerPl = (b, s, col) => { const top = add(b, [0, 0.8 * s, 0]);
  return { stem: merge([T([b, add(b, [0.03 * s, 0.4 * s, 0]), top], 0.02 * s), leaf(add(b, [0, 0.3 * s, 0]), [-1, 0.5, 0.2], 0.2 * s, 0.06 * s), leaf(add(b, [0, 0.45 * s, 0]), [1, 0.5, -0.1], 0.18 * s, 0.05 * s)]),
    petals: merge(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.2832; return leaf(top, [Math.cos(a), 0.45, Math.sin(a)], 0.14 * s, 0.07 * s); })), heart: ball(0.05 * s, add(top, [0, 0.03 * s, 0]), 8), col }; };

/* ═════════════ 1) طرق التكاثر في النباتات ═════════════ */
function waysModel(B){
  const P = { top: [0, 1.85, 0], ways: [0, 0.75, 0], asex: [-1.7, -0.2, 0], alt: [1.55, -0.2, 0], tissue: [-2.5, -1.25, 0.2], veg: [-1.0, -1.25, 0.2],
    moss: [2.55, -1.3, 0.2], fern: [1.6, -1.3, 0.2], flw: [0.65, -1.3, 0.2], algae: [-2.3, 1.85, 0], king: [2.3, 1.85, 0], trend: [1.6, -2.35, 0.3] };
  const pad = (at, w, c, part) => B.add(plate(w, 0.42, 0.05, add(at, [0, -0.05, 0])), fx(part, c, { alpha: 0.9, rimColor: '#ffffff' }));
  /* منصّات */
  pad(P.ways, 0.8, '#ffd166', 'plWays'); pad(P.asex, 0.6, '#7fb2ff', 'plAsexP'); pad(P.alt, 0.75, '#b48cff', 'plAltGen');
  pad(P.tissue, 0.45, '#7fb2ff', 'plTissue'); pad(P.veg, 0.45, '#7fb2ff', 'plVeg');
  pad(P.moss, 0.42, '#62c94a', 'plMossG'); pad(P.fern, 0.42, '#4fae4a', 'plFernG'); pad(P.flw, 0.42, '#f28fb8', 'plFlowerG');
  /* وصلات */
  const link = (a, b) => B.add(T([add(a, [0, -0.06, 0]), add([a[0], (a[1] + b[1]) / 2, 0], [0, 0, 0]), add([b[0], (a[1] + b[1]) / 2, 0], [0, 0, 0]), add(b, [0, 0.02, 0])], 0.022), { color: '#c9d3c0', rim: 0.3, pop: false });
  [[P.ways, P.asex], [P.ways, P.alt], [P.asex, P.tissue], [P.asex, P.veg], [P.alt, P.moss], [P.alt, P.fern], [P.alt, P.flw]].forEach(([a, b]) => link(a, b));
  B.add(T([add(P.top, [0, -0.1, 0]), add(P.ways, [0, 0.1, 0])], 0.022), { color: '#c9d3c0', rim: 0.3, pop: false });
  /* النبتة في الأعلى على تربة، وعلى جانبيها الطحلب الأخضر وخصائص عالم النبات */
  B.add(place(ellipsoid({ r: [0.42, 0.08, 0.3], rows: 6, cols: 20 }), { at: P.top }), fx('plWays', '#6b4a2a'));
  B.add(sprout(add(P.top, [0, 0.03, 0]), 1), fx('plKingdom', '#5fbf45', { rimColor: '#e6ffcc' }));
  /* طحلب خيطي أخضر (خلايا متتالية بالكلوروفيل) */
  B.add(merge(Array.from({ length: 6 }, (_, i) => place(capsule({ r: 0.09, len: 0.14, rows: 4, cols: 12 }), { rot: [0, 0, Math.PI / 2], at: add(P.algae, [-0.55 + i * 0.22, Math.sin(i) * 0.04, 0]) }))), fx('plAlgae', '#7fd65a', { alpha: 0.8, rimColor: '#e6ffcc' }));
  B.add(merge(Array.from({ length: 6 }, (_, i) => place(ellipsoid({ r: [0.06, 0.03, 0.03], rows: 4, cols: 6 }), { at: add(P.algae, [-0.55 + i * 0.22, Math.sin(i) * 0.04, 0.06]) }))), fx('plAlgae', '#2f8a2a'));
  /* خلية نباتية: جدار + بلاستيدات خضر (حقيقية النواة، ذاتية التغذية) */
  B.add(place(G3.superEll({ h: [0.42, 0.3, 0.2], e: 0.35, rows: 8, cols: 18 }), { at: P.king }), fx('plKingdom', '#9be27a', { alpha: 0.45, shell: { size: 1.2 }, rimColor: '#e6ffcc' }));
  B.add(merge([[-0.2, 0.1], [0.18, 0.12], [-0.1, -0.12], [0.22, -0.1], [0.02, 0.18]].map(([x, y]) => place(ellipsoid({ r: [0.07, 0.035, 0.035], rows: 4, cols: 8 }), { at: add(P.king, [x, y, 0.1]) }))), fx('plKingdom', '#2f8a2a'));
  B.add(ball(0.08, add(P.king, [0.02, -0.02, 0.06]), 8), fx('plKingdom', '#8f6ad8'));
  /* الزراعة النسيجية: طبق بتري فيه وسط غذائي ونبتة صغيرة */
  B.add(place(capsule({ r: 0.3, len: 0.02, rows: 4, cols: 24 }), { rot: [Math.PI / 2, 0, 0], at: add(P.tissue, [0, 0.06, 0]) }), fx('plTissue', '#d8f0ff', { alpha: 0.55, rimColor: '#ffffff' }));
  B.add(place(capsule({ r: 0.26, len: 0.01, rows: 3, cols: 24 }), { rot: [Math.PI / 2, 0, 0], at: add(P.tissue, [0, 0.07, 0]) }), fx('plTissue', '#f5e6a8'));
  B.add(sprout(add(P.tissue, [0, 0.1, 0]), 0.45), fx('plTissue', '#5fbf45'));
  /* تكاثر خضري: درنة بطاطا ببراعم */
  B.add(place(ellipsoid({ r: [0.26, 0.16, 0.18], rows: 10, cols: 14 }), { at: add(P.veg, [0, 0.16, 0]) }), fx('plVeg', '#c9a066', { rimColor: '#fff0c8' }));
  B.add(merge([[-0.12, 0.3], [0.1, 0.29], [0.02, 0.31]].map(([x, y], i) => sprout(add(P.veg, [x, y, 0.02]), 0.18 + i * 0.03))), fx('plVeg', '#6fcf4f'));
  /* الحزازيات والسرخسيات والنباتات الزهرية */
  B.add(mossTuft(add(P.moss, [0, 0.02, 0]), 1), fx('plMossG', '#62c94a', { rimColor: '#e6ffcc' }));
  B.add(fernPl(add(P.fern, [0, 0.02, 0]), 0.8), fx('plFernG', '#4fae4a', { rimColor: '#e6ffcc' }));
  const F = flowerPl(add(P.flw, [0, 0.02, 0]), 0.85);
  B.add(F.stem, fx('plFlowerG', '#4f9a3a')); B.add(F.petals, fx('plFlowerG', '#f59ab0', { rimColor: '#ffe0ea' })); B.add(F.heart, fx('plFlowerG', '#ffd166'));
  /* اتجاه التطور: الطور البوغي يزداد والمشيجي يختزل */
  const wedge = (y, up, c) => { const N = 12, pts = []; for (let i = 0; i <= N; i++) pts.push([P.trend[0] - 1.2 + i * 2.4 / N, P.trend[1] + y, P.trend[2]]);
    return B.add(tube({ pts, r: u => 0.02 + 0.1 * (up ? u : 1 - u), sides: 8 }), fx('plTrend', c)); };
  wedge(0.12, true, '#b48cff'); wedge(-0.12, false, '#ffb547');
  /* الأسماء */
  [['plWays', P.ways, [0, 1, 0.3]], ['plAsexP', P.asex, [-1, 0.6, 0.2]], ['plAltGen', P.alt, [1, 0.6, 0.2]], ['plTissue', add(P.tissue, [0, 0.1, 0]), [-1, -0.5, 0.3]],
    ['plVeg', add(P.veg, [0.25, 0.15, 0]), [0.3, -1, 0.3]], ['plMossG', add(P.moss, [0.1, 0.4, 0]), [1, 0.3, 0.2]], ['plFernG', add(P.fern, [0.1, 0.7, 0]), [0.4, 1, 0.2]],
    ['plFlowerG', add(P.flw, [0, 0.7, 0]), [-0.3, 1, 0.2]], ['plAlgae', P.algae, [-1, 0.4, 0.2]], ['plKingdom', P.king, [1, 0.4, 0.2]], ['plTrend', add(P.trend, [1.2, 0, 0])]].forEach(([id, at, d]) => B.label(id, at, d || [1, -0.4, 0.2]));
  B.caption([0, 1.25, 0], () => ['طرق التكاثر في النباتات']);
  return { dist: 9.4, yaw: 0.12, pitch: 0.18, target: [0, -0.05, 0], live2d: true, anim(t){ } };
}

/* ═════════════ 2) دورة حياة النبات الزهري ═════════════ */
function flCycModel(B){
  const n = 7, R = 2.35, ang = i => Math.PI / 2 - i * 2 * Math.PI / n, P = i => [Math.cos(ang(i)) * R, Math.sin(ang(i)) * R, 0];
  const ICON = [
    /* 1 المتك وحبوب اللقاح */
    () => [[T([[0, -0.4, 0], [0, -0.05, 0]], 0.025), '#d6e77a'], [merge([-1, 1].map(s => place(ellipsoid({ r: [0.08, 0.2, 0.08], rows: 8, cols: 10 }), { at: [s * 0.08, 0.1, 0] }))), '#f7c531'], [merge([[-0.25, 0.25], [0.22, 0.3], [0.28, 0.12]].map(([x, y]) => ball(0.035, [x, y, 0], 6))), '#ffe27a']],
    /* 2 المبيض والبويضات */
    () => [[T([[0, 0.1, 0], [0, 0.38, 0]], 0.03), '#7fcf5f'], [ell([0.2, 0.22, 0.18], [0, -0.08, 0]), '#7fcf5f', { alpha: 0.55 }], [merge([ball(0.06, [0, -0.02, 0.05], 8), ball(0.06, [0, -0.17, 0.05], 8)]), '#fff6dc']],
    /* 3 التلقيح: زهرة تسقط عليها حبوب اللقاح */
    () => { const F = flowerPl([0, -0.38, 0], 0.7); return [[F.stem, '#4f9a3a'], [F.petals, '#f59ab0'], [F.heart, '#ffd166'], [merge([[-0.28, 0.32], [-0.2, 0.36], [-0.12, 0.3]].map(([x, y]) => ball(0.035, [x, y, 0], 6))), '#ffc15e']]; },
    /* 4 أنبوب اللقاح */
    () => [[ball(0.1, [-0.1, 0.22, 0], 10), '#ffc15e'], [T(spline([[-0.06, 0.13, 0], [0.04, 0, 0], [-0.04, -0.15, 0], [0.06, -0.32, 0]], 6, false), 0.025), '#ffd98a']],
    /* 5 الإخصاب وتكوين الجنين: الكيس الجنيني */
    () => [[ell([0.16, 0.27, 0.14], [0, 0, 0]), '#f6e7a8', { alpha: 0.85 }], [ball(0.06, [0, 0.12, 0.06], 8), '#e3237a'], [ball(0.055, [0, -0.06, 0.06], 8), '#f08a3a'], [T([[0, 0.45, 0], [0, 0.22, 0]], 0.02), '#ffd98a']],
    /* 6 البذرة */
    () => [[ell([0.25, 0.15, 0.14], [0, 0, 0]), '#a8743a'], [T(spline([[-0.06, -0.02, 0.12], [0, 0.03, 0.14], [-0.04, 0.08, 0.13]], 4, false), 0.015), '#5a3a1a']],
    /* 7 الثمرة */
    () => [[ball(0.22, [0, -0.02, 0], 14), '#e2453c'], [T([[0, 0.18, 0], [0.02, 0.32, 0]], 0.02), '#5b8a3a'], [leaf([0.02, 0.28, 0], [1, 0.4, 0], 0.12, 0.05), '#5cbf4a']]
  ];
  const S0 = 1.25, S1 = 1.65;
  const nodes = ICON.map((f, i) => { const at = P(i), bub = ball(0.42, [0, 0, 0], 14);
    const objs = [{ m: bub, o: B.add(xf(bub, S0, at), { part: 'flSt' + (i + 1), color: i < 2 ? '#e0b24a' : '#cfc6e0', alpha: 0.16, rim: 1.2, rimColor: '#ffffff', shell: { size: 1.3 }, pop: false, center: at }) }];
    f().forEach(([m, c, o]) => objs.push({ m, o: B.add(xf(m, S0, at), Object.assign({ part: 'flSt' + (i + 1), color: c, rim: 0.8, rimColor: '#ffffff', pop: false, center: at }, o || {})) }));
    return { i, at, objs }; });
  /* الحلقة والأسهم */
  const arcPts = i => { const a0 = ang(i) - 0.32, a1 = ang(i + 1) + 0.32, pts = []; for (let k = 0; k <= 14; k++){ const a = a0 + (a1 - a0) * k / 14; pts.push([Math.cos(a) * R, Math.sin(a) * R, -0.25]); } return pts; };
  const arrs = Array.from({ length: n }, (_, i) => { const pts = arcPts(i), e = pts[pts.length - 1], d = norm([e[0] - pts[pts.length - 3][0], e[1] - pts[pts.length - 3][1], 0]);
    return { to: (i + 1) % n, o: B.add(merge([T(pts.slice(0, -1), 0.04), place(ellipsoid({ r: [0.1, 0.2, 0.1], rows: 5, cols: 8, disp: q => 1 - 0.85 * Math.max(0, q[1]) }), { at: add(e, mul(d, -0.1)), dir: d })]), { color: '#d9784a', rim: 0.5, pop: false }) }; });
  /* زهرة في الوسط */
  const Fc = flowerPl([0, -0.55, 0], 1.0);
  B.add(Fc.petals, fx('flSt3', '#f59ab0', { rimColor: '#ffe0ea' })); B.add(Fc.heart, fx('flSt3', '#ffd166'));
  B.caption([0, -0.8, 0], () => ['دورة حياة النبات الزهري']);
  ICON.forEach((_, i) => B.label('flSt' + (i + 1), add(P(i), [0, -0.06, 0.3]), norm([Math.cos(ang(i)), Math.sin(ang(i)), 0.3])));
  let last = -1; const hot = G3.hex('#ffd98a'), cold = G3.hex('#d9784a');
  return { dist: 12.5, yaw: 0, pitch: 0.06, target: [0, -0.1, 0], live2d: true,
    anim(t){ const s = Math.max(0, STG.idx || 0);
      if (s !== last){ last = s; nodes.forEach(N => N.objs.forEach(R2 => { B.update(R2.o, xf(R2.m, N.i === s ? S1 : S0, N.at)); }));
        arrs.forEach(A => { A.o.col = A.to === s ? hot : cold; }); }
      const N = nodes[s]; if (N) N.objs.forEach(R2 => { R2.o.glow = 0.45 + 0.4 * Math.sin(t * 4); if (!R2.o.shell) B.update(R2.o, xf(R2.m, S1, N.at, Math.sin(t * 0.9) * 0.8)); }); } };
}

/* ═════════════ 3) التكاثر العذري ═════════════ */
/* نحلة: رأس وصدر وبطن مخطط وأجنحة؛ type: queen (بطن طويل)، worker، drone (عيون كبيرة) */
function bee(at, s, type){
  const L = type === 'queen' ? 1.45 : type === 'drone' ? 1.1 : 0.9;
  const head = ball(0.09 * s, add(at, [0.22 * s, 0.02 * s, 0]), 10), thorax = ball(0.11 * s, at, 10);
  const segs = Array.from({ length: 5 }, (_, i) => { const u = i / 4, r = 0.11 * s * (1 - 0.55 * u * u) * (type === 'queen' ? 0.95 : 1); return [place(ellipsoid({ r: [0.06 * s * L, r, r], rows: 8, cols: 12 }), { at: add(at, [-(0.16 + i * 0.1 * L) * s, -0.02 * s, 0]) }), i % 2]; });
  const eyes = merge([-1, 1].map(sg => place(ellipsoid({ r: [0.04 * s, type === 'drone' ? 0.07 * s : 0.05 * s, 0.035 * s], rows: 6, cols: 8 }), { at: add(at, [0.26 * s, 0.04 * s, sg * 0.06 * s]) })));
  const legs = merge([-1, 0, 1].flatMap(k => [-1, 1].map(sg => T([add(at, [k * 0.06 * s, -0.06 * s, sg * 0.06 * s]), add(at, [k * 0.1 * s, -0.2 * s, sg * 0.16 * s])], 0.01 * s, 4))));
  const wings = a => merge([-1, 1].map(sg => place(ellipsoid({ r: [0.2 * s, 0.012 * s, 0.08 * s], rows: 4, cols: 10 }), { at: add(at, [-0.08 * s, 0.12 * s + Math.sin(a) * 0.04 * s, sg * 0.14 * s]), dir: norm([1, 0.25 * sg * Math.cos(a), 0]) })));
  return { yellow: merge([thorax].concat(segs.filter(q => !q[1]).map(q => q[0]))), black: merge([head, eyes, legs].concat(segs.filter(q => q[1]).map(q => q[0]))), wings };
}
/* سحلية: جسم على منحنى وذيل طويل مستدق وأربع أرجل ورأس */
function lizard(at, s, ph){
  const P = Array.from({ length: 12 }, (_, i) => add(at, [(0.55 - i * 0.12) * s, Math.sin(i * 0.7 + (ph || 0)) * 0.04 * s, Math.sin(i * 0.9 + (ph || 0)) * 0.05 * s]));
  const body = tube({ pts: spline(P, 4, false), r: u => s * (u < 0.08 ? 0.05 + u * 0.6 : u < 0.45 ? 0.1 : 0.1 * Math.max(0.08, 1 - (u - 0.45) / 0.55)), sides: 10 });
  const head = place(ellipsoid({ r: [0.12 * s, 0.07 * s, 0.08 * s], rows: 8, cols: 12 }), { at: add(at, [0.66 * s, 0, 0]) });
  const legs = merge([0.38, 0.05].flatMap(x => [-1, 1].map(sg => T([add(at, [x * s, 0, sg * 0.06 * s]), add(at, [(x + 0.06) * s, -0.12 * s, sg * 0.2 * s]), add(at, [(x + 0.12) * s, -0.14 * s, sg * 0.24 * s])], 0.025 * s, 5))));
  return merge([body, head, legs]);
}
/* خلية بكروموسومات: n عصا بلونين */
function chromCell(at, r, nch, col, B, part){
  B.add(ball(r, at, 14), fx(part, col, { alpha: 0.55, shell: { size: 1.2 } }));
  B.add(merge(Array.from({ length: nch }, (_, i) => place(capsule({ r: r * 0.08, len: r * (i % 2 ? 0.35 : 0.55), rows: 3, cols: 8 }), { at: add(at, [(i - (nch - 1) / 2) * r * 0.32, 0, r * 0.3]) }))), fx(part, '#e5484d'));
}
function parthModel(B){
  const LX = -1.75, BX = 1.6;
  /* السحالي السوطية: أنثى ← سليفة بيضة (2س) ← مضاعفة الكروموسومات (4س) ← بيضة (2س) ← أنثى جديدة */
  B.add(lizard([LX - 0.2, 1.75, 0], 1.3, 0), fx('huLizard', '#8fcf5a', { rimColor: '#e6ffcc' }));
  B.add(lizard([LX - 0.15, -2.0, 0], 0.95, 1.2), fx('huLizEgg', '#9fdc6a', { rimColor: '#e6ffcc' }));
  chromCell([LX, 0.95, 0], 0.26, 2, '#a98ae8', B, 'huLizOog');
  chromCell([LX, 0.15, 0], 0.32, 4, '#8f7ad8', B, 'huDoubling');
  chromCell([LX, -0.75, 0], 0.26, 2, '#fff0c8', B, 'huLizEgg');
  [[1.45, 1.25], [0.62, 0.5], [-0.15, -0.4], [-1.05, -1.6]].forEach(([y0, y1]) => B.add(merge([T([[LX, y0, 0], [LX, y1 + 0.06, 0]], 0.025), place(ellipsoid({ r: [0.06, 0.1, 0.06], rows: 4, cols: 8, disp: q => 1 - 0.85 * Math.max(0, -q[1]) }), { at: [LX, y1 + 0.04, 0], dir: [0, -1, 0] })]), { color: '#c9b8e8', rim: 0.3, pop: false }));
  B.label('huLizard', [LX - 0.9, 1.75, 0], [-1, 0.3, 0.2]); B.label('huLizOog', [LX - 0.26, 0.95, 0], [-1, 0.1, 0.2]); B.label('huDoubling', [LX - 0.32, 0.15, 0], [-1, 0, 0.2]); B.label('huLizEgg', [LX - 0.26, -0.75, 0], [-1, -0.1, 0.2]);
  /* نحل العسل: الملكة وكيس النطف والصمام؛ بيضة مخصبة ← شغالة (2س) وبيضة غير مخصبة ← ذكر (س) */
  const Q = bee([BX + 0.2, 1.75, 0], 1.5, 'queen');
  B.add(Q.yellow, fx('huQueen', '#f2b33a', { rimColor: '#fff0c0' })); B.add(Q.black, fx('huQueen', '#3a2a1a'));
  const qw = B.add(Q.wings(0), fx('huQueen', '#dff3ff', { alpha: 0.5 }));
  B.add(ball(0.2, [BX, 0.85, 0], 12), fx('huSpSac', '#bfe4ff', { alpha: 0.4, shell: { size: 1.2 } }));
  B.add(merge(Array.from({ length: 8 }, (_, i) => ball(0.03, [BX + Math.cos(i * 2.4) * 0.09, 0.85 + Math.sin(i * 2.4) * 0.09, 0.08], 5))), fx('huSpSac', '#ffffff'));
  B.add(T([[BX, 0.65, 0], [BX, 0.42, 0]], 0.05), fx('huSpSac', '#bfe4ff'));
  B.add(merge([T([[BX, 0.42, 0], [BX - 0.65, 0.05, 0]], 0.025), T([[BX, 0.42, 0], [BX + 0.65, 0.05, 0]], 0.025)]), { color: '#d9c88a', rim: 0.3, pop: false });
  B.add(place(ellipsoid({ r: [0.17, 0.11, 0.11], rows: 8, cols: 12 }), { at: [BX - 0.65, -0.1, 0] }), fx('huFertEgg', '#fff7e0', { rimColor: '#e8c88a' }));
  B.add(ball(0.045, [BX - 0.65, -0.1, 0.09], 6), fx('huFertEgg', '#d9784a'));
  B.add(place(ellipsoid({ r: [0.17, 0.11, 0.11], rows: 8, cols: 12 }), { at: [BX + 0.65, -0.1, 0] }), fx('huUnfert', '#fff7e0', { rimColor: '#e8c88a' }));
  B.add(ball(0.035, [BX + 0.65, -0.1, 0.09], 6), fx('huUnfert', '#7fb2ff'));
  const Wk = bee([BX - 0.65, -1.05, 0], 0.95, 'worker'), Dr = bee([BX + 0.75, -1.05, 0], 1.1, 'drone');
  B.add(Wk.yellow, fx('huWorker', '#f2c14e')); B.add(Wk.black, fx('huWorker', '#3a2a1a')); const ww = B.add(Wk.wings(0), fx('huWorker', '#dff3ff', { alpha: 0.5 }));
  B.add(Dr.yellow, fx('huDrone', '#e8a83a')); B.add(Dr.black, fx('huDrone', '#3a2a1a')); const dw = B.add(Dr.wings(0), fx('huDrone', '#dff3ff', { alpha: 0.5 }));
  [[BX - 0.65, -0.25, -0.75], [BX + 0.65, -0.25, -0.75]].forEach(([x, y0, y1]) => B.add(T([[x, y0, 0], [x, y1, 0]], 0.022), { color: '#d9c88a', rim: 0.3, pop: false }));
  B.label('huQueen', [BX + 0.2, 1.75, 0.14], [1, 0.3, 0.2]); B.label('huSpSac', [BX + 0.22, 0.85, 0], [1, 0.1, 0.2]); B.label('huUnfert', [BX + 0.83, -0.1, 0], [1, 0, 0.2]);
  B.label('huFertEgg', [BX - 0.83, -0.1, 0], [-1, 0, 0.2]); B.label('huWorker', [BX - 0.65, -1.25, 0], [-0.6, -1, 0.2]); B.label('huDrone', [BX + 0.95, -1.15, 0], [1, -0.4, 0.2]);
  B.caption([LX, 2.45, 0], () => ['السحالي السوطية']); B.caption([BX, 2.45, 0], () => ['نحل العسل']);
  return { dist: 10.6, yaw: 0.1, pitch: 0.12, target: [0, 0.1, 0], live2d: true,
    anim(t){ const a = t * 28; B.update(qw, Q.wings(a)); B.update(ww, Wk.wings(a + 1)); B.update(dw, Dr.wings(a + 2)); } };
}

Object.assign(G3.models, { pl_plvWays: waysModel, fl_flVCycle: flCycModel, cy_cyvParth: parthModel });
})();
