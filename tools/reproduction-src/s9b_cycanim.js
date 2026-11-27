/* ══════════════════════════════════════════════════════════════════════════
   9ب · حركة خاصة لكل محطة في المخططات: حين تصبح المحطة هي الخطوة الحالية
       يتحرك رسمها حركة خطوتها نفسها (الخلية تنقسم، النطف تسبح، الحويصلة تتحرر،
       الأبواغ تتطاير…). k = تقدّم الخطوة (0→1)، t = الزمن للحركات المتكررة.
       باقي المحطات تبقى برسمها الثابت.
   ══════════════════════════════════════════════════════════════════════════ */
const caE = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const caL = (a, b, u) => a + (b - a) * u;
const caP = (k, a, b) => caE((k - a) / (b - a));
const caLoop = (t, per) => (t / per) % 1;
const caG = (tr, inner) => `<g transform="${tr}">${inner}</g>`;
const caS = (v, i) => (CYC_ICON[v][i] || (() => ''))();
/* نطفة تسبح: رأس + قطعة وسطية + ذيل متموج بطول L (0..1) */
const caSperm = (x, y, k, ang, ph, L) => {
  let d = ''; for (let i = 0; i <= 16; i++){ const u = i / 16, ln = 70 * k * u * L, w = Math.sin(u * 9 + ph) * 6 * k * u;
    d += (i ? ' L' : 'M') + n2(x + Math.cos(ang) * (14 * k + ln) - Math.sin(ang) * w) + ',' + n2(y + Math.sin(ang) * (14 * k + ln) + Math.cos(ang) * w); }
  return `<path d="${d}" fill="none" stroke="${GAM.sperm}" stroke-width="${n2(2.4 * k)}" stroke-linecap="round"/>` +
    `<line x1="${n2(x + Math.cos(ang) * 6 * k)}" y1="${n2(y + Math.sin(ang) * 6 * k)}" x2="${n2(x + Math.cos(ang) * 16 * k)}" y2="${n2(y + Math.sin(ang) * 16 * k)}" stroke="#6f86e8" stroke-width="${n2(5 * k)}" stroke-linecap="round"/>` +
    `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${n2(9 * k)}" ry="${n2(6 * k)}" transform="rotate(${n2(ang * 57.3)} ${n2(x)} ${n2(y)})" fill="#e8ecff" stroke="#6f5ad0" stroke-width="${n2(1.6 * k)}"/>`; };
/* خلية تنقسم إلى اثنتين: من (x,y,r) إلى خليتين حول المركز بمسافة dx */
const caSplit = (x, y, r0, r1, dx, u, pl0, pl1, fill, dy) => u <= 0.02 ? ciNC(x, y, r0, pl0, fill)
  : ciNC(x - dx * u, y - (dy || 0) * u, caL(r0 * 0.82, r1, u), u > 0.5 ? pl1 : pl0, fill) + ciNC(x + dx * u, y + (dy || 0) * u, caL(r0 * 0.82, r1, u), u > 0.5 ? pl1 : pl0, fill);
const caRing = (x, y, r, col, op) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="none" stroke="${col || '#ffe08a'}" stroke-width="2.4" opacity="${n2(op === undefined ? 1 : op)}"/>`;

const CYC_ANIM = {
  /* ── تكوين النطف ── */
  ispermD: [
    /* النبيبات: موجة تتقدم من الجدار نحو التجويف (اتجاه تكوين النطف) */
    (k, t) => { const q = caLoop(t, 2.4); return caS('ispermD', 0) + caRing(0, 0, caL(37, 9, q), '#ffe08a', 1 - q * 0.8); },
    /* السليفات: الخلية الوسطى تنقسم انقساماً اعتيادياً */
    (k, t) => { const u = caP(caLoop(t, 2.6), 0.15, 0.75);
      return `<path d="M-54,30 Q0,6 54,30 L54,40 Q0,16 -54,40Z" fill="#f3d6c0" stroke="#fff3ea" stroke-width="1.5"/>` + ciNC(-38, 6, 13, 'd') + ciNC(38, 6, 13, 'd') + caSplit(0, -2, 14, 12, 13, u, 'd', 'd'); },
    /* الخلية النطفية الأولية: تنمو ويكبر حجمها */
    (k, t) => ciNC(0, 0, caL(16, 32, caP(k, 0, 0.7)), 'd'),
    /* الانقسام الاختزالي الأول: خلية (2س) ← خليتان (س) */
    (k, t) => caSplit(0, 0, 32, 22, 25, caP(k, 0.1, 0.7), 'd', 'h'),
    /* الانقسام الاختزالي الثاني: خليتان ← أربع أرومات */
    (k, t) => { const u = caP(k, 0.1, 0.7); return caSplit(-25, 0, 22, 12.5, caL(0, 13.5, 1), u, 'h', 'h', GAM.cellL) + caSplit(25, 0, 22, 12.5, 13.5, u, 'h', 'h', GAM.cellL); },
    /* التحول النطفي: يطول الذيل ثم تسبح النطف */
    (k, t) => { const L = caL(0.15, 1, caP(k, 0, 0.5)); return [-33, -11, 11, 33].map((x, i) => caSperm(x, -22 + Math.sin(t * 3 + i) * 2, 0.62, Math.PI / 2, t * 9 + i, L)).join(''); }
  ],
  /* ── تكوين البيوض ── */
  ieggD: [
    (k, t) => { const q = caLoop(t, 2); return caS('ieggD', 0) + caRing(21, -21, caL(6, 18, q), '#ffe08a', 1 - q); },
    (k, t) => { const u = caP(caLoop(t, 2.6), 0.15, 0.75); return ciNC(-30, 10, 14, 'd', OOC) + ciNC(30, 10, 14, 'd', OOC) + caSplit(0, -8, 15, 13, 13, u, 'd', 'd', OOC); },
    /* الحويصلة: تتكاثر الخلايا الحوصلية حول الخلية البيضية الأولية وتكبر */
    (k, t) => { const u = caP(k, 0, 0.7); return ciFol(0, 0, caL(24, 38, u)) + ciNC(0, 0, caL(14, 20, u), 'd', OOC); },
    /* انقسام غير متساوٍ: يبرز الجسم القطبي الأول من حافة الخلية */
    (k, t) => { const u = caP(k, 0.1, 0.75); return ciNC(caL(0, 10, u), 0, 27, u > 0.5 ? 'h' : 'd', OOC) + (u > 0.05 ? ciNC(caL(-14, -33, u), caL(6, 18, u), caL(3, 9, u), 'h', GAM.polar) : ''); },
    /* حويصلة كراف: يكبر التجويف ثم تتحرر الخلية البيضية الثانوية */
    (k, t) => { const a = caP(k, 0, 0.45), r = caP(k, 0.45, 0.9);
      return ciFol(14, 6, 36, caL(0.3, 0.55, a)) + ciArrow(-14, -8, -28, -18) + ciCorona(caL(4, -38, r), caL(16, -22, r), 11) + ciNC(caL(4, -38, r), caL(16, -22, r), 9, 'h', OOC); },
    /* الانقسام الاختزالي الثاني + انقسام الجسم القطبي الأول */
    (k, t) => { const u = caP(k, 0.1, 0.75);
      return ciNC(12, 0, 25, 'h', '#a98ae8') + ciNC(-34, caL(-7, -18, u), 8, 'h', GAM.polar) + ciNC(-38, caL(-7, 4, u), 8, 'h', GAM.polar) + (u > 0.05 ? ciNC(caL(-8, -30, u), caL(8, 25, u), caL(3, 8, u), 'h', GAM.polar) : ''); },
    /* البيضة الناضجة: الإكليل يدور والأجسام القطبية تنحل */
    (k, t) => { const f = caL(0.8, 0.12, caP(k, 0.1, 0.9));
      return caG(`rotate(${n2(t * 18)} 6 0)`, ciCorona(6, 0, 30)) + `<circle cx="6" cy="0" r="27" fill="none" stroke="#ffe08a" stroke-width="${n2(3 + Math.sin(t * 4))}"/>` + ciNC(6, 0, 22, 'h', '#a98ae8') +
        [[-40, -16], [-44, 4], [-38, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${GAM.polar}" opacity="${n2(f)}" stroke="#fff" stroke-dasharray="2 2"/>`).join(''); }
  ],
  /* ── دورة التحلل ── */
  vLytD: [
    /* الفيروس يقترب ويلتصق بالجدار */
    (k, t) => { const u = caP(k, 0, 0.6); return bactSvg(0 - 6, 10 + 5, 74, 26) + phageSvg(caL(46, 24, u), caL(-40, -10, u), 0.87, -35); },
    /* DNA الفيروس يُحقن داخل البكتيريا */
    (k, t) => { const u = caP(k, 0.1, 0.8); return bactSvg(-6, 15, 74, 26) + phageSvg(24, -10, 0.66, -35) + `<path d="M18,3 q-6,5 -12,1 q-6,-4 -11,4" fill="none" stroke="${MIC.vdna}" stroke-width="2.2" stroke-dasharray="40" stroke-dashoffset="${n2(40 * (1 - u))}"/>`; },
    /* تُبنى أجزاء الفيروس وتتحرك داخل البكتيريا */
    (k, t) => { const r = rng(7); let b = `<rect x="-46" y="-13" width="92" height="33" rx="16" fill="${MIC.bac}" stroke="${MIC.bacS}" stroke-width="3"/>`;
      for (let i = 0; i < 8; i++){ const u = caP(k, i * 0.08, i * 0.08 + 0.3), px = -33 + r() * 66 + Math.sin(t * 3 + i) * 2, py = 4 - 9 + r() * 18 + Math.cos(t * 2.5 + i) * 2;
        if (u > 0.02) b += i % 2 ? `<polygon points="${[0, 1, 2, 3, 4, 5].map(j => n2(px + Math.cos(j * 1.047) * 3.3 * u) + ',' + n2(py + Math.sin(j * 1.047) * 3.3 * u)).join(' ')}" fill="${MIC.phageL}" stroke="${MIC.phage}" stroke-width="1.2"/>` : `<path d="M${n2(px - 4)},${n2(py)} q2,-3 4,0 q2,3 4,0" fill="none" stroke="${MIC.vdna}" stroke-width="1.8" opacity="${n2(u)}"/>`; }
      return b; },
    /* تكتمل الفيروسات الجديدة واحداً بعد آخر */
    (k, t) => `<rect x="-46" y="-9" width="92" height="33" rx="16" fill="${MIC.bac}" stroke="${MIC.bacS}" stroke-width="3"/>` + [-29, -10, 8, 26].map((d, i) => { const u = caP(k, i * 0.15, i * 0.15 + 0.3); return u > 0.02 ? phageSvg(d, 0, 0.36 * u, i % 2 ? 20 : -20) : ''; }).join(''),
    /* تتحلل البكتيريا وتتحرر الفيروسات */
    (k, t) => ciTorn(0, 8, 0.66) + Array.from({ length: 6 }, (_, j) => { const q = (caLoop(t, 2.4) + j / 6) % 1, a = -2.6 + j * 0.9; return phageSvg(caL(-36, -36 + Math.cos(a) * 46, q), caL(8, 8 + Math.sin(a) * 34, q), 0.45, a * 57 + 90); }).join('')
  ],
  /* ── دورة التحلل والإنتاج ── */
  vLysD: [
    (k, t) => { const u = caP(k, 0, 0.6); return bactSvg(-6, 15, 74, 26) + phageSvg(caL(46, 24, u), caL(-40, -10, u), 0.87, -35); },
    (k, t) => { const u = caP(k, 0.1, 0.8); return bactSvg(-6, 15, 74, 26) + phageSvg(24, -10, 0.66, -35) + `<path d="M18,3 q-6,5 -12,1 q-6,-4 -11,4" fill="none" stroke="${MIC.vdna}" stroke-width="2.2" stroke-dasharray="40" stroke-dashoffset="${n2(40 * (1 - u))}"/>`; },
    /* DNA الفيروس يندمج في حلقة DNA البكتيريا */
    (k, t) => { const u = caP(k, 0.1, 0.7); return bactSvg(-6, 4, 82, 29) + `<g opacity="${n2(0.5 + 0.5 * Math.sin(t * 4))}">${vLobe(caL(14, -6, u), caL(-14, 4, u), 0.62)}</g>`; },
    /* تنقسم البكتيريا وفي كل خلية بنوية البلعم الأولي */
    (k, t) => { const u = caP(k, 0.1, 0.7), dx = caL(0, 24, u), dy = caL(0, 7, u);
      return bactSvg(-dx, 2 - dy, caL(76, 52, u), caL(26, 19, u), -10 * u) + bactSvg(dx, 2 + dy, caL(76, 52, u), caL(26, 19, u), -10 * u) + vLobe(-dx, 2 - dy, 0.4) + vLobe(dx, 2 + dy, 0.4); }
  ],
  /* ── الانقسام الثنائي في البراميسيوم ── */
  prPFD: [
    /* النواة الصغيرة تنقسم ونواتاها تتجهان للطرفين */
    (k, t) => { const u = caP(k, 0.1, 0.8); return ciParaF(0, 0, 0.44) + ciMac(0, 4, 6, 10) + caDot(0, caL(-16, -30, u), 2.6, '#2a2a5a') + caDot(0, caL(-16, 30, u), 2.6, '#2a2a5a'); },
    /* النواة الكبيرة تستطيل ويظهر برعم الفم */
    (k, t) => { const u = caP(k, 0.1, 0.8); return ciParaF(0, 0, 0.44) + ciMac(0, 2, caL(6, 5, u), caL(10, 18, u)) + caDot(0, -30, 2.6, '#2a2a5a') + caDot(0, 30, 2.6, '#2a2a5a') + (u > 0.3 ? ciBud(8, 12) : ''); },
    /* النواة الكبيرة تنقسم ويتخصر الجسم */
    (k, t) => { const u = caP(k, 0.1, 0.8), d = caL(2, 15, u), sc = caL(0.44, 0.26, u);
      return (u < 0.15 ? ciParaF(0, 0, 0.44) : ciParaF(0, -d, sc) + ciParaF(0, d, sc)) + ciMac(0, -caL(0, 15, u), caL(5, 4, u), caL(9, 6, u)) + ciMac(0, caL(0, 15, u), caL(5, 4, u), caL(9, 6, u)) + caDot(0, -caL(30, 28, u), 2.2, '#2a2a5a') + caDot(0, caL(30, 28, u), 2.2, '#2a2a5a'); },
    /* ينفصل البراميسيومان البنويان */
    (k, t) => { const u = caP(k, 0, 0.7), x = caL(6, 18, u); return ciParaF(-x, 0, 0.36) + ciParaF(x, 0, 0.36) + ciMac(-x, 4, 5, 8) + ciMac(x, 4, 5, 8) + caDot(-x, -10, 2.2, '#2a2a5a') + caDot(x, -10, 2.2, '#2a2a5a'); }
  ],
  /* ── الاقتران في البكتيريا ── */
  bconjD: [
    /* أهلاب الاقتران تمتد وتتحرك في المعطية */
    (k, t) => { const w = Math.sin(t * 4) * 2, L = caL(4, 12, (Math.sin(t * 2) + 1) / 2);
      return ciCaps(-22, 0, 34, 52) + ciCaps(26, 0, 34, 52) + [-30, -22, -14].map((x, i) => `<path d="M${x},-26 q${n2(w)},${n2(-L / 2)} ${n2((i - 1) * 3)},${n2(-L)}" stroke="#2a2a2a" stroke-width="2.4" fill="none"/>`).join('') + ciDot(-22, 14, 4, MIC.plas); },
    /* تقترب الخليتان ويتكون جسر الاقتران */
    (k, t) => { const u = caP(k, 0, 0.6), x = caL(30, 20, u); return ciCaps(-x, 0, 34, 52) + ciCaps(x, 0, 34, 52) + (u > 0.6 ? `<rect x="-4" y="-5" width="8" height="10" fill="#ffe680" stroke="#8fdc6a" stroke-width="2" opacity="${n2((u - 0.6) / 0.4)}"/>` : ''); },
    /* عامل الخصوبة ينغرز في كروموسوم المعطية */
    (k, t) => { const u = caP(k, 0.1, 0.7); return ciCaps(-20, 0, 34, 52) + ciCaps(20, 0, 34, 52) + `<ellipse cx="-20" cy="-6" rx="9" ry="8" fill="none" stroke="${MIC.donor}" stroke-width="2.4"/>` + ciDot(-20, caL(16, 2, u), 3.5, MIC.plas); },
    /* جزء من الكروموسوم ينتقل عبر الجسر */
    (k, t) => { const q = caLoop(t, 1.6); return ciCaps(-20, 0, 34, 52) + ciCaps(20, 0, 34, 52) + `<rect x="-4" y="-5" width="8" height="10" fill="#ffe680"/>` + ciDot(caL(-14, 14, q), 0, 3.5, MIC.plas) + ciArrow(-14, 9, 12, 9, MIC.plas); },
    /* إعادة الخلط: القطعة تحل محل جزء مساوٍ في كروموسوم المستلمة */
    (k, t) => { const u = caP(k, 0.1, 0.7); return ciCaps(-20, 0, 34, 52) + ciCaps(20, 0, 34, 52) + `<ellipse cx="20" cy="-6" rx="9" ry="8" fill="none" stroke="${MIC.recip}" stroke-width="2.4"/>` +
      `<path d="M13,4 q7,6 14,0" stroke="${MIC.plas}" stroke-width="3" fill="none" opacity="${n2(u)}"/>` + ciDot(caL(6, 20, u), caL(-2, 5, u), 3.5, MIC.plas, 1 - u); }
  ],
  /* ── الاقتران في البراميسيوم ── */
  prPCD: [
    (k, t) => { const u = caP(k, 0, 0.6), d = caL(26, 9, u) * 0.32 / 0.32; return ciPara(-d, 0, 0.32, false) + ciPara(d, 0, 0.32, true) + (u > 0.8 ? `<rect x="-3" y="-12" width="6" height="22" fill="#e6f8ff" stroke="#8fd0e8"/>` : ''); },
    /* النواة الصغيرة تنقسم اختزالياً إلى أربع */
    (k, t) => { const u = caP(k, 0.1, 0.7); return ciPair(0.32) + [-1, 1].map(sg => [0, 1, 2, 3].map(j => ciDot(sg * 9 + (j % 2) * 4 * sg * u, 4 + j * 5 * u + 6 * (1 - u), caL(3, 1.8, u), sg < 0 ? PR_CA[0] : PR_CB2[0])).join('')).join(''); },
    /* ثلاث تنحل وتنقسم الرابعة إلى نواتين */
    (k, t) => { const f = 1 - caP(k, 0, 0.45), u = caP(k, 0.45, 0.9); return ciPair(0.32) + [-1, 1].map(sg => [1, 2, 3].map(j => ciDot(sg * 9 + (j % 2) * 4 * sg, 4 + j * 5, 1.8, sg < 0 ? PR_CA[0] : PR_CB2[0], f)).join('') +
      ciDot(sg * 9, caL(4, 2, u), caL(2, 3, u), sg < 0 ? PR_CA[0] : PR_CB2[0]) + (u > 0.05 ? ciDot(sg * caL(9, 6, u), caL(4, 10, u), 2, sg < 0 ? PR_CA[0] : PR_CB2[0]) : '')).join(''); },
    /* تبادل الأنوية الذكرية عبر الجسر */
    (k, t) => { const u = caP(k, 0.1, 0.8); return ciPair(0.32) + ciDot(caL(-9, 9, u), -2, 3, PR_CA[0]) + ciDot(caL(9, -9, u), -2, 3, PR_CB2[0]) + ciDot(-6, 10, 2, PR_CA[0]) + ciDot(6, 10, 2, PR_CB2[0]); },
    /* اتحاد الأنوية: نواة مندمجة متباينة (2س) */
    (k, t) => { const u = caP(k, 0.1, 0.7); return ciPair(0.32) + [-1, 1].map(sg => u < 0.95 ? ciDot(sg * 10, caL(-2, 4, u), 3, sg < 0 ? PR_CB2[0] : PR_CA[0]) + ciDot(sg * caL(6, 10, u), caL(10, 4, u), 2.4, sg < 0 ? PR_CA[0] : PR_CB2[0]) : ciDot(sg * 10, 4, 4.5, PR_CF[0])).join(''); },
    /* ينفصل الفردان */
    (k, t) => { const d = caL(9, 22, caP(k, 0, 0.7)); return ciPara(-d, 0, 0.32, false) + ciPara(d, 0, 0.32, true) + ciDot(-d, 4, 4, PR_CF[0]) + ciDot(d, 4, 4, PR_CF[0]); },
    /* انقسامان اعتياديان لكل فرد: 2 ← 4 ← 8 */
    (k, t) => { const n = k < 0.33 ? 2 : k < 0.66 ? 4 : 8, X = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (96 / 8));
      return X.map((x, i) => ciPara(x, (i % 2) * 6 - 3, n === 8 ? 0.16 : n === 4 ? 0.2 : 0.26, i % 2)).join(''); }
  ],
  /* ── دورة حياة الحزاز ── */
  plvMossD: [
    (k, t) => caG(`rotate(${n2(Math.sin(t * 1.6) * 3)} 0 30)`, caS('plvMossD', 0)),
    /* الأمشاج الذكرية تسبح في الماء */
    (k, t) => `<path d="M-30,10 Q0,-26 30,10" fill="none" stroke="${PL.water}" stroke-width="2.4" stroke-dasharray="4 3"/>` + [0, 1, 2, 3].map(j => { const q = (caLoop(t, 2.4) + j / 4) % 1, x = caL(-30, 30, q), y = 10 - Math.sin(q * Math.PI) * 30; return ciDot(x, y, 2.6, '#3a7ad8'); }).join(''),
    /* الإخصاب: النطفة تدخل الحافظة الأنثوية فتتكون الزيجة */
    (k, t) => { const u = caP(k, 0, 0.6); return plFlask(0, 6, 1.6, '#3f9a3e', PL.leafL) + plBall(0, 8, 7, u > 0.95 ? 'plGDi' : 'plGHa', 1.2) + (u < 0.98 ? ciDot(caL(-30, 0, u), caL(-30, 6, u), 2.6, '#3a7ad8') : ''); },
    /* ينمو الطور البوغي: يطول الحامل وتتكون الحافظة */
    (k, t) => { const u = caP(k, 0, 0.7); return cycG(0.42, ciLeafy(0, 70, 80, 0.7, 5)) + `<path d="M0,-4 Q-4,${n2(-4 - 20 * u)} 4,${n2(-4 - 30 * u)}" stroke="#a782d8" stroke-width="2.4" fill="none"/>` + (u > 0.3 ? `<ellipse cx="7" cy="${n2(-4 - 32 * u)}" rx="${n2(9 * u)}" ry="${n2(4.5 * u)}" fill="url(#plGDi)" stroke="${PL.diL}"/>` : ''); },
    /* تتحرر الأبواغ وتنتشر مع الرياح */
    (k, t) => `<ellipse cx="-8" cy="-10" rx="12" ry="6" fill="url(#plGDi)" stroke="${PL.diL}" transform="rotate(-25 -8 -10)"/>` + Array.from({ length: 7 }, (_, j) => { const q = (caLoop(t, 2.2) + j / 7) % 1; return ciDot(caL(2, 40, q) + Math.sin(j * 2) * 6, caL(-12, 16, q) + Math.sin(q * 6 + j) * 4, 2.6, '#d8b040', 1 - q * 0.6); }).join(''),
    /* الخيوط الأولية تنمو من البوغ */
    (k, t) => { const u = caL(0.25, 1, caP(k, 0, 0.75)); return caG(`translate(-34,6) scale(${n2(u)}) translate(34,-6)`, cycG(0.9, plProto(0, 6, 0.8, 5))); }
  ],
  /* ── دورة حياة السرخس ── */
  plvFernD: [
    (k, t) => caG(`rotate(${n2(Math.sin(t * 1.5) * 3)} 0 30)`, caS('plvFernD', 0)),
    /* تتحرر الأبواغ من الحوافظ */
    (k, t) => cycG(0.42, plFrond([-30, 70], [-40, 10], [-30, -60], 1, 4, true).leaf) + Array.from({ length: 6 }, (_, j) => { const q = (caLoop(t, 2) + j / 6) % 1; return ciDot(caL(0, 34, q), caL(-16, 18, q) + Math.sin(j) * 6, 2.4, '#c89040', 1 - q * 0.6); }).join(''),
    /* ينمو البوغ إلى ثالوس أولي قلبي */
    (k, t) => { const u = caL(0.2, 1, caP(k, 0, 0.75)); return caG(`translate(0,4) scale(${n2(u)}) translate(0,-4)`, caS('plvFernD', 2)); },
    /* النطف تسبح إلى البيضة بوجود الرطوبة */
    (k, t) => `<path d="${plHeart(0, 4, 0.42)}" fill="url(#plGLeaf)" stroke="${PL.leafL}" stroke-width="1.5"/>` + plFlask(-6, -2, 0.8, '#3f9a3e', PL.leafL) + [0, 1, 2].map(j => { const q = (caLoop(t, 2) + j / 3) % 1; return ciDot(caL(24, -4, q), caL(-8, 0, q) + Math.sin(q * 10 + j) * 3, 2.2, '#3a7ad8'); }).join(''),
    /* تظهر أول ورقة للطور البوغي الفتي */
    (k, t) => { const u = caL(0.05, 1, caP(k, 0.1, 0.8)); return `<path d="${plHeart(0, 14, 0.36)}" fill="url(#plGLeaf)" stroke="${PL.leafL}" stroke-width="1.5"/>` + caG(`translate(0,12) scale(${n2(u)}) translate(0,-12)`, cycG(0.3, plFrond([0, 40], [-10, -20], [-4, -90], 1, 9, false).leaf)); }
  ],
  /* ── تكوين حبة اللقاح ── */
  flVPollenD: [
    (k, t) => caG(`translate(0,0) scale(${n2(1 + Math.sin(t * 2.5) * 0.04)})`, caS('flVPollenD', 0)),
    /* تظهر الخلايا الأم واحدة بعد أخرى */
    (k, t) => `<ellipse cx="0" cy="0" rx="50" ry="36" fill="#2f6b3a" stroke="#b8e8a8" stroke-width="2.4"/>` + [[-24, -10], [0, -14], [24, -10], [-12, 14], [12, 14]].map(([x, y], i) => { const u = caP(k, i * 0.1, i * 0.1 + 0.3); return u > 0.02 ? ciNC(x, y, 11.5 * u, 'd', FLC.mother) : ''; }).join(''),
    /* الانقسام الاختزالي: خلية أم (2س) ← أربعة أبواغ صغيرة (س) */
    (k, t) => { const u = caP(k, 0.1, 0.7); return `<circle cx="0" cy="0" r="34" fill="none" stroke="#ffe0b0" stroke-width="1.6" stroke-dasharray="4 3" opacity="${n2(u)}"/>` +
      (u < 0.1 ? ciNC(0, 0, 24, 'd', FLC.mother) : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ciNC(a * 13 * u, b * 13 * u, caL(20, 13, u), 'h', u > 0.5 ? FLC.mega : FLC.mother)).join('')); },
    /* تنفصل الأبواغ الأربعة */
    (k, t) => { const u = caP(k, 0.1, 0.7); return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ciNC(a * caL(13, 28, u), b * caL(13, 16, u), 13, 'h', FLC.mega)).join(''); },
    /* تنقسم النواة: خلية أنبوبية + خلية مولدة */
    (k, t) => { const u = caP(k, 0.15, 0.75);
      return Array.from({ length: 18 }, (_, i) => { const a = i * 6.2832 / 18; return `<line x1="${n2(Math.cos(a) * 30)}" y1="${n2(Math.sin(a) * 30)}" x2="${n2(Math.cos(a) * 37)}" y2="${n2(Math.sin(a) * 37)}" stroke="#c9801a" stroke-width="2.4" stroke-linecap="round"/>`; }).join('') +
        `<circle cx="0" cy="0" r="31" fill="${FLC.pollen}" stroke="#c9801a" stroke-width="3.5"/>` +
        (u < 0.05 ? `<circle cx="0" cy="0" r="8" fill="#b0306a"/>` : `<ellipse cx="${n2(caL(0, -8, u))}" cy="${n2(caL(0, 6, u))}" rx="${n2(caL(6, 12, u))}" ry="5" fill="#d0302a"/><ellipse cx="${n2(caL(0, 12, u))}" cy="${n2(caL(0, -8, u))}" rx="${n2(caL(6, 9, u))}" ry="6" fill="#e3237a" stroke="#fff" stroke-width="1"/>`); },
    /* يتفتح المتك وتنتشر حبوب اللقاح */
    (k, t) => `<ellipse cx="-20" cy="6" rx="22" ry="15" fill="#6fb85e" stroke="#d4f5c0"/><ellipse cx="20" cy="6" rx="22" ry="15" fill="#6fb85e" stroke="#d4f5c0"/><ellipse cx="-20" cy="7" rx="15" ry="9" fill="#1f4a2a"/><ellipse cx="20" cy="7" rx="15" ry="9" fill="#1f4a2a"/>` +
      Array.from({ length: 10 }, (_, j) => { const q = (caLoop(t, 2.4) + j / 10) % 1, sg = j % 2 ? 1 : -1; return ciDot(sg * caL(30, 50, q), caL(-2, -34, q) + Math.sin(q * 8 + j) * 3, 2.6, '#ffd35a', 1 - q * 0.5); }).join('')
  ],
  /* ── تكوّن أنواع الثمار ── */
  sdsFTD: [
    /* الزهرة تتفتح */
    (k, t) => { const u = caL(0.4, 1, caP(k, 0, 0.6)); return caG(`translate(0,10) scale(${n2(u)}) translate(0,-10)`, caS('sdsFTD', 0)); },
    /* ينمو المبيض ويتحول إلى ثمرة */
    (k, t) => { const u = caL(0.25, 1, caP(k, 0, 0.75)); return caG(`translate(0,4) scale(${n2(u)}) translate(0,-4)`, caS('sdsFTD', 1)); },
    /* الكربلات العديدة تظهر على التخت */
    (k, t) => `<path d="M0,30 L0,14" stroke="#4f9a3a" stroke-width="3"/><path d="M-22,14 Q0,-16 22,14Z" fill="#9bd26b" stroke="#e0ffc0"/>` + [[-12, 6], [-4, -2], [4, -2], [12, 6], [0, 8], [-8, 10], [8, 10]].map(([x, y], i) => { const u = caP(k, i * 0.07, i * 0.07 + 0.3); return u > 0.02 ? `<ellipse cx="${x}" cy="${y}" rx="${n2(3 * u)}" ry="${n2(4 * u)}" fill="#5fbf45" stroke="#e6ffcc" stroke-width=".8"/>` : ''; }).join(''),
    /* كل كربلة تنمو إلى ثمرة صغيرة */
    (k, t) => Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, rr = Math.sqrt(i / 14) * 20, u = caP(k, i * 0.04, i * 0.04 + 0.35); return u > 0.02 ? `<circle cx="${n2(Math.cos(a) * rr * 0.9)}" cy="${n2(4 + Math.sin(a) * rr)}" r="${n2(6 * u)}" fill="#3a1d4a" stroke="#6a3a80"/>` : ''; }).join(''),
    /* الأزهار العديدة تتفتح على المحور */
    (k, t) => `<line x1="0" y1="30" x2="0" y2="-28" stroke="#4f9a3a" stroke-width="3"/>` + [[-12, -20], [12, -12], [-12, -2], [12, 6], [-12, 14], [0, -28]].map(([x, y], i) => { const u = caP(k, i * 0.08, i * 0.08 + 0.3); return u > 0.02 ? `<circle cx="${x}" cy="${y}" r="${n2(5.5 * u)}" fill="#c07ad8" stroke="#f0d0ff"/><circle cx="${x}" cy="${y}" r="${n2(2 * u)}" fill="#ffd166"/>` : ''; }).join(''),
    /* ثمار الأزهار ترتبط فتبدو ثمرة واحدة (الأناناس) */
    (k, t) => { const u = caL(0.3, 1, caP(k, 0, 0.75)); return caG(`translate(0,8) scale(${n2(u)}) translate(0,-8)`, caS('sdsFTD', 5)); }
  ],
  /* ── التكاثر الخنثي ── */
  cyvHermD: [
    /* دودة الأرض تزحف */
    (k, t) => cycG(1, hmEarthworm(Array.from({ length: 5 }, (_, i) => [-44 + i * 22, 4 + Math.sin(i * 1.1 + t * 3) * 4]), 9, { gid: 901 })) + ciDot(10, 2, 3, '#7fb2ff') + ciDot(16, 4, 3, '#7fb2ff') + ciDot(2, 3, 3.2, '#ff9ec7'),
    (k, t) => caG(`translate(0,${n2(Math.sin(t * 2.2) * 2)})`, cycG(0.42, hmHydra(-70, -10, 1))) + caG(`translate(${n2(Math.sin(t * 3) * 2)},0)`, cycG(0.4, hmCrab(0, 0, 1))) + caG(`translate(${n2(Math.sin(t * 2.6) * 3)},0)`, cycG(0.4, hmFish(90, 0, 1))),
    /* تبادل الخلايا التناسلية بين الدودتين */
    (k, t) => { const q = caLoop(t, 2); return cycG(1, hmEarthworm(Array.from({ length: 5 }, (_, i) => [-44 + i * 22, -8]), 7, { gid: 902 }) + hmEarthworm(Array.from({ length: 5 }, (_, i) => [44 - i * 22, 10]), 7, { gid: 903 })) +
      ciDot(caL(-6, 6, q), caL(-4, 6, q), 2.6, '#7fb2ff') + ciDot(caL(6, -6, q), caL(6, -4, q), 2.6, '#7fb2ff'); },
    /* النضج في أوقات متباينة: النطف أولاً ثم البيوض */
    (k, t) => { const a = caP(k, 0, 0.45), b = caP(k, 0.45, 0.9); return `<rect x="-40" y="-14" width="${n2(40 * a)}" height="10" rx="5" fill="#7fb2ff"/><rect x="2" y="2" width="${n2(40 * b)}" height="10" rx="5" fill="#ff9ec7"/><line x1="-44" y1="18" x2="44" y2="18" stroke="#d8d0e8" stroke-width="2"/><path d="M44,18 l-6,-4 l0,8Z" fill="#d8d0e8"/>` +
      `<line x1="${n2(caL(-44, 44, k))}" y1="14" x2="${n2(caL(-44, 44, k))}" y2="22" stroke="#ffe08a" stroke-width="2.4"/>`; },
    /* الدودة الشريطية: تضاف القطع وتنضج */
    (k, t) => { const n = Math.round(caL(3, 10, caP(k, 0, 0.8))), T = hmTapeworm(0, 0, n, Math.min(3, Math.max(0, n - 6))); return cycG(0.36, T.svg, -T.end * 0.18, 0); }
  ],
  /* ── تعاقب الأجيال ── */
  agAltD: [
    (k, t) => caG(`scale(${n2(1 + Math.sin(t * 2.4) * 0.05)})`, caS('agAltD', 0)),
    /* الأبواغ تتحرك داخل الحافظة */
    (k, t) => `<path d="M-2,44 Q0,30 2,22" stroke="${PL.diD}" stroke-width="5" fill="none"/><ellipse cx="2" cy="-2" rx="26" ry="30" fill="url(#plGDi)" stroke="${PL.diL}" stroke-width="2.4"/>` + [[-9, -16], [8, -14], [-11, 0], [10, 2], [0, -6], [-3, 13], [11, 15]].map(([dx, dy], i) => `<circle cx="${n2(2 + dx + Math.sin(t * 5 + i) * 1.5)}" cy="${n2(-2 + dy + Math.cos(t * 4 + i * 2) * 1.5)}" r="4.6" fill="#ffe0a8" stroke="${PL.haD}" stroke-width="1"/>`).join(''),
    /* الانقسام الاختزالي: خلية (2س) ← أربعة أبواغ (س) */
    (k, t) => { const u = caP(k, 0.1, 0.7); return u < 0.1 ? ciNC(0, 0, 24, 'd', PL.di) : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ciNC(a * 15 * u, b * 14 * u, caL(20, 14, u), 'h', u > 0.5 ? PL.ha : PL.di)).join(''); },
    /* ينمو البوغ بانقسامات خيطية إلى طور مشيجي */
    (k, t) => { const u = caL(0.25, 1, caP(k, 0, 0.75)); return caG(`scale(${n2(u)})`, caS('agAltD', 3)); },
    /* المشيج الذكري يتجه نحو الأنثوي */
    (k, t) => { const u = caLoop(t, 2.4); return ciNC(16, 2, 21, 'h', PL.ha) + caG(`translate(${n2(caL(0, 18, caE(u)))},${n2(caL(0, 6, caE(u)))})`, ciNC(-26, -8, 12, 'h', '#ffd27a') + `<path d="M-38,-8 q-8,${n2(Math.sin(t * 8) * 6)} -14,0" stroke="#ffd27a" stroke-width="2.4" fill="none"/>`); },
    /* الإخصاب: مشيجان (س) يندمجان في زيجة (2س) */
    (k, t) => { const u = caP(k, 0, 0.6); return u < 0.95 ? ciNC(caL(-22, 0, u), 0, caL(16, 22, u), 'h', PL.ha) + ciNC(caL(22, 0, u), 0, caL(16, 22, u), 'h', '#ffd27a') : ciNC(0, 0, 30, 'd', PL.zy); }
  ]
};
CYC_ANIM.prPSD = [CYC_ANIM.prPCD[0], CYC_ANIM.prPCD[1], CYC_ANIM.prPCD[2],
  (k, t) => { const u = caP(k, 0.1, 0.7); return ciPair(0.32) + [-1, 1].map(sg => u < 0.95 ? ciDot(sg * 10, caL(-2, 4, u), 3, sg < 0 ? PR_CA[0] : PR_CB2[0]) + ciDot(sg * caL(6, 10, u), caL(10, 4, u), 2.4, sg < 0 ? PR_CA[0] : PR_CB2[0]) : ciDot(sg * 10, 4, 4.5, sg < 0 ? PR_CA[0] : PR_CB2[0])).join(''); },
  (k, t) => { const d = caL(9, 22, caP(k, 0, 0.7)); return ciPara(-d, 0, 0.32, false) + ciPara(d, 0, 0.32, true) + ciDot(-d, 4, 4, PR_CA[0]) + ciDot(d, 4, 4, PR_CB2[0]); },
  CYC_ANIM.prPCD[6]];
/* يُنادى من حلقة المخطط: يحرّك رسم المحطة الحالية ويعيد الرسم الثابت لما سواها */
function cycAnimTick(v, a, s, k, t){
  const A = CYC_ANIM[v]; if (!A) return;
  const now = performance.now();
  a.all('.cycIc').forEach(g => { const i = +g.dataset.i;
    if (i === s && A[i]){ if (g._st === undefined) g._st = g.innerHTML; if (g._tt && now - g._tt < 33) return; g._tt = now;
      try { g.innerHTML = A[i](k, t); shadeAll(g); g._anim = true; } catch (e){ g.innerHTML = g._st; A[i] = null; } }
    else if (g._anim){ g.innerHTML = g._st; g._anim = false; } });
}
